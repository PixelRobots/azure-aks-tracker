---
title: Centrally manage Karpenter configuration across multiple AKS clusters using Azure Kubernetes Fleet Manager | Microsoft Learn
description: Learn how to use Azure Kubernetes Fleet Manager resource placement to centrally define and distribute Karpenter configuration across multiple clusters.
canonicalUrl: https://learn.microsoft.com/en-us/azure/kubernetes-fleet/howto-roll-out-node-auto-provisioning-change
platformId: 6f24e969-7ac2-376f-eab1-346e1fadd4e3
source_path: articles/kubernetes-fleet/howto-roll-out-node-auto-provisioning-change.md
---

# Centrally manage Karpenter configuration across multiple AKS clusters using Azure Kubernetes Fleet Manager

When you operate multiple Kubernetes clusters that use Karpenter or AKS node auto-provisioning (NAP), configuring each cluster independently can result in configuration drift and extra operational overhead.

In this article, you use Fleet Manager to centrally manage NAP configurations (Karpenter with AKS node classes) across multiple clusters. You can also use this approach to manage `Ec2NodeClasses` on EKS clusters and `GCENodeClass` on GKE clusters if you add them as Azure Arc-enabled member clusters.

You create a common `NodePool` and `AKSNodeClass` configuration on the Fleet Manager hub cluster, distribute the configuration to member clusters, and then deploy a workload that causes NAP to create capacity independently in each cluster.

The completed configuration looks like this:

1. Define a `NodePool` and `AKSNodeClass` on the Fleet Manager hub cluster.
2. Create a Fleet Manager `ClusterResourcePlacement` that distributes those resources to selected member clusters.
3. Fleet Manager synchronizes the configuration to the selected clusters.
4. NAP in each member cluster evaluates local workload demand.
5. NAP creates `NodeClaim` resources and provisions nodes independently in each cluster.
6. Update the configuration on the hub and allow Fleet Manager to synchronize the change across the fleet.

Important

Fleet Manager distributes your Karpenter **configuration**. It doesn't perform node-level scheduling or make Karpenter or NAP capacity decisions for member clusters. Scheduling is managed by the Kubernetes scheduler, and Karpenter/NAP manages the node selection logic.

Resources such as `NodePool`, `AKSNodeClass`, `Ec2NodeClass`, and `GCENodeClass` describe the desired configuration that you centrally manage. Resources such as `NodeClaim` represent capacity selected by Karpenter or NAP for an individual cluster and shouldn't normally be propagated between clusters.

## Scenario

Suppose that your organization operates three production AKS clusters:

| Fleet member | Azure region | Environment |
| --- | --- | --- |
| `aks-prod-east` | East US | Production |
| `aks-prod-west` | West US | Production |
| `aks-prod-europe` | West Europe | Production |

All three clusters use NAP.

Your platform team wants application workloads to use a standard compute policy:

- Use general-purpose Azure VM families.
- Use on-demand capacity.
- Set fleet-wide CPU and memory limits for NAP-managed capacity.
- Use the same AKS-specific node configuration.
- Allow NAP to choose the appropriate VM size for each workload instead of creating fixed-size node pools manually.

Rather than applying that configuration independently to every AKS cluster, you maintain the configuration on the Fleet Manager hub cluster and use Fleet Manager resource placement to distribute it.

NAP still operates independently inside each member cluster. For example, demand in `aks-prod-east` doesn't cause `aks-prod-west` to create a node.

## Before you begin

- If you don't have an Azure account, create a [free account](https://azure.microsoft.com/pricing/purchase-options/azure-account?cid=msft_learn) before you begin.
- You need a Fleet Manager with a hub cluster and member clusters with NAP or Karpenter enabled. If you don't have one, see [Create an Azure Kubernetes Fleet Manager resource and join member clusters by using the Azure CLI](quickstart-create-fleet-and-members).
- You need access to the Kubernetes API of the hub cluster. If you don't have access, see [Access the Kubernetes API for an Azure Kubernetes Fleet Manager hub cluster](access-fleet-hub-cluster-kubernetes-api).

AKS Automatic includes NAP by default. For AKS Standard clusters, [enable NAP](../aks/use-node-auto-provisioning#enable-node-auto-provisioning-nap-on-an-aks-cluster) before following this article.

## Connect to the Fleet Manager hub cluster

Set variables for your Fleet Manager resource.

```bash
RESOURCE_GROUP="<resource-group>"
FLEET_NAME="<fleet-name>"
```

Get credentials for the Fleet Manager hub cluster.

```bash
az fleet get-credentials \
    --resource-group $RESOURCE_GROUP \
    --name $FLEET_NAME
```

Verify that you can connect to the hub cluster.

```bash
kubectl get memberclusters
```

The output should list the clusters that are members of your Fleet Manager.

For example:

```text
NAME               JOINED   AGE
aks-prod-east      True     32d
aks-prod-west      True     32d
aks-prod-europe    True     28d
```

## Apply NAP CRDs to Fleet Manager hub cluster

To make the Fleet Manager hub cluster accept NAP configuration resources, deploy the Custom Resource Definitions (CRDs) for NAP on the hub cluster.

Because the Fleet Manager hub cluster doesn't run workloads, you can't enable NAP on the cluster to install the CRDs. Instead, install the CRDs from the source Helm chart as follows.

```bash
NAP_VERSION=1.x.y   # pick one from https://github.com/Azure/karpenter-provider-azure/releases
helm pull oci://mcr.microsoft.com/aks/karpenter/karpenter --version $NAP_VERSION --untar
kubectl apply --server-side -f karpenter/crds/
```

Note

To manage the open source Karpenter configuration, unpack the CRDs from the Helm chart at `oci://public.ecr.aws/karpenter/karpenter-crd`.

This action doesn't enable Karpenter or NAP on the hub cluster.

## Review the NAP resources you manage

NAP uses [Karpenter APIs](https://karpenter.sh/) to determine what capacity it can create for pending workloads.

Two resources are particularly useful for centrally managed configuration:

- **`NodePool`** defines scheduling requirements, allowed VM characteristics, capacity limits, disruption configuration, and other constraints that NAP uses when selecting nodes.
- **`AKSNodeClass`** contains Azure-specific and more custom configuration for the nodes that NAP creates, such as operating system (OS), security, or networking settings.

A `NodeClaim` serves a different purpose.

A `NodeClaim` represents a request for capacity that NAP makes in response to workload requirements. For example, a pending workload might cause NAP to create a `NodeClaim` that ultimately results in an Azure VM being provisioned.

Because workload demand differs between clusters, don't distribute `NodeClaim` resources from the Fleet Manager hub cluster. Allow NAP running in each member cluster to create and manage its own `NodeClaim` resources.

The resulting ownership model is:

| Resource | Managed centrally? | Purpose |
| --- | --- | --- |
| `NodePool` | Yes | Defines the capacity NAP is allowed to create. |
| `AKSNodeClass` | Yes | Defines AKS-specific node settings. |
| `NodeClaim` | No | Represents capacity selected by NAP in an individual member cluster. |
| `Node` | No | Represents the Kubernetes node provisioned for the cluster. |

This separation allows the platform team to centrally define policy while preserving autonomous scaling for each AKS cluster.

## Create the common NAP configuration

Create a file named `nap-platform-config.yaml`.

The following example defines a general-purpose NAP configuration. Adjust API versions and properties to match the NAP configuration supported by your AKS clusters.

```yaml
apiVersion: karpenter.sh/v1
kind: NodePool
metadata:
  name: flt-manged-general-purpose
  labels:
    fleet.azure.com/config: nap
spec:
  template:
    spec:
      nodeClassRef:
        group: karpenter.azure.com
        kind: AKSNodeClass
        name: general-purpose
      requirements:
        - key: kubernetes.io/os
          operator: In
          values:
            - linux
        - key: karpenter.sh/capacity-type
          operator: In
          values:
            - on-demand
        - key: karpenter.azure.com/sku-family
          operator: In
          values:
            - D
  limits:
    cpu: "100"
    memory: 400Gi
---
apiVersion: karpenter.azure.com/v1beta1
kind: AKSNodeClass
metadata:
  name: flt-manged-general-purpose
  labels:
    fleet.azure.com/config: nap
spec:
  osDiskSizeGB: 128
```

Note

Treat this manifest as an example policy rather than a universal production configuration. NAP supports additional VM SKU requirements, resource limits, priorities, Spot and on-demand capacity, architecture, GPU, and other constraints. Choose values that match the workloads and AKS configuration in your environment.

Apply the resources to the Fleet Manager hub cluster.

```bash
kubectl apply -f nap-platform-config.yaml
```

Verify that the resources exist.

```bash
kubectl get nodepools
kubectl get aksnodeclasses
```

At this point, you created the desired NAP configuration on the hub cluster. You didn't yet distribute it to the member clusters.

Note

Both responses show no nodes or ready status which is expected. Because NAP isn't running the hub cluster the manifests have no effect.

## Distribute the NAP configuration across the fleet

Create a file named `nap-placement.yaml`.

```yaml
apiVersion: placement.kubernetes-fleet.io/v1beta1
kind: ClusterResourcePlacement
metadata:
  name: nap-platform-config
spec:
  resourceSelectors:
    - group: karpenter.sh
      version: v1
      kind: NodePool
      labelSelector:
        matchLabels:
          fleet.azure.com/config: nap
    - group: karpenter.azure.com
      version: v1beta1
      kind: AKSNodeClass
      labelSelector:
        matchLabels:
          fleet.azure.com/config: nap
  policy:
    placementType: PickAll
```

Apply the placement.

```bash
kubectl apply -f nap-placement.yaml
```

The `PickAll` placement tells Fleet Manager to select all eligible member clusters.

Fleet Manager resource placement continuously reconciles the selected resources. Changes made to the centrally managed resources can therefore be propagated to the selected member clusters instead of requiring you to manage every cluster independently.

## Check the placement

Check the placement status.

```bash
kubectl get clusterresourceplacement nap-platform-config
```

For more information, inspect its status.

```bash
kubectl describe clusterresourceplacement nap-platform-config
```

Wait until the placement reports that the resources are successfully applied to the expected member clusters.

If a member cluster reports a failure, inspect the placement conditions before continuing.

Common causes include:

- NAP isn't enabled on the member cluster so the CRDs are missing.
- The `NodePool` or `AKSNodeClass` contains configuration unsupported by that cluster.
- The resource can't be applied because an incompatible resource already exists on the member cluster.

## Verify the configuration on a member cluster

Switch your Kubernetes context to `aks-prod-east`.

For example:

```bash
az aks get-credentials \
    --resource-group <member-resource-group> \
    --name aks-prod-east \
    --overwrite-existing
```

Check the resources.

```bash
kubectl get nodepool general-purpose
kubectl get aksnodeclass general-purpose
```

Repeat the check against another member cluster.

```bash
az aks get-credentials \
    --resource-group <member-resource-group> \
    --name aks-prod-west \
    --overwrite-existing

kubectl get nodepool general-purpose
kubectl get aksnodeclass general-purpose
```

The same desired NAP configuration is now present on both clusters.

## Trigger NAP with a sample workload

Next, verify that centralizing the configuration didn't centralize the actual scaling decision.

Deploy a workload on `aks-prod-east` that requests enough resources to require new compute capacity.

Create `nap-test.yaml`.

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: nap-test
spec:
  replicas: 3
  selector:
    matchLabels:
      app: nap-test
  template:
    metadata:
      labels:
        app: nap-test
    spec:
      containers:
        - name: pause
          image: registry.k8s.io/pause:3.10
          resources:
            requests:
              cpu: "2"
              memory: 4Gi
```

Apply the workload.

```bash
kubectl apply -f nap-test.yaml
```

Watch its pods.

```bash
kubectl get pods -w
```

If the existing cluster doesn't have enough available capacity, the pods initially remain pending while NAP evaluates their requirements.

## Observe the NodeClaim

Check the `NodeClaim` resources.

```bash
kubectl get nodeclaims
```

You should see a `NodeClaim` created by NAP.

Inspect it.

```bash
kubectl describe nodeclaim <nodeclaim-name>
```

Then watch the nodes.

```bash
kubectl get nodes -w
```

NAP selects capacity that satisfies both:

- the requirements of the pending workload, and
- the constraints defined by the centrally distributed `NodePool`.

After the node is ready, Kubernetes can schedule the pending workload onto it.

Verify the result:

```bash
kubectl get pods -o wide
```

The important distinction is that Fleet Manager didn't create this `NodeClaim`. Fleet Manager distributed the `NodePool` and `AKSNodeClass` configuration. NAP running against `aks-prod-east` observed the workload and independently determined that extra capacity was required.

If `aks-prod-west` has no equivalent pending workload, it doesn't need to create the same `NodeClaim` or node.

## Update the NAP policy centrally

Your platform team can now change NAP policy centrally.

For example, suppose you want to reduce the maximum amount of compute that NAP can provision.

Update the `NodePool` on the hub:

```yaml
limits:
  cpu: "50"
  memory: 200Gi
```

Reconnect to the Fleet Manager hub cluster if necessary and apply the updated manifest:

```bash
kubectl apply -f nap-platform-config.yaml
```

Fleet Manager detects the updated resource and reconciles the configuration onto the clusters selected by `nap-platform-config`.

Check its placement status:

```bash
kubectl get clusterresourceplacement nap-platform-config
```

Then inspect the `NodePool` on a member:

```bash
kubectl get nodepool general-purpose -o yaml
```

You can now make a single change to the centrally managed definition instead of updating each member cluster separately.

## Apply different NAP configurations to different groups of clusters

A single NAP policy might not be appropriate for every cluster.

For example, development clusters might allow Spot capacity while production clusters use only on-demand instances.

Use Fleet Manager member-cluster labels and placement policies to target different NAP configurations.

For example, label production members:

```bash
kubectl label membercluster aks-prod-east environment=production
kubectl label membercluster aks-prod-west environment=production
kubectl label membercluster aks-prod-europe environment=production
```

Change your placement policy from `PickAll` to a label-based affinity:

```yaml
policy:
  placementType: PickAll
  affinity:
    clusterAffinity:
      requiredDuringSchedulingIgnoredDuringExecution:
        clusterSelectorTerms:
          - labelSelector:
              matchLabels:
                environment: production
```

This pattern lets you maintain different centrally managed configurations, such as:

- `nap-production`
- `nap-development`
- `nap-gpu`
- `nap-spot-enabled`

without selecting individual AKS clusters in every deployment.

## Customize configuration for a subset of clusters

Sometimes most of the configuration should be common, but a specific group of clusters needs a different value.

Use [Fleet Manager resource overrides](howto-use-overrides-customize-resources-placement) to customize placed resources for selected member clusters. For example, you can maintain one common `NodePool` while using overrides to change selected values for development or regional clusters.

Consider using overrides when the configuration is fundamentally the same and only a small number of fields differ.

Use separate `NodePool` definitions and Fleet Manager resource placements when the underlying capacity policy is substantially different.

## Operational considerations

Consider the following practices when centrally managing NAP configuration.

### Manage desired state, not ephemeral state

Centrally manage configuration resources such as:

- `NodePool`
- `AKSNodeClass`

Don't attempt to propagate cluster-specific runtime resources such as:

- `NodeClaim`
- `Node`

The latter resources represent the result of NAP decisions made from the current capacity and workload state of an individual cluster.

### Validate NAP configuration before broad deployment

A change to a centrally managed `NodePool` affects every cluster that the placement selects.

For production environments, consider initially selecting a small group of clusters to validate the configuration before expanding the placement.

Use [Fleet Manager staged resource-placement rollouts](howto-staged-update-run) when configuration changes need to progress through defined groups of clusters rather than applying the changes to every selected cluster simultaneously.

### Account for regional VM availability

The same `NodePool` requirements don't guarantee that NAP chooses the same VM SKU in every Azure region.

NAP selects VM capacity based on the requirements that the `NodePool` expresses, the workload, and the capacity available to the individual AKS cluster.

Define the characteristics of acceptable capacity rather than unnecessarily constraining all clusters to a single VM SKU.

### Monitor placement and NAP independently

Fleet Manager placement status tells you whether the configuration was successfully distributed.

NAP and Kubernetes status tell you whether the configuration can satisfy an actual workload.

For example:

```bash
# Fleet configuration distribution
kubectl get clusterresourceplacement nap-platform-config

# NAP desired configuration
kubectl get nodepools
kubectl get aksnodeclasses

# Dynamically requested capacity
kubectl get nodeclaims

# Provisioned Kubernetes capacity
kubectl get nodes

# Workload scheduling
kubectl get pods
```

Keeping these layers separate makes troubleshooting easier.

If a `NodePool` isn't present, investigate resource placement.

If the `NodePool` exists but no `NodeClaim` is created for an unschedulable pod, investigate NAP scheduling requirements.

If a `NodeClaim` exists but doesn't result in a node, investigate Azure capacity, quota, networking, identity, and the status and events on the `NodeClaim`.

## Clean up

Delete the test workload from the member cluster.

```bash
kubectl delete -f nap-test.yaml
```

Reconnect to the Fleet Manager hub and remove the placement:

```bash
kubectl delete clusterresourceplacement nap-platform-config
```

If you no longer require the staged NAP configuration, remove it from the hub:

```bash
kubectl delete -f nap-platform-config.yaml
```

Review the deletion behavior of your placement before deleting centrally managed production resources.