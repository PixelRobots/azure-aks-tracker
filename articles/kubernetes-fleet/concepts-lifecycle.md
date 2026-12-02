---
layout: Conceptual
title: Azure Kubernetes Fleet Manager hub cluster overview | Microsoft Learn
canonicalUrl: https://learn.microsoft.com/en-us/azure/kubernetes-fleet/concepts-lifecycle
breadcrumb_path: /azure/breadcrumb/azure-aks/toc.json
feedback_help_link_url: https://learn.microsoft.com/answers/tags/200/azure-kubernetes-service/
feedback_help_link_type: get-help-at-qna
feedback_product_url: https://feedback.azure.com/d365community/forum/aabe212a-f724-ec11-b6e6-000d3a4f0da0
feedback_system: Standard
permissioned-type: public
recommendations: true
recommendation_types:
- Training
- Certification
uhfHeaderId: azure
ms.suite: office
adobe-target: true
learn_banner_products:
- azure
description: This article provides an overview on the Azure Kubernetes Fleet Manager hub cluster.
ms.date: 2026-12-01T00:00:00.0000000Z
author: sjwaight
ms.author: simonwaight
ms.service: azure-kubernetes-fleet-manager
ms.topic: concept-article
ai-usage: ai-assisted
locale: en-us
document_id: 762f8caf-55a6-6f8c-ecd0-b2dfe3fc15ee
document_version_independent_id: 95ebd456-6082-f527-72a2-d4db24f56957
original_content_git_url: https://github.com/MicrosoftDocs/azure-aks-docs-pr/blob/live/articles/kubernetes-fleet/concepts-lifecycle.md
site_name: Docs
depot_name: Learn.azure-aks
page_type: conceptual
toc_rel: toc.json
asset_id: kubernetes-fleet/concepts-lifecycle
moniker_range_name: 
monikers: []
item_type: Content
source_path: articles/kubernetes-fleet/concepts-lifecycle.md
cmProducts:
- https://authoring-docs-microsoft.poolparty.biz/devrel/68ec7f3a-2bc6-459f-b959-19beb729907d
- https://authoring-docs-microsoft.poolparty.biz/devrel/fcc3cd4a-59ea-47a2-9cc1-784142a5a25d
- https://authoring-docs-microsoft.poolparty.biz/devrel/d44a5346-5de4-439c-b804-7b2a536cbb55
spProducts:
- https://authoring-docs-microsoft.poolparty.biz/devrel/90370425-aca4-4a39-9533-d52e5e002a5d
- https://authoring-docs-microsoft.poolparty.biz/devrel/d7a55faf-a992-4e27-aa3a-eadc9830e778
- https://authoring-docs-microsoft.poolparty.biz/devrel/da41a22b-b7a0-42d3-9c35-50da1c2b7b87
platformId: a1b01667-090b-5973-c008-600e3c657437
---

# Azure Kubernetes Fleet Manager hub cluster overview | Microsoft Learn

**Applies to:** ✔️ Fleet Manager with hub cluster

When enabled, the Fleet Manager hub cluster serves as the central management point for Kubernetes resource propagation across member clusters using [resource placement](concepts-resource-placement).

## What are Fleet Manager hub clusters?

In Azure Kubernetes Fleet Manager, hub clusters play a crucial role in managing multiple member clusters, but they're optional.

The hub cluster facilitates resource placement and Fleet Managed Namespaces via a managed version of [KubeFleet](https://kubefleet.dev/).

In this configuration, a fleet consists of the following components:

![A diagram of the fleet resource when configured with a hub cluster, including the hub cluster agent and the member cluster agent.](media/concepts-fleet/fleet-architecture.png)

- **fleet-hub-agent**: A Kubernetes controller that creates and reconciles all the fleet-related custom resources (CRs) in the hub cluster.
- **fleet-member-agent**: A Kubernetes controller that creates and reconciles all the fleet-related CRs in the member clusters. This controller pulls the latest CRs from the hub cluster and consistently reconciles the member clusters to match the desired state.

## Hub cluster configuration

A Fleet Manager hub cluster is a fully managed Azure Kubernetes Service (AKS) cluster that has the following properties:

- **Cluster name and location:** the hub cluster is always named `hub` and is created in the same Azure region as the Fleet Manager.
- **Azure Resource Group for hub cluster:** the hub cluster AKS resource is created in a managed resource group with the naming format `FL_{fleet_manager_resource_group}_{fleet_manager_name}_{azure_region}`.
- **Azure Resource Group for hub cluster resources:** like any AKS cluster, the hub cluster has Azure resources such as an agent node pool virtual machine scale set and virtual network that are created in a managed resource group with the naming format `MC_FL_{fleet_manager_resource_group}_{fleet_manager_name}_{azure_region}`.
- **Hub cluster node:** The hub cluster has a node pool with a single node running Azure Linux. The node doesn't run any pods and doesn't affect hub cluster performance. When creating a hub cluster from the Azure CLI, you can choose the node Virtual Machine (VM) SKU type by using the `--vm-size` parameter.
- **Network configuration:** public hub clusters have a public API server, with an associated public IP address. When configured for private access, the API server is only accessible via an Azure virtual network.

## Hub cluster restrictions

The hub cluster has the following restrictions that ensure it functions as required for resource propagation and management:

- **Command Invocation Disabled:** Using command invocation via the Azure CLI ([az aks command invoke](/en-us/azure/aks/access-private-cluster)) is disabled for hub clusters.
- **Local Authentication Disabled:** Access via admin `kubeconfig` is disabled, ensuring that authentication is exclusively handled through Microsoft Entra ID, enhancing security by centralizing access control. Use [az fleet get-credentials](/en-us/cli/azure/fleet#az-fleet-get-credentials) to obtain the `kubeconfig` for the hub cluster.
- **Deny Assignments:** Changes to the Azure configuration of the hub cluster and associated resources are blocked through [Azure Deny Assignments](/en-us/azure/role-based-access-control/deny-assignments). The following Deny Assignments are used:
    - `FLRG-DenyAssignments-{guid}`: Applied on the hub cluster resource group, preventing users from modifying the hub cluster.
    - `kubernetes.azure.com/{guid}` (optional): This deny assignment prevents users from modifying the hub cluster AKS resources (Virtual Machine Scale Sets, networks), as described in [AKS node resource group lockdown](/en-us/azure/aks/node-resource-group-lockdown).
- **Applied Resources not instantiated:** The hub cluster doesn't schedule applied Kubernetes resources onto the hub cluster node. Some Kubernetes resources must be applied using an envelope object to avoid side effects on the hub cluster. For more information about envelope objects, see the [documentation of Envelope Objects](quickstart-envelope-reserved-resources).

### Protected-resource access restrictions

Important

Starting March 1, 2027, Fleet Manager hub clusters deny access to protected service-managed resources and privileged interfaces. These restrictions apply in addition to Azure role-based access control (Azure RBAC). An Azure role assignment that previously allowed a request doesn't override these restrictions.

The following Kubernetes API requests are denied:

- All identity impersonation requests.
- All operations other than `get`, `list`, and `watch` in namespaces with names that begin with `fleet-` or `kube-`.
- `get`, `list`, and `watch` requests for pods, secrets, service accounts, roles, and role bindings in namespaces with names that begin with `fleet-` or `kube-`.
- Cross-namespace `list` and `watch` requests for pods, secrets, service accounts, roles, and role bindings.
- Write requests for cluster roles and cluster role bindings.
- Read and write requests to the `nodes/proxy` subresource.
- Write requests for validating admission policies, validating admission policy bindings, and validating webhook configurations with names that begin with `fleet-builtin-`.
- Collection deletion requests for validating admission policies, validating admission policy bindings, and validating webhook configurations.

Other supported operations in customer-managed namespaces remain available.

#### Identify affected Fleet Manager resources and automation

A Fleet Manager resource is potentially affected if it has a hub cluster enabled. Use [Azure Resource Graph Explorer](/en-us/azure/governance/resource-graph/first-query-portal) to find these resources:

```kusto
Resources
| where type =~ "microsoft.containerservice/fleets"
| where isnotnull(properties.hubProfile)
| project id, name, subscriptionId, resourceGroup, location
```

Having a hub cluster doesn't necessarily mean that you need to take action. You're affected only if your users, scripts, controllers, or CI/CD pipelines send one of the restricted requests to the hub cluster.

Review automation that accesses the hub cluster for:

- Impersonation options or headers, including `--as` and `--as-group`.
- Requests to `nodes/proxy`.
- Access to namespaces with names that begin with `fleet-` or `kube-`.
- Cluster-wide or `--all-namespaces` list and watch requests for protected resources.
- Changes to cluster roles or cluster role bindings.
- Changes to validation resources with names that begin with `fleet-builtin-`.
- Collection deletion of validation resources.

#### Update affected automation

Before March 1, 2027:

- Move customer-owned resources and automation out of namespaces with names that begin with `fleet-` or `kube-`.
- Scope list and watch requests for pods, secrets, service accounts, roles, and role bindings to customer-managed namespaces.
- For resource placement, wrap cluster roles and cluster role bindings in a `ClusterResourceEnvelope`. For more information, see [Use envelope objects to safely place resources](quickstart-envelope-reserved-resources).
- For programmatic access to the hub cluster, use a dedicated Microsoft Entra identity, assign it the least-privileged Fleet Manager RBAC role required, and don't use identity impersonation.
- Stop using the `nodes/proxy` subresource.
- Don't modify validation resources with names that begin with `fleet-builtin-`.
- Replace collection deletion of validation resources with requests scoped to customer-managed resources.
- Test the updated automation before the enforcement date.

If you don't update affected automation before March 1, 2027, its restricted requests receive authorization-denied responses. Scripts, controllers, deployments, or operational workflows that depend on those requests might fail or repeatedly retry. If you don't use any restricted operations, no action is required.

### Placement and override authorization

Important

Starting April 1, 2027, Fleet Manager checks the requesting identity's permissions on selected hub-cluster resources before accepting create or update requests for placements and overrides. Requests that previously succeeded might be rejected if the requester doesn't have the required permissions.

The checks apply to `ClusterResourcePlacement`, `ResourcePlacement`, `ClusterResourceOverride`, and `ResourceOverride`. They use the authenticated identity submitting the request, including identities used by scripts, controllers, and continuous integration and continuous delivery (CI/CD) pipelines. Permissions held by Fleet controllers don't grant those permissions to the requester.

Fleet rejects requests when required access isn't granted or authorization can't be established. Having permission to create or update a placement or override object isn't sufficient by itself. The requester also needs the applicable permissions on the resources that the object selects.

#### Identify affected placements, overrides, and identities

Use the Azure Resource Graph query for hub-enabled Fleet Manager resources to inventory potentially affected resources, including their subscription IDs and regions. The query identifies hub-enabled fleets, not missing permissions or affected Kubernetes objects.

For each hub cluster, review:

- Users and automation that create or update placements and overrides.
- Resource selectors, including resource names, label selectors, namespaces, and namespace selection scopes.
- Override rules that patch or delete resources.
- Overrides of roles and role bindings.
- Envelope objects selected for placement or override.

You need to take action only where a requesting identity lacks the required access. No API migration is required.

#### Required permissions on selected resources

The checks evaluate Kubernetes API verbs on hub-cluster resources, not permissions on the propagated copies in member clusters.

| Selection or operation | Required permission |
| --- | --- |
| Placement selects a resource by name. | `get` on that resource. |
| Placement enumerates resources, including through a label selector or a selector without a name. | `list` on the selected resource type in the selected scope. |
| Placement selects a namespace and its contents. | `get` on a named namespace, or `list` when enumerating namespaces, plus `list` on eligible resource types propagated from each selected namespace. |
| Override uses a JSON patch rule. | `patch` on selected targets. |
| Override uses a whole-resource delete rule. | `delete` on selected targets. |
| Override changes role rules, or cluster-role aggregation rules or labels. | Applicable `patch` access plus `escalate` on the selected role or cluster role. |
| Override patches a role binding or cluster role binding. | Applicable `patch` access plus `bind` checks on role types that the binding can reference. |

If an override contains both patch and delete rules, the requester needs both permissions. An override selecting a namespace also checks the applicable mutation permissions on namespaced resource types in that namespace.

Label selectors don't narrow the scope of a `list` permission check. A name-scoped permission alone doesn't authorize enumeration. When possible, use a named resource selector or a narrower supported namespace selection scope instead of granting broader access.

Envelope objects are authorized as the selected resources without inspecting their wrapped manifests. For example, a placement selecting a named `ClusterResourceEnvelope` requires `get` on that envelope. An override patching an envelope requires `patch` on the envelope, rather than mutation permissions on its wrapped objects. See [Use envelope objects to safely place resources](quickstart-envelope-reserved-resources).

Note

These admission checks don't bypass protected-resource access restrictions. In particular, don't attempt to grant access by creating or modifying cluster roles or cluster role bindings on managed hub clusters, where those writes are restricted.

#### Update permissions and validate automation

Complete these steps before April 1, 2027:

1. Connect to each affected hub cluster using the identity that submits production requests. Follow [Access the Fleet Manager hub cluster Kubernetes API](access-fleet-hub-cluster-kubernetes-api). Don't use impersonation options such as `--as` or `--as-group`, which hub clusters restrict.
2. Check the exact resource types, names, verbs, and namespaces used by your placements and overrides. For example, for a named ConfigMap in the `app` namespace:

    ```bash
    # A placement selects this ConfigMap by name.
    kubectl auth can-i get configmaps/example-config --namespace app
    
    # A placement enumerates ConfigMaps in this namespace.
    kubectl auth can-i list configmaps --namespace app
    
    # An override patches this ConfigMap.
    kubectl auth can-i patch configmaps/example-config --namespace app
    
    # A delete override removes this ConfigMap from placement.
    kubectl auth can-i delete configmaps/example-config --namespace app
    ```

    These examples check individual permissions, not every permission that a placement or override might require. Repeat the checks for each selected resource type and scope. See the [kubectl auth can-i reference](https://kubernetes.io/docs/reference/kubectl/generated/kubectl_auth/kubectl_auth_can-i/).
3. Ask your access administrator to grant only the missing permissions through the authorization mechanism used by your identity. For Microsoft Entra identities using Azure RBAC, review the Fleet Manager role assignments described in [Access the Fleet Manager hub cluster Kubernetes API](access-fleet-hub-cluster-kubernetes-api). Where Kubernetes RBAC applies, review the supported Roles and RoleBindings in customer-managed namespaces. Don't grant blanket administrator access to avoid a specific permission check.
4. Validate representative create and update requests with the same identities and manifests used in production. You can use a server-side dry run to invoke admission without persisting the change:

    ```bash
    kubectl apply --dry-run=server --filename placement.yaml
    kubectl apply --dry-run=server --filename override.yaml
    ```

    Replace the file names with your manifests. A dry run checks the authorization behavior currently deployed on the hub; a successful request before enforcement doesn't prove compliance with checks that aren't enabled yet. Individual permission checks also don't prove that every admission check succeeds.
5. If access is denied, review the reported resource, verb, and scope with your access administrator. If authorization can't be established, investigate the reported error rather than granting broader permissions. Retest after resolving the cause.

If affected automation isn't updated, its placement or override create and update requests might fail or repeatedly retry starting at the enforcement time. Identities already holding the required access need no permission changes.

These checks evaluate selections at admission time. Continuous authorization of resources that match dynamic selectors later isn't part of this change.

## Requirements from customers

In order for Fleet Manager to create and keep hub clusters up-to-date with the latest patches, ensure that:

- **Azure policy doesn't block cluster creation.** The hub cluster is a managed AKS cluster. If you can't create AKS clusters you can't create a Fleet Manager hub cluster.
- **Subscription has sufficient quota.** One extra VM instance of the hub cluster's node is required during the cluster upgrade process. For more information on increasing quota, see [documentation on quota](/en-us/azure/quotas/regional-quota-requests).
- **Hub cluster has internet access.** Outbound connectivity is required to install updates. Private hubs on networks with user-defined routing (UDR) or firewall rules might block outbound connectivity. For more information on outbound connectivity, see [documentation on AKS outbound network](/en-us/azure/aks/outbound-rules-control-egress).
- **API server can reach the hub nodes.** If NSG rules on a private hub cluster with [API server VNet integration](../aks/api-server-vnet-integration) restrict traffic between subnets, allow inbound traffic from the API server subnet to the cluster subnet on TCP port 10250. Without this rule, operations that use the kubelet API, such as retrieving logs or running `exec`, fail. For all required rules, see [NSG security rules for API server VNet integration](../aks/api-server-vnet-integration#network-security-group-nsg-security-rules).
- **No need to manage updates to the Fleet Manager hub cluster.** Microsoft automatically updates the hub cluster to the latest version of Kubernetes or node image as they become available from AKS. Update releases can be tracked on the [AKS Release Tracker](https://releases.aks.azure.com).