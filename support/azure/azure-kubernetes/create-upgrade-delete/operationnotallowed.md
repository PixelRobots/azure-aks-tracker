---
title: Troubleshoot cluster pending operation (OperationNotAllowed) errors in AKS - Azure | Microsoft Learn
description: Learn how to fix OperationNotAllowed errors when you start, upgrade, or scale an Azure Kubernetes Service (AKS) cluster. Follow these steps to resolve them.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/create-upgrade-delete/operationnotallowed
platformId: 152b10a4-84cf-4dfe-a086-b431c1287bc1
source_path: support/azure/azure-kubernetes/create-upgrade-delete/operationnotallowed.md
---

# Troubleshoot cluster pending operation (OperationNotAllowed) errors in AKS - Azure

## Summary

This article helps you troubleshoot and resolve `OperationNotAllowed` errors that occur when you start, upgrade, or scale an Azure Kubernetes Service (AKS) cluster, so you can complete your cluster operations without being blocked by pending operations.

## Prerequisites

Ensure you have the [Azure CLI](/en-us/cli/azure/install-azure-cli) installed.

## Symptoms

You experience multiple symptoms that include one of the following `OperationNotAllowed` error messages.

> 
> Operation is not allowed: Another operation (&lt;operation-name&gt;) is in progress, please wait for it to finish before starting a new operation. See https://aka.ms/aks-pending-operation for more details

Or, if it's an operation on an agent pool.

> 
> Operation is not allowed: Another agentpool operation (&lt;operation-name&gt;) is in progress, please wait for it to finish before starting a new operation. See https://aka.ms/aks-pending-operation for more details

Or, if it's an operation on a specific agent pool.

> 
> Managed Cluster operation is not allowed: Another operation (&lt;operation-name&gt;) is in progress on agent pool (&lt;agent-pool-name&gt;), please wait for it to finish before starting a new operation. See https://aka.ms/aks-pending-operation for more details

## Cause

Some operations take time to run. Those operations block other operations if they aren't finished.

## Solution 1: Wait until the operation finishes

In the following example, if you start a cluster from one client while the cluster is being updated from another client, the `OperationNotAllowed` error occurs.

```azurecli
az aks start  -n <myAKSCluster> -g <myResourceGroup>

(OperationNotAllowed) managed cluster is in Provisioning State(Updating) and Power State(Running), starting cannot be performed The previous operation started at '2024-02-21T13:33:55Z' and elapsed time is: '00:00:00' (RFC3339 format)
Code: OperationNotAllowed
Message: managed cluster is in Provisioning State(Starting) and Power State(Running), starting cannot be performed The previous operation started at '2024-02-21T13:33:55Z' and elapsed time is: '00:00:00' (RFC3339 format)
```

To resolve this issue, wait until the blocking operation finishes, or try aborting the long running operation by using the [az aks operation-abort](/en-us/azure/aks/manage-abort-operations) command.

## Solution 2: Avoid repeating the same operation on an AKS cluster

If you execute an operation on a cluster that's already in the desired state, the `OperationNotAllowed` error occurs.

For example, if a cluster is already stopped, executing another stop operation triggers the `OperationNotAllowed` error.

```azurecli
az aks stop -n <myAKSCluster> -g <myResourceGroup>

(OperationNotAllowed) managed cluster is not currently running, stopping cannot be performed; The stop operation started at '2024-02-13T15:01:15Z' and elapsed time is: '7 days and 01:16:37' (RFC3339 format)
Code: OperationNotAllowed
Message: managed cluster is not currently running, stopping cannot be performed; The stop operation started at '2024-02-13T15:01:15Z' and elapsed time is: '7 days and 01:16:37' (RFC3339 format)
```

To resolve this issue, start the cluster before attempting to stop it again.

## Solution 3: Check the AKS cluster provisioning state before an operation

You can also determine the current status of the cluster before you try an operation. To help diagnose the issue, run the following [az aks show](/en-us/cli/azure/aks#az-aks-show) command to retrieve detailed status about the cluster.

```azurecli
az aks show --resource-group <myResourceGroup> --name <myAKSCluster> --output table
```

Then, use the following table to take the appropriate action based on the command results. (See the `ProvisioningState` column in the `az aks show` command output table.)

| Command result | Action |
| --- | --- |
| Cluster is actively updating | Wait until the operation finishes. |
| Cluster update failed | Locate the reason for the failure in the activity logs. |
| Cluster update succeeded | Retry the start, scale, or other previously failed operation. |

## Solution 4: Retry the operation

An operation can fail because of a transient issue, and leave the resource in an inconsistent state.

In the following example, you delete the node pool &lt;agentpool&gt; but the deletion isn't complete. When you start a deletion, you can't perform any other operation on the resource. This restriction causes the scale operation to fail with the `OperationNotAllowed` error.

```output
{
"code": "OperationNotAllowed",
"details": null,
"message": "Unable to perform 'Scaling' operation on 'agentpool' since deletion was issued on 'agentpool'. The only allowed operation is deletion once deletion has started. The delete operation started at '2024-01-09T04:29:12Z' and elapsed time is: '00:30:28' (RFC3339 format)",
"subcode": ""
}
```

To resolve this error, wait for the deletion to finish. If the deletion isn't finished after a few hours, retry the deletion later.