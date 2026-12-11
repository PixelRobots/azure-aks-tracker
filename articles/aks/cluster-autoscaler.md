---
title: Use the Cluster Autoscaler in Azure Kubernetes Service (AKS) - Azure Kubernetes Service | Microsoft Learn
description: Learn how to use the cluster autoscaler to automatically scale your Azure Kubernetes Service (AKS) workloads to meet application demands.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks/cluster-autoscaler
platformId: f0d0fac1-e648-90d5-e684-3bc51db0316b
source_path: articles/aks/cluster-autoscaler.md
---

# Use the Cluster Autoscaler in Azure Kubernetes Service (AKS) - Azure Kubernetes Service

To keep up with application demands in AKS, you might need to adjust the number of nodes that run your workloads. The cluster autoscaler component watches for pods in your cluster that can't be scheduled because of resource constraints. When the cluster autoscaler detects issues, it scales up the number of nodes in the node pool to meet the application demands. It also regularly checks for underutilized nodes and removes them when workloads can be safely rescheduled and scale-down conditions are met.

This article shows you how to enable and manage the cluster autoscaler in AKS, which is based on the [open-source Kubernetes version](https://github.com/kubernetes/autoscaler/tree/master/cluster-autoscaler).

## Before you begin

This article requires Azure CLI version 2.0.76 or later for [Virtual Machine Scale Set] backed node pools, or Azure CLI version 2.90.0 or later for [Virtual Machines](virtual-machines-node-pools) backed node pools. Run `az --version` to find the version. If you need to install or upgrade, see [Install Azure CLI](/en-us/cli/azure/install-azure-cli). Managing the cluster autoscaler on node pools backed by Virtual Machines (`--vm-set-type VirtualMachines`) with the `az aks nodepool auto-scale` command group requires Azure CLI version 2.90.0 or later.

## Enable or disable the cluster autoscaler on a cluster

Important

The cluster autoscaler is a Kubernetes component. Not all AKS node pools use Virtual Machine Scale Sets: node pools backed by Virtual Machines (`--vm-set-type VirtualMachines`) are also supported. Regardless of the backing compute type, don't manually enable or edit settings for scale set or virtual machine autoscaling. Let the Kubernetes cluster autoscaler manage the required scale settings. For more information, see [Can I modify the AKS resources in the node resource group?](faq)

### Enable the cluster autoscaler on a new cluster

1. Create a resource group using the [`az group create`](/en-us/cli/azure/group#az-group-create) command.

    ```azurecli
    az group create --name myResourceGroup --location eastus
    ```
2. Create an AKS cluster using the [`az aks create`](/en-us/cli/azure/aks#az-aks-create) command and enable and configure the cluster autoscaler on the node pool for the cluster using the `--enable-cluster-autoscaler` parameter and specifying a node `--min-count` and `--max-count`. The following example command creates a cluster with a single node, enables the cluster autoscaler, and sets a minimum of one and maximum of three nodes. This example uses `--vm-set-type VirtualMachineScaleSets`, but the cluster autoscaler also supports node pools backed by Virtual Machines (`--vm-set-type VirtualMachines`):

    ```azurecli
    az aks create \
        --resource-group myResourceGroup \
        --name myAKSCluster \
        --node-count 1 \
        --vm-set-type VirtualMachineScaleSets \
        --load-balancer-sku standard \
        --enable-cluster-autoscaler \
        --min-count 1 \
        --max-count 3 \
        --generate-ssh-keys
    ```

    It takes a few minutes to create the cluster and configure the cluster autoscaler settings.

### Enable the cluster autoscaler on an existing cluster

Update an existing cluster using the [`az aks update`](/en-us/cli/azure/aks#az-aks-update) command and enable and configure the cluster autoscaler on the node pool using the `--enable-cluster-autoscaler` parameter and specifying a node `--min-count` and `--max-count`. The following example command updates an existing AKS cluster to enable the cluster autoscaler on the node pool for the cluster and sets a minimum of one and maximum of three nodes:

```azurecli
az aks update \
    --resource-group myResourceGroup \
    --name myAKSCluster \
    --enable-cluster-autoscaler \
    --min-count 1 \
    --max-count 3
```

It takes a few minutes to update the cluster and configure the cluster autoscaler settings.

### Disable the cluster autoscaler on a cluster

Disable the cluster autoscaler using the [`az aks update`](/en-us/cli/azure/aks#az-aks-update) command and the `--disable-cluster-autoscaler` parameter.

```azurecli
az aks update \
    --resource-group myResourceGroup \
    --name myAKSCluster \
    --disable-cluster-autoscaler
```

Nodes aren't removed when the cluster autoscaler is disabled.

Note

You can manually scale your cluster after disabling the cluster autoscaler using the [`az aks scale`](/en-us/cli/azure/aks#az-aks-scale) command. If you use the horizontal pod autoscaler, it continues to run with the cluster autoscaler disabled, but pods might end up unable to be scheduled if all node resources are in use.

### Re-enable the cluster autoscaler on a cluster

You can re-enable the cluster autoscaler on an existing cluster using the [`az aks update`](/en-us/cli/azure/aks#az-aks-update) command and specifying the `--enable-cluster-autoscaler`, `--min-count`, and `--max-count` parameters.

## Enable or disable the cluster autoscaler on node pools

### Use the cluster autoscaler on multiple VMSS node pools

You can use the cluster autoscaler with [multiple node pools](create-node-pools) and can enable the cluster autoscaler on each individual node pool and pass unique autoscaling rules to them.

Update the settings on an existing node pool using the [`az aks nodepool update`](/en-us/cli/azure/aks/nodepool#az-aks-nodepool-update) command.

```azurecli
az aks nodepool update \
    --resource-group myResourceGroup \
    --cluster-name myAKSCluster \
    --name nodepool1 \
    --update-cluster-autoscaler \
    --min-count 1 \
    --max-count 5
```

Note

The `--update-cluster-autoscaler` parameter on `az aks nodepool update` is supported only for node pools backed by Virtual Machine Scale Sets.

### Use the cluster autoscaler on Virtual Machines node pools

For node pools that use `--vm-set-type VirtualMachines`, use the `az aks nodepool auto-scale` command to change a node pool from `manual` mode to `auto`.

```azurecli
az aks nodepool auto-scale update \
    --resource-group myResourceGroup \
    --cluster-name myAKSCluster \
    --name nodepool1 \
    --min-count 1 \
    --max-count 5
```

### Disable the cluster autoscaler on a node pool

Disable the cluster autoscaler on a node pool using the [`az aks nodepool update`](/en-us/cli/azure/aks/nodepool#az-aks-nodepool-update) command and the `--disable-cluster-autoscaler` parameter.

```azurecli
az aks nodepool update \
    --resource-group myResourceGroup \
    --cluster-name myAKSCluster \
    --name nodepool1 \
    --disable-cluster-autoscaler
```

Note

If the node pool uses [Scale-down Mode](scale-down-mode)`Deallocate`, nodes that are deallocated when you disable the cluster autoscaler remain registered and count as unready nodes for the cluster autoscaler. For more information, see Use the cluster autoscaler with Scale-down Mode Deallocate.

### Re-enable the cluster autoscaler on a node pool

You can re-enable the cluster autoscaler on a node pool using the [`az aks nodepool update`](/en-us/cli/azure/aks/nodepool#az-aks-nodepool-update) command and specifying the `--enable-cluster-autoscaler`, `--min-count`, and `--max-count` parameters.

Note

If you plan on using the cluster autoscaler with node pools that span multiple zones and leverage scheduling features related to zones, such as volume topological scheduling, we recommend you have one node pool per zone and enable `--balance-similar-node-groups` through the autoscaler profile. This ensures the autoscaler can successfully scale up and keep the sizes of the node pools balanced.

## Update the cluster autoscaler settings

As your application demands change, you might need to adjust the cluster autoscaler node count to scale efficiently.

Change the node count using the [`az aks update`](/en-us/cli/azure/aks#az-aks-update) command and update the cluster autoscaler using the `--update-cluster-autoscaler` parameter and specifying your updated node `--min-count` and `--max-count`.

```azurecli
az aks update \
    --resource-group myResourceGroup \
    --name myAKSCluster \
    --update-cluster-autoscaler \
    --min-count 1 \
    --max-count 5
```

Note

The cluster autoscaler enforces the minimum count in cases where the actual count drops below the minimum due to external factors, such as during a spot eviction or when changing the minimum count value from the AKS API.

## Use the cluster autoscaler profile

You can configure more granular details of the cluster autoscaler by changing the default values in the cluster-wide autoscaler profile. For example, a scale down event happens after nodes are under-utilized after 10 minutes. If you have workloads that run every 15 minutes, you might want to change the autoscaler profile to scale down under-utilized nodes after 15 or 20 minutes. When you enable the cluster autoscaler, a default profile is used unless you specify different settings.

Important

The cluster autoscaler profile affects **all node pools** that use the cluster autoscaler. You can't set an autoscaler profile per node pool. When you set the profile, any existing node pools with the cluster autoscaler enabled immediately start using the profile.

### Cluster autoscaler profile settings

The following table lists the available settings for the cluster autoscaler profile:

| Setting | Description | Default value |
| --- | --- | --- |
| `scan-interval` | How often the cluster is reevaluated for scale up or down. | 10 seconds |
| `scale-down-delay-after-add` | How long after scale up that scale down evaluation resumes. | 10 minutes |
| `scale-down-delay-after-delete` | How long after node deletion that scale down evaluation resumes. | `scan-interval` |
| `scale-down-delay-after-failure` | How long after scale down failure that scale down evaluation resumes. | Three minutes |
| `scale-down-unneeded-time` | How long a node should be unneeded before it's eligible for scale down. | 10 minutes |
| `scale-down-unready-time` | How long an unready node should be unneeded before it's eligible for scale down. | 20 minutes |
| `ignore-daemonsets-utilization` | Whether DaemonSet pods will be ignored when calculating resource utilization for scale down. | `false` |
| `daemonset-eviction-for-empty-nodes` | Whether DaemonSet pods will be gracefully terminated from empty nodes. | `false` |
| `daemonset-eviction-for-occupied-nodes` | Whether DaemonSet pods will be gracefully terminated from non-empty nodes. | `true` |
| `scale-down-utilization-threshold` | The maximum value between the sum of CPU requests and sum of Memory requests of all pods running on the node divided by node's corresponding allocatable resource, below which a node can be considered for scale down. | 0.5 |
| `max-graceful-termination-sec` | Maximum number of seconds the cluster autoscaler waits for pod termination when trying to scale down a node. | 600 seconds |
| `balance-similar-node-groups` | Detects similar node pools and balances the number of nodes between them. | `false` |
| `expander` | Type of node pool [expander](https://github.com/kubernetes/autoscaler/blob/master/cluster-autoscaler/FAQ.md#what-are-expanders) uses in scale up. Possible values include `most-pods`, `random`, `least-waste`, and `priority`. | `random` |
| `skip-nodes-with-local-storage` | If `true`, cluster autoscaler doesn't delete nodes with pods with local storage, for example, EmptyDir or HostPath. | `false` |
| `skip-nodes-with-system-pods` | If `true`, cluster autoscaler doesn't delete nodes with pods from kube-system (except for DaemonSet or mirror pods). | `true` |
| `max-empty-bulk-delete` | Maximum number of empty nodes that can be deleted at the same time. | 10 nodes |
| `new-pod-scale-up-delay` | For scenarios such as burst/batch scale where you don't want CA to act before the Kubernetes scheduler could schedule all the pods, you can tell CA to ignore unscheduled pods before they reach a certain age. | 0 seconds |
| `max-total-unready-percentage` | Maximum percentage of unready nodes in the cluster. After this percentage is exceeded, CA halts operations. Deallocated nodes in node pools without the cluster autoscaler count as unready. For more information, see Use the cluster autoscaler with Scale-down Mode Deallocate. | 45% |
| `max-node-provision-time` | Maximum time the autoscaler waits for a node to be provisioned. | 15 minutes |
| `ok-total-unready-count` | Number of allowed unready nodes, irrespective of max-total-unready-percentage. Deallocated nodes in node pools without the cluster autoscaler count as unready. For more information, see Use the cluster autoscaler with Scale-down Mode Deallocate. | Three nodes |

Note

The ignore-daemonsets-utilization, daemonset-eviction-for-empty-nodes, and daemonset-eviction-for-occupied-nodes parameters are GA from API version 2024-05-01.

### Set the cluster autoscaler profile on a new cluster

Create an AKS cluster using the [`az aks create`](/en-us/cli/azure/aks#az-aks-create) command and set the cluster autoscaler profile using the `cluster-autoscaler-profile` parameter.

```azurecli
az aks create \
    --resource-group myResourceGroup \
    --name myAKSCluster \
    --node-count 1 \
    --enable-cluster-autoscaler \
    --min-count 1 \
    --max-count 3 \
    --cluster-autoscaler-profile scan-interval=30s \
    --generate-ssh-keys
```

### Set the cluster autoscaler profile on an existing cluster

Set the cluster autoscaler on an existing cluster using the [`az aks update`](/en-us/cli/azure/aks#az-aks-update) command and the `cluster-autoscaler-profile` parameter. The following example configures the scan interval setting as *30s*:

```azurecli
az aks update \
    --resource-group myResourceGroup \
    --name myAKSCluster \
    --cluster-autoscaler-profile scan-interval=30s
```

### Configure cluster autoscaler profile for aggressive scale down

Note

Scaling down aggressively is not recommended for clusters experiencing frequent scale-outs and scale-ins within short intervals, as it could potentially result in extended node provisioning times under these circumstances. Increasing `scale-down-delay-after-add` can help in these circumstances by keeping the node around longer to handle incoming workloads.

The following command configures an aggressive scale-down profile. It scans the cluster every 30 seconds, resumes scale-down evaluation immediately after a node is added and one minute after a failure, makes unneeded and unready nodes eligible for scale down after three minutes, limits graceful termination to 30 seconds, permits up to 1,000 empty nodes to be deleted at once, and raises the unready-node limits to 100 percent or 1,000 nodes. It also explicitly retains the default behavior of not skipping nodes with local storage and waiting up to 15 minutes for a node to be provisioned.

```azurecli
az aks update \
    --resource-group myResourceGroup \
    --name myAKSCluster \
    --cluster-autoscaler-profile scan-interval=30s,scale-down-delay-after-add=0m,scale-down-delay-after-failure=1m,scale-down-unneeded-time=3m,scale-down-unready-time=3m,max-graceful-termination-sec=30,skip-nodes-with-local-storage=false,max-empty-bulk-delete=1000,max-total-unready-percentage=100,ok-total-unready-count=1000,max-node-provision-time=15m
```

### Configure cluster autoscaler profile for bursty workloads

The following command configures a profile for bursty workloads. It scans the cluster every 20 seconds, pauses scale-down evaluation for 10 minutes after a node is added to retain capacity for incoming bursts, resumes evaluation one minute after a failure, makes unneeded and unready nodes eligible for scale down after five minutes, limits graceful termination to 30 seconds, permits up to 100 empty nodes to be deleted at once, and raises the unready-node limits to 100 percent or 1,000 nodes. It also explicitly retains the default behavior of not skipping nodes with local storage and waiting up to 15 minutes for a node to be provisioned.

```azurecli
az aks update \
    --resource-group "myResourceGroup" \
    --name myAKSCluster \
    --cluster-autoscaler-profile scan-interval=20s,scale-down-delay-after-add=10m,scale-down-delay-after-failure=1m,scale-down-unneeded-time=5m,scale-down-unready-time=5m,max-graceful-termination-sec=30,skip-nodes-with-local-storage=false,max-empty-bulk-delete=100,max-total-unready-percentage=100,ok-total-unready-count=1000,max-node-provision-time=15m
```

### Reset cluster autoscaler profile to default values

Reset the cluster autoscaler profile using the [`az aks update`](/en-us/cli/azure/aks#az-aks-update) command.

```azurecli
az aks update \
    --resource-group myResourceGroup \
    --name myAKSCluster \
    --cluster-autoscaler-profile ""
```

## Use the cluster autoscaler with Scale-down Mode Deallocate

When a node pool uses [Scale-down Mode](scale-down-mode)`Deallocate`, deallocated nodes remain registered in the cluster and appear as `NotReady`. The cluster autoscaler pauses scale-up and scale-down across the cluster when the number of unready nodes is greater than both `ok-total-unready-count` and `max-total-unready-percentage` multiplied by the number of registered nodes. How deallocated nodes are counted depends on whether the cluster autoscaler manages their node pool:

- **Node pools with the cluster autoscaler enabled:** Deallocated nodes don't count against the cluster-wide unready threshold. When the node pool needs to scale up, the cluster autoscaler starts deallocated nodes before provisioning new ones.
- **Node pools without the cluster autoscaler** (manually scaled node pools, or node pools where the cluster autoscaler was disabled while deallocated nodes existed): Deallocated nodes count as unready nodes.

Registered deallocated nodes from all node pools are included in the total number of nodes used to calculate the percentage.

Important

If a node pool without the cluster autoscaler has enough deallocated nodes to exceed the unready thresholds, the cluster autoscaler pauses scale-up and scale-down for **all** node pools in the cluster, including node pools that it manages. Pending pods aren't scheduled, and idle nodes aren't scaled down. Scaling resumes automatically after the number of unready nodes drops below the thresholds.

For example, a cluster has an autoscaled node pool with nine running nodes and a manually scaled node pool with 10 nodes that's scaled down to one node. The nine deallocated nodes represent 47% of the 19 registered nodes, which exceeds both the default `ok-total-unready-count` (three nodes) and `max-total-unready-percentage` (45%). The cluster autoscaler pauses scale-up and scale-down for the cluster.

To identify this condition, check the `cluster-autoscaler-status` ConfigMap in the `kube-system` namespace. The `clusterWide.health.status` field shows `Unhealthy` and the `ClusterUnhealthy` warning event is repeatedly reported, while the status of individual node groups can still show `Healthy`. For more information, see Retrieve cluster autoscaler logs and status.

To avoid or resolve this condition:

- Use Scale-down Mode `Delete` for node pools that don't use the cluster autoscaler, or scale up or delete node pools that have deallocated nodes.
- Enable the cluster autoscaler on node pools that use Scale-down Mode `Deallocate`.
- Adjust `ok-total-unready-count` and `max-total-unready-percentage` in the cluster autoscaler profile. Higher values also reduce the protection the cluster autoscaler provides when nodes become unready for other reasons.

## Use ProvisioningRequest with the cluster autoscaler

`ProvisioningRequest` is a custom resource that you can use to request resources for a group of related pods. The cluster autoscaler treats these pods as a single unit. Based on the provisioning class you specify, the cluster autoscaler can either reserve existing resources for the pods or scale up the cluster.

Note

- `ProvisioningRequest` support requires an AKS cluster running Kubernetes version 1.33 or later.
- Consider using an aggressive scale-down profile when using `ProvisioningRequest` so unused nodes from partial or unfulfilled scale-ups are removed quickly.

| Provisioning class | Description |
| --- | --- |
| `check-capacity.autoscaling.x-k8s.io` | Checks whether the cluster has enough resources for the specified pods. If the resources are available, the cluster autoscaler reserves them for the `ProvisioningRequest` for 10 minutes to prevent other `ProvisioningRequests` from claiming the same resources. |
| `best-effort-atomic-scale-up.autoscaling.x-k8s.io` | The cluster autoscaler makes a best-effort attempt to provision the full requested resources in a single scale-up operation. If it can't provision all of it, the `ProvisioningRequest` fails, and the cluster autoscaler retries it after a back-off period. |

For an end-to-end example that demonstrates Kueue integration with the cluster autoscaler and `ProvisioningRequest`, see [Use managed Kueue with the cluster autoscaler on AKS](use-managed-kueue-extension-with-the-cluster-autoscaler-on-aks).

## Retrieve cluster autoscaler logs and status

You can retrieve logs and status updates from the cluster autoscaler to help diagnose and debug autoscaler events. AKS manages the cluster autoscaler on your behalf and runs it in the managed control plane. To collect its control plane logs, create an Azure Monitor diagnostic setting for the AKS cluster in the Azure portal or use `az monitor diagnostic-settings create`, and enable the `cluster-autoscaler` log category.

# [Azure CLI](#tab/azure-cli)
1. Set up a rule for resource logs to push cluster autoscaler logs to Log Analytics using the [Configure resource log collection for AKS control plane](monitor-aks#aks-control-plane-resource-logs) instructions. Make sure you check the box for `cluster-autoscaler` when selecting options for **Logs**.
2. Select the **Logs** section on your cluster.
3. If your diagnostic settings use Azure diagnostics mode, enter the following query into Log Analytics:

    ```kusto
    AzureDiagnostics
    | where Category == "cluster-autoscaler"
    ```

    If your diagnostic settings use resource-specific mode, enter the following query instead:

    ```kusto
    AKSControlPlane
    | where Category == "cluster-autoscaler"
    ```
4. View cluster autoscaler scale-up not triggered events on CLI.

    ```bash
    kubectl get events --field-selector source=cluster-autoscaler,reason=NotTriggerScaleUp
    ```
5. View cluster autoscaler warning events on CLI.

    ```bash
    kubectl get events --field-selector source=cluster-autoscaler,type=Warning
    ```
6. The cluster autoscaler also writes out the health status to a `configmap` named `cluster-autoscaler-status`. You can retrieve this status using the following `kubectl` command:

    ```bash
    kubectl get configmap -n kube-system cluster-autoscaler-status -o yaml
    ```

Tip

If the cluster autoscaler doesn't scale up or scale down and `clusterWide.health.status` in the `cluster-autoscaler-status` ConfigMap shows `Unhealthy`, check for `NotReady` nodes in the cluster, including deallocated nodes in node pools that don't use the cluster autoscaler. For more information, see Use the cluster autoscaler with Scale-down Mode Deallocate.

# [Azure portal](#tab/azure-portal)
1. In the [Azure portal](https://portal.azure.com/), navigate to your AKS cluster.
2. In the service menu, under **Settings**, select **Node pools**.
3. Select any of the tiles for **Autoscale events**, **Autoscale warnings**, or **Scale-up not triggered** to get more details.

    [![Screenshot of the Azure portal page for a cluster's node pools.](media/cluster-autoscaler/main-blade-tiles-inline-ca.png)](media/cluster-autoscaler/main-blade-tiles-inline-ca.png#lightbox)

---

For more information, see the [Kubernetes/autoscaler GitHub project FAQ](https://github.com/kubernetes/autoscaler/blob/master/cluster-autoscaler/FAQ.md#ca-doesnt-work-but-it-used-to-work-yesterday-why).

## Cluster autoscaler metrics

You can use [control plane metrics (Preview)](monitor-control-plane-metrics) with [Azure Monitor managed service for Prometheus](/en-us/azure/azure-monitor/essentials/prometheus-metrics-overview) to collect [cluster autoscaler metrics](control-plane-metrics-default-list#minimal-ingestion-for-default-off-targets). The `controlplane-cluster-autoscaler` scrape target is disabled by default, so you must enable it to collect these metrics.

The available metrics include `cluster_autoscaler_unschedulable_pods_count` and `cluster_autoscaler_unneeded_nodes_count`, which show the number of pods that can't be scheduled and nodes marked as candidates for removal. You can also monitor whether the cluster is safe to autoscale with `cluster_autoscaler_cluster_safe_to_autoscale` and whether scale-down is in a cooldown period with `cluster_autoscaler_scale_down_in_cooldown`.