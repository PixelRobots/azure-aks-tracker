---
title: Resolve RequestDisallowedByPolicy error when deploying an AKS cluster - Azure | Microsoft Learn
description: Learn how to fix the RequestDisallowedByPolicy error when you create, upgrade, or scale an AKS cluster. Identify the blocking Azure policy and resolve it today.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/error-codes/requestdisallowedbypolicy-error
platformId: bbbf7a2d-7b3c-fc5c-8544-5333d7b29494
source_path: support/azure/azure-kubernetes/error-codes/requestdisallowedbypolicy-error.md
---

# Resolve RequestDisallowedByPolicy error when deploying an AKS cluster - Azure

## Summary

This article helps you resolve the `RequestDisallowedByPolicy` error that can occur when you create an Azure Kubernetes Service (AKS) cluster or run operations on an existing cluster. Learn how to identify the [Azure Policy](/en-us/azure/governance/policy/overview) assignment that blocks the operation and how to resolve it.

## Symptoms

When you create an AKS cluster, you receive an error message that resembles the following one:

```output
Resource request failed due to RequestDisallowedByPolicy. Please see https://aka.ms/aks-requestdisallowedbypolicy for more details. The detailed error message: Code="RequestDisallowedByPolicy"
Message="Resource 'MC_myResourceGroup_myAKSCluster_eastus' was disallowed by policy. Policy identifiers: '[{"policyAssignment":{"name":"...","id":"..."},"policyDefinition":{"name":"...","id":"..."}}]'."
```

The same error can also occur on an existing cluster when you:

- Upgrade the cluster or a node pool.
- Scale a node pool manually or through the [cluster autoscaler](/en-us/azure/aks/cluster-autoscaler).
- Add a node pool.
- Run `az aks update` or another operation that changes the cluster configuration.

## Cause

For security or compliance reasons, administrators assign Azure policies at the management group, subscription, or resource group level to restrict how you deploy resources. You inherit policies assigned at a higher scope, and they can be part of an [initiative](/en-us/azure/governance/policy/concepts/initiative-definition-structure). This inheritance means that the policy might not be visible or editable at the subscription level.

AKS creates and manages infrastructure resources, such as virtual machine scale sets, load balancers, public IP addresses, network security groups, route tables, and disks, in a separate [node resource group](/en-us/azure/aks/faq#why-are-two-resource-groups-created-with-aks) (by default, `MC_<resource-group>_<cluster-name>_<region>`). Policies in scope apply to these resources too. When a policy with a `Deny` effect matches any of them, the operation fails.

The following table lists common examples:

| Policy example | Why it affects AKS | What to consider |
| --- | --- | --- |
| Deny public IP addresses | By default, AKS uses the [`loadBalancer` outbound type](/en-us/azure/aks/egress-outboundtype), which creates a public IP address for egress. A [NAT gateway](/en-us/azure/aks/nat-gateway) also requires a public IP address or prefix. | Exempt the node resource group, or adjust the policy. For new clusters, you can plan an outbound type that doesn't require a public IP address, such as [`userDefinedRouting`](/en-us/azure/aks/egress-udr) or a [network isolated cluster](/en-us/azure/aks/concepts-network-isolated). Changing the outbound type of an existing cluster isn't always possible or straightforward. |
| Naming conventions for resource groups | The default node resource group name doesn't follow custom naming rules. | Exempt the node resource group naming, or adjust the policy. You can set a [custom node resource group name](/en-us/azure/aks/faq#can-i-provide-my-own-name-for-the-aks-node-resource-group) only at cluster creation (`--node-resource-group`). You can't change it later. |
| Allowed locations | AKS creates infrastructure resources in the cluster region. | Make sure that the policy allows the cluster region for both the cluster resource group and the node resource group. |
| Allowed virtual machine SKUs | Node pools use the VM size that you specify. | Allow the required VM size in the policy, or choose a VM size that the policy permits. |
| Not allowed resource types, or restrictions on network security groups or route tables | AKS creates or modifies these resources in the node resource group. | Exempt the node resource group, or adjust the policy. |

Note

This error is returned by Azure Resource Manager. It's different from admission denials returned by the [Azure Policy add-on for AKS](/en-us/azure/aks/use-azure-policy), which occur inside the cluster when you deploy Kubernetes resources (for example, by using `kubectl apply`).

Note

Only you can manage the policies in your environment. Microsoft can't disable or bypass those policies.

## Solution

1. Find the policy that blocks the operation. The error message lists the blocking policy assignment and policy definition under `Policy identifiers`. For example:

    ```output
    Code: RequestDisallowedByPolicy
    Message: Resource 'resourcegroup' was disallowed by policy. Policy identifiers:
    ```

    ```json
    [
      {
        "policyAssignment": {
          "name": "Not allowed resource types",
          "id": "/subscriptions/00000000-0000-0000-0000-000000000000/providers/Microsoft.Authorization/policyAssignments/00000000000000000000000"
        },
        "policyDefinition": {
          "name": "Not allowed resource types",
          "id": "/subscriptions/00000000-0000-0000-0000-000000000000/providers/Microsoft.Authorization/policyDefinitions/not-allowed-resourcetypes",
          "version": "1.0.0"
        }
      }
    ]
    ```

    - The **policy assignment** is where the policy is applied (scope and parameters). Create an exemption against the assignment.
    - The **policy definition** describes the rule and its effect.
2. Get the details of the assignment and definition. Find them in the Azure portal under **Policy** &gt; **Assignments**, or by using the Azure CLI:

    ```azurecli
    az policy assignment show --ids "<policy-assignment-id>"
    az policy definition show --name "<policy-definition-name>"
    ```

    If the definition is part of an initiative, use [az policy set-definition show](/en-us/cli/azure/policy/set-definition#az-policy-set-definition-show). You can also review the failed operation in the [Azure activity log](/en-us/azure/azure-monitor/essentials/activity-log) for the full policy details. For more information, see [RequestDisallowedByPolicy error with Azure resource policy](/en-us/azure/azure-resource-manager/troubleshooting/error-policy-requestdisallowedbypolicy).
3. Resolve the conflict by using one of the following options:

    - **Update the deployment** to comply with the policy, if the required change is possible for your cluster configuration.
    - **Update the policy assignment** (for example, its parameters or scope).
    - **Create a [policy exemption](/en-us/azure/governance/policy/concepts/exemption-structure)**. Scope the exemption as narrowly as possible, for example, to the node resource group. You need the `Microsoft.Authorization/policyExemptions/write` permission. For example:

        ```azurecli
        az policy exemption create \
            --name "<exemption-name>" \
            --policy-assignment "<policy-assignment-id>" \
            --exemption-category Waiver \
            --scope "/subscriptions/<subscription-id>/resourceGroups/<node-resource-group>"
        ```

        For more information, see [az policy exemption create](/en-us/cli/azure/policy/exemption#az-policy-exemption-create).

    If the policy is assigned at a scope that you can't manage, such as a management group, contact the administrator who owns the assignment.
4. Retry the operation.

Note

If the cluster is in a failed state after you resolve the policy conflict, run `az aks update --resource-group <resource-group> --name <cluster-name>`. This command reconciles the cluster and retries the last failed operation. If the cluster creation failed before the cluster resource was created, consider retrying the cluster creation instead. For more information, see [Troubleshoot Azure Kubernetes Service clusters or nodes in a failed state](../availability-performance/cluster-node-virtual-machine-failed-state).

## References

- [General troubleshooting of AKS cluster creation issues](../create-upgrade-delete/troubleshoot-aks-cluster-creation-issues)
- [Overview of Azure Policy](/en-us/azure/governance/policy/overview)
- [Azure Policy exemption structure](/en-us/azure/governance/policy/concepts/exemption-structure)
- [Customize cluster egress with outbound types in AKS](/en-us/azure/aks/egress-outboundtype)
- [Network isolated AKS clusters](/en-us/azure/aks/concepts-network-isolated)