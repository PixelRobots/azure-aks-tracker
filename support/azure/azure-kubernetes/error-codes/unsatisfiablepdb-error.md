---
title: Troubleshoot UnsatisfiablePDB error with AKS cluster upgrades - Azure | Microsoft Learn
description: Fix the UnsatisfiablePDB error in AKS cluster upgrades by resolving Pod Disruption Budget issues that block node drain. Get your cluster upgraded successfully.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/error-codes/unsatisfiablepdb-error
platformId: 79eb1be3-4019-2a91-cda7-67ef01d63905
source_path: support/azure/azure-kubernetes/error-codes/unsatisfiablepdb-error.md
---

# Troubleshoot UnsatisfiablePDB error with AKS cluster upgrades - Azure

## Summary

This article helps you resolve the "UnsatisfiablePDB" error that occurs when you upgrade an Azure Kubernetes Service (AKS) cluster. Learn how to find the blocking Pod Disruption Budget (PDB) and fix it so the cluster upgrade completes successfully.

## Prerequisites

Ensure you have Azure CLI version 2.53.0 or later installed and configured. Run `az --version` to find your installed version. If you need to install or upgrade the Azure CLI, see [How to install the Azure CLI](/en-us/cli/azure/install-azure-cli).

## Symptoms

An AKS cluster upgrade operation fails with the following error message.

> 
> Code: UnsatisfiablePDB Message: 1 error occurred: \* PDB &lt;pdb-namespace&gt;/&lt;pdb-name&gt; has maxunavailble == 0 can't proceed with put operation

## Cause

Before starting an upgrade operation, AKS checks the cluster for any existing [Pod Disruption Budgets (PDBs)](https://kubernetes.io/docs/concepts/workloads/pods/disruptions/#pod-disruption-budgets) that have the `maxUnavailable` parameter set to 0. Such PDBs are likely to block node drain operations. If node drain operations are blocked, the cluster upgrade operation can't complete successfully. This might potentially cause the cluster to be in a failed state.

After receiving the "UnsatisfiablePDB" error, you can confirm the PDB's status by running the following command.

```console
$ kubectl get pdb <pdb-name> -n <pdb-namespace>
```

The output of this command should be similar to the following one:

```output
NAME         MIN AVAILABLE   MAX UNAVAILABLE   ALLOWED DISRUPTIONS   AGE
<pdb-name>   N/A             0                 0                     49s
```

If the value of `MAX UNAVAILABLE` is 0, the node drain fails during the upgrade process.

To resolve this issue, use one of the following solutions.

## Solution 1: Adjust the PDB's "maxUnavailable" parameter

Note

Use this solution if you can edit the PDB resource directly.

Follow these steps:

1. Set the PDB's `maxUnavailable` parameter to `1` or a greater value. For more information, see [Specifying a PodDisruptionBudget](https://kubernetes.io/docs/tasks/run-application/configure-pdb/#specifying-a-poddisruptionbudget).
2. Retry the AKS cluster upgrade operation.

## Solution 2: Back up, delete, and redeploy the PDB

Note

Use this solution if directly editing the PDB resource isn't viable.

Follow these steps:

1. Back up the PDB using the following command:

    ```console
    $ kubectl get pdb <pdb-name> -n <pdb-namespace> -o yaml > pdb_backup.yaml
    ```
2. Delete the PDB using the following command:

    ```console
    $ kubectl delete pdb <pdb-name> -n <pdb-namespace>
    ```
3. Retry the AKS cluster upgrade operation.
4. If the AKS cluster upgrade operation succeeds, redeploy the PDB using the following command:

    ```console
    $ kubectl apply -f pdb_backup.yaml
    ```