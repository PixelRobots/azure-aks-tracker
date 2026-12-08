---
title: Windows Server node pools don't upgrade to Gen2 during cluster node image upgrade in AKS - Azure | Microsoft Learn
description: Learn how to troubleshoot Windows Server node pools that don't upgrade to Gen2 during an AKS node image upgrade, and create a Gen2 node pool to resolve it.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/create-upgrade-delete/nodepools-not-upgraded-to-gen2-during-node-image-upgrade
platformId: 0cb69245-ea55-31ac-f995-3b57c909af6a
source_path: support/azure/azure-kubernetes/create-upgrade-delete/nodepools-not-upgraded-to-gen2-during-node-image-upgrade.md
---

# Windows Server node pools don't upgrade to Gen2 during cluster node image upgrade in AKS - Azure

## Summary

This article helps you troubleshoot Windows Server node pools that don't upgrade automatically from Gen1 to Gen2 virtual machines (VMs) during a node image upgrade in Azure Kubernetes Service (AKS). It explains the causes and shows how to create a Gen2 node pool.

Note

This scenario doesn't apply to Gen2 VMs on Linux node pools.

## Prerequisites

Ensure you have Azure CLI version 2.0.81 or later installed. See [Install Azure CLI](/en-us/cli/azure/install-azure-cli) for installation instructions.

## Symptoms

Existing Windows Server node pools don't get upgraded from Gen1 to Gen2 when you [upgrade the node image](/en-us/azure/aks/node-image-upgrade) by using one of the following methods in Azure CLI:

- An entire cluster upgrade (by using the [`az aks upgrade`](/en-us/cli/azure/aks#az-aks-upgrade) command).
- A specific node pool upgrade (by using the [`az aks nodepool upgrade`](/en-us/cli/azure/aks/nodepool#az-aks-nodepool-upgrade) command).

## Cause

The following causes explain why existing Windows Server node pools aren't upgraded to Gen2 VMs during a node image upgrade.

### Cause 1: Existing node pools aren't automatically upgraded to Gen2 VMs

By design, a node image upgrade doesn't support updating or upgrading existing node pools. The `az aks upgrade` and `az aks nodepool upgrade` commands upgrade only the node image (to a later node image version). These commands don't upgrade the corresponding VM generation.

### Cause 2: Cluster upgrade to Kubernetes version 1.25 or later upgrades only the OS

When you upgrade your cluster to Kubernetes version 1.25 or later, only the operating system (OS) upgrades to Windows Server 2022. Existing node pools aren't affected. The associated Azure Virtual Machine Scale Sets contain VMs that use the same Gen1 VM.

### Cause 3: Cluster upgraded and new node pool created by using Windows Server 2022 without specifying a valid VM size

After you upgrade the cluster to Kubernetes version 1.25 or later, you specify Windows Server 2022 as the OS for the node pool's VMs. However, the VMs don't use a Gen2 node image reference for one of the following reasons:

- You don't specify a VM size, and the default VM size in the region doesn't support Gen2 VMs.
- You specify a Gen1-only VM size.

When you upgrade the default OS from Windows Server 2019 (`Windows2019`) to Windows Server 2022 (`Windows2022`), the existing node pools don't automatically upgrade to a different VM generation.

## Solution

Upgrade the cluster, and then create a new Windows Server node pool that supports [Gen2 VM sizes](/en-us/azure/virtual-machines/generation-2) on that cluster according to the following guidelines.

| Kubernetes cluster upgrade version | Cluster creation guidelines |
| --- | --- |
| 1.25 or a later version | When you run the [`az aks create`](/en-us/cli/azure/aks#az-aks-create) command to create a cluster, set the `--node-vm-size` parameter to a [Gen2 VM size](/en-us/azure/virtual-machines/generation-2). |
| Any version earlier than 1.25 | When you run the [`az aks create`](/en-us/cli/azure/aks#az-aks-create) command to create a cluster, set the `--os-sku` parameter value to `Windows2022`, and set the `--node-vm-size` parameter value to a [Gen2 VM size](/en-us/azure/virtual-machines/generation-2). |

Note

If you specify a Gen2 VM size and set the operating system as Windows Server 2019, you receive an `ErrorCode_Windows2019NotSupportedWithGen2VM` error code that's accompanied by the following error message:

> 
> &lt;virtual-machine-size&gt; is a Gen 2-only VM. Windows2019 does not support Gen 2 VMs. However, you can select a Gen 1 VM size or set os\_sku to 2022.

To avoid this problem, choose one of the following options when you create the cluster:

- Pick a Gen1 VM size to use together with Windows Server 2019.
- Set the operating system SKU to **Windows Server 2022** to use together with your Gen2 VM.
- Before you create a new node pool, verify that the VM size supports Gen2 VMs in your region. To do this, run `az vm list-sizes --location <region> --query "[?contains(name, 'v2')].name" --output table`.
- To verify the current and available node image versions, run the following commands:

    - To check the current version: `az aks nodepool show --resource-group <resource-group> --cluster-name <cluster-name> --name <nodepool-name> --query nodeImageVersion`
    - To check the latest available version: `az aks nodepool get-upgrades --resource-group <resource-group> --cluster-name <cluster-name> --nodepool-name <nodepool-name> --query latestNodeImageVersion`