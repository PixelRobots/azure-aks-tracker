---
title: Resolve az aks command invoke failures for AKS - Azure | Microsoft Learn
description: Resolve az aks command invoke failures in Azure CLI for private AKS clusters. Review the causes and apply the fixes to restore cluster access.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/connectivity/resolve-az-aks-command-invoke-failures
platformId: 621cc427-572e-cd7a-809e-f01d68309167
source_path: support/azure/azure-kubernetes/connectivity/resolve-az-aks-command-invoke-failures.md
---

# Resolve az aks command invoke failures for AKS - Azure

## Summary

This article explains how to resolve [az aks command invoke](/en-us/cli/azure/aks/command#az-aks-command-invoke) failures in Azure CLI so you can restore access to your Azure Kubernetes Service (AKS) cluster, especially a [private AKS cluster](/en-us/azure/aks/command-invoke).

Other connection methods need extra configuration components, as shown in the following table.

| Connection methods | Extra configuration component |
| --- | --- |
| Virtual network | Virtual private network (VPN) |
| Peered network | [Azure ExpressRoute](/en-us/azure/expressroute/expressroute-introduction) |
| Private endpoint | [Jumpbox](/en-us/azure/cloud-adoption-framework/scenarios/cloud-scale-analytics/architectures/connect-to-environments-privately) |

The `az aks command invoke` Azure CLI command is an alternative way of connecting to a cluster that doesn't require extra configuration components.

When you run the `az aks command invoke` command, Azure CLI automatically creates a `command-<ID>` pod in the `aks-command` namespace to access the AKS cluster and retrieve the required information.

## Prerequisites

Ensure you have the following prerequisites installed and configured:

- [Azure CLI](/en-us/cli/azure/install-azure-cli).
- The Kubernetes [kubectl](https://kubernetes.io/docs/reference/kubectl/overview/) tool. To install kubectl by using Azure CLI, run the [az aks install-cli](/en-us/cli/azure/aks#az-aks-install-cli) command.

## Symptoms

The following table lists common `az aks command invoke` error messages. Each error message links to the section that describes why the error occurs and how to fix it.

| Error message | Link |
| --- | --- |
| Operation returned an invalid status 'Not Found' | Cause 1: Node or resource constraints prevent pod creation |
| Failed to run command in managed cluster due to kubernetes failure. details: admission webhook "validation.gatekeeper.sh" denied the request: &lt;policy-specific-message&gt; | Cause 2: Azure Policy doesn't allow the pod creation |
| Error from server (Forbidden): namespaces is forbidden: User "&lt;ID&gt;" cannot list resource "&lt;resource&gt;" in API group "" at the cluster scope | Cause 3: Required roles aren't granted |
| Failed to connect to MSI. Please make sure MSI is configured correctly.Get Token request returned: Response [400]; | Cause 4: There's a Cloud Shell issue |

### Cause 1: Node or resource constraints prevent pod creation

The operation returns a `Not Found` status because the `command-<ID>` pod can't reach a successful state, such as `Running`. In many cases, the pod stays in the `Pending` state. In this case, the nodes can't schedule the pod. This scenario can have different causes, such as the following causes:

- Resource constraints
- Nodes that have a `NotReady` or `SchedulingDisabled` state
- Nodes that have taints that the pod can't tolerate
- Other causes

Here are sample error messages for `KubernetesPerformanceError` or `KubernetesOperationError`.

```output
(KubernetesPerformanceError) Failed to run command due to cluster perf issue, container command-357ebsdfsd342869 in aks-command namespace did not start within 30s on your cluster, retry may helps. If issue persist, you may need to tune your cluster with better performance (larger node/paid tier).
Code: KubernetesPerformanceError
Message: Failed to run command due to cluster perf issue, container command-357ebc50d40c47a4a247ab6e067d2869 in aks-command namespace did not start within 30s on your cluster, retry may helps. If issue persist, you may need to tune your cluster with better performance (larger node/paid tier).
```

When you run `az aks command invoke`, AKS creates a `command-<ID>` pod in the `aks-command` namespace. The cluster must schedule the pod onto an eligible node.

The pod can remain in a `Pending` state if no node satisfies its scheduling requirements. Possible reasons include:

- Nodes are `NotReady` or marked as unschedulable.
- Nodes don't have sufficient allocatable CPU or memory to satisfy the pod's resource requests.
- Nodes have taints that the `command-<ID>` pod doesn't tolerate.
- Nodes don't satisfy the pod's node selector, affinity, or other scheduling constraints.

### Solution 1: Change the configuration so you can schedule and run the pod

Adjust the configuration to ensure that the cluster can schedule and run the `command-<ID>` pod. The following examples can help you resolve this problem:

- Increase the node pool size if the cluster needs more capacity, and ensure that an eligible node doesn't have scheduling constraints, such as untolerated taints, that prevent the cluster from scheduling the `command-<ID>` pod.
- Ensure that eligible nodes have sufficient allocatable CPU and memory for the `command-<ID>` pod. If necessary, scale the node pool or adjust the resource requests of other workloads to make capacity available.

This guidance avoids implying that you should modify the resource requests or limits of the automatically generated `command-<ID>` pod.

### Cause 2: Azure Policy doesn't allow the pod creation

If you have specific Azure policies, the `az aks command invoke` command can fail because of a disallowed configuration in the `command-<ID>` pod. For example, you might have an Azure policy that requires a read-only root file system or other specific configuration.

### Solution 2: Exempt the namespace for policies that prohibit pod creation

Exempt the `aks-command` namespace for the associated Azure policies that don't allow the pod creation. For more information about exemption, see [Understand scope in Azure Policy](/en-us/azure/governance/policy/concepts/scope#:%7E:text=Exemption%20%2D%20A%20resource,Exemption%20definition).

To exempt an Azure Policy, follow these steps:

1. In the [Azure portal](https://portal.azure.com), search for and select **Policy**.
2. In the **Policy** navigation pane, locate the **Authoring** section, and then select **Assignments**.
3. In the table of assignments, find the row that contains the **Assignment name** that you want to change, and then select the name of the assignment.
4. In the policy assignment page for that assignment, select **Edit assignment**.
5. Select the **Parameters** tab.
6. Clear the **Only show parameters that need input or review** option.
7. In the **Namespace exclusions** box, add the *aks-command* namespace to the list of namespaces to be excluded.

Alternatively, if the policy isn't a built-in policy, check the configuration of the `command-<ID>` pod, and adjust the policy as necessary. To explore the pod's YAML configuration, run the following command.

```bash
kubectl get pods command-<ID> --namespace aks-command --output yaml
```

You can exempt the `aks-command` namespace from restrictive policies by running the following command.

```bash
az policy exemption create --name ExemptAksCommand --scope /subscriptions/{subscription-id}/resourceGroups/{resource-group}/providers/Microsoft.ContainerService/managedClusters/{aks-cluster} --policyAssignment /subscriptions/{subscription-id}/providers/Microsoft.Authorization/policyAssignments/{policy-assignment-id}
```

### Cause 3: Required roles aren't granted

To use the `az aks command invoke` command, you must have access to the following roles on the cluster:

- `Microsoft.ContainerService/managedClusters/runCommand/action`
- `Microsoft.ContainerService/managedClusters/commandResults/read`

If you don't have these roles, the `az aks command invoke` command can't retrieve the required information.

### Solution 3: Add the required roles

To resolve this issue, follow these steps:

1. Add the `Microsoft.ContainerService/managedClusters/runCommand/action` and `Microsoft.ContainerService/managedClusters/commandResults/read` roles.
2. Assign the necessary roles to the user.

    ```bash
    az role assignment create --assignee {user-principal-name} --role "Azure Kubernetes Service Cluster User Role" --scope /subscriptions/{subscription-id}/resourceGroups/{resource-group}/providers/Microsoft.ContainerService/managedClusters/{aks-cluster}
    ```

    Ensure that the Azure RBAC role assigned to the user includes both of the following permissions:

> 
> - `Microsoft.ContainerService/managedClusters/runCommand/action`
> - `Microsoft.ContainerService/managedClusters/commandResults/read`
> 
> 
> Review the [Azure built-in roles for Containers](/en-us/azure/role-based-access-control/built-in-roles/containers) documentation to determine whether an existing built-in role provides both permissions. If an appropriate built-in role isn't available, or if the available built-in role grants more permissions than required, create a custom Azure RBAC role containing both actions and assign it at the AKS cluster scope.

### Cause 4: There's a Cloud Shell issue

The `az aks command invoke` command isn't processed as expected when you run it directly in the [Azure Cloud Shell](/en-us/azure/cloud-shell/overview) environment. This behavior is a known issue in Cloud Shell.

### Solution 4a: Run the az login command first

In Cloud Shell, run the [az login](/en-us/cli/azure/reference-index#az-login) command before you run the `az aks command invoke` command. The following example shows how to do this.

```bash
az login
az aks command invoke --resource-group {resource-group} --name {aks-cluster} --command "kubectl get pods"
```

### Solution 4b: Run the command on a local computer or a virtual machine

Run the `az aks command invoke` command on a local computer or any virtual machine (VM) that has Azure CLI installed.

**Third-party information disclaimer**

The third-party products that this article discusses are manufactured by companies that are independent of Microsoft. Microsoft makes no warranty, implied or otherwise, about the performance or reliability of these products.