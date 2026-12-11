---
title: Troubleshoot QuotaExceeded error code - Azure | Microsoft Learn
description: Learn how to troubleshoot the QuotaExceeded error during AKS cluster upgrades, free required cores, and complete your upgrade successfully. Start now.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/error-codes/quota-exceeded-error
platformId: 3b211b9a-1de1-8ec8-1a5b-44b85d3cc9d2
source_path: support/azure/azure-kubernetes/error-codes/quota-exceeded-error.md
---

# Troubleshoot QuotaExceeded error code - Azure

## Summary

This article explains how to identify and resolve the `QuotaExceeded` error that can occur when you upgrade an Azure Kubernetes Service (AKS) cluster.

During an AKS upgrade, the process might temporarily require extra compute resources. If your subscription doesn't have enough quota for these resources, the upgrade fails and returns a `QuotaExceeded` error.

For more information about the AKS upgrade process, see [Upgrade an Azure Kubernetes Service (AKS) cluster](/en-us/azure/aks/upgrade-cluster).

## Prerequisites

Ensure you have Azure CLI version 2.0.65 or later installed and configured. To find the version number, run `az --version`. To install or upgrade Azure CLI, see [How to install the Azure CLI](/en-us/cli/azure/install-azure-cli).

## Symptoms

An AKS cluster or node pool upgrade fails, and you receive a `QuotaExceeded` error message similar to the following example.

> 
> Create or update VMSS &lt;AKS-VM/VMSS-resource-ID&gt; failed. Operation couldn't be completed because it results in exceeding approved &lt;SKU-family) Cores quota. Additional details - Deployment Model: Resource Manager, Location: `<region>`, Current Limit: A, Current Usage: B, Additional Required: C, (Minimum) New Limit Required: D.

The error message indicates that the AKS operation requires extra compute resources, but the subscription doesn't have enough available quota for the requested resources.

## Cause

During a node pool upgrade, AKS can temporarily create extra surge nodes to keep cluster capacity while upgrading existing nodes. The number of surge nodes depends on the [`maxSurge`](/en-us/azure/aks/upgrade-aks-node-pools-rolling#overview-of-rolling-upgrade-behavior) setting. These extra nodes need compute resources in the same subscription and region as the node pool.

Azure enforces virtual CPU (vCPU) quotas at the following two levels for each subscription and region:

- **Total Regional vCPUs** - The total number of vCPUs that you can deploy across all virtual machine (VM) families in a region.
- **VM-family vCPUs** - The number of vCPUs you can deploy for a specific VM family in a region.

If the AKS operation needs more vCPUs than are available under either applicable quota, the operation can fail with a `QuotaExceeded` error.

For more information about surge nodes and the AKS upgrade process, see [Upgrade an Azure Kubernetes Service (AKS) cluster](/en-us/azure/aks/upgrade-cluster).

## Solution

Follow these steps to resolve the `QuotaExceeded` error by requesting a quota increase.

### Step 1: Identify the exceeded quota

Review the `QuotaExceeded` error message to identify the quota that prevented the operation from completing.

From the error message, identify the following information:

- **Location** - The Azure region where the quota was exceeded.
- **VM family** - The VM SKU family associated with the exceeded quota.
- **Current Limit** - The current quota limit for the identified VM family and region.
- **Current Usage** - The amount of the quota currently in use.
- **Additional Required** - The extra quota needed to complete the operation.
- **Minimum New Limit Required** - The minimum quota limit required for the operation to proceed.

Use this information to check the corresponding quota usage in the next step.

### Step 2: Check your current quota usage

Check the current compute quota usage in the region where the affected AKS node pool is deployed by running the following command in Azure CLI.

```azurecli
az vm list-usage --location <region> --output table
```

Replace `<region>` with the Azure region where the AKS cluster is deployed.

Review the output for the following information:

- **Total Regional vCPUs**.
- The **VM-family vCPU quota** that corresponds to the VM size used by the affected node pool.

In the [Azure portal](https://portal.azure.com), go to **Subscriptions**, select the subscription associated with the AKS cluster, and then select **Usage + quotas** under **Settings**. Filter the results by the region and VM family identified in the error message.

For more information about Azure vCPU quotas and how to check quota usage, see [Check vCPU quotas](/en-us/azure/virtual-machines/quotas).

Note

AKS uses surge nodes during rolling upgrades to maintain cluster capacity while existing nodes are being upgraded. The `maxSurge` value determines how many extra nodes can be created during the upgrade. A higher value can increase the temporary compute resources required to complete the upgrade.

If increasing the quota isn't immediately possible, consider whether a lower `maxSurge` value is appropriate for your workload and upgrade strategy.

Reducing `maxSurge` can reduce the number of extra nodes required at the same time, but it can also increase the time required to complete the upgrade. Consider your workload capacity and availability requirements before changing this setting.

For more information, see [How to customize node surge](/en-us/azure/aks/upgrade-aks-node-pools-rolling#configure-rolling-upgrade-settings).

### Step 3: Request a quota increase

If the required quota isn't available, request an increase for the applicable quota.

Depending on which quota is exhausted, you might have to request an increase for the following:

- The **Total Regional vCPUs** quota.
- The applicable **VM-family vCPU quota**.
- Both quotas, if neither has sufficient available quota.

To raise the limit or quota for your subscription, go to the [Azure portal](https://portal.azure.com/#blade/Microsoft_Azure_Support/HelpAndSupportBlade/newsupportrequest) and file a **Service and subscription limits (quotas)** support ticket. In this case, you need to submit a support ticket to increase the quota for compute cores. The received error message should also contain a link that you can use to perform the quota increase.

For information about requesting a quota increase in the Azure portal, see [Quickstart: Increase quota in the Azure portal](/en-us/azure/quotas/quickstart-increase-quota-portal).

For information about VM-family vCPU quota increases, see [Per-VM quota requests](/en-us/azure/quotas/per-vm-quota-requests).

### Step 4: Re-initiate the upgrade

After the quota increase, you can re-initiate the upgrade operation by reconciling the AKS cluster or the AKS node pool, depending on whether the upgrade was initiated at the cluster or node pool level.

To reconcile the AKS cluster, use Azure CLI to run the following command.

```azurecli
az aks update -g MyResourceGroup -n MyManagedCluster
```

To reconcile the AKS node pool, use Azure CLI to run the following command.

```azurecli
az aks nodepool update -g MyResourceGroup -n nodepool1 --cluster-name MyManagedCluster
```

## References

- [Upgrade options and recommendations for AKS](/en-us/azure/aks/upgrade-cluster)
- [Azure subscription and service limits, quotas, and constraints](/en-us/azure/azure-resource-manager/management/azure-subscription-service-limits)
- [Request a quota increase in the Azure portal](/en-us/azure/quotas/quickstart-increase-quota-portal)