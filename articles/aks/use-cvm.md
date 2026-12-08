---
title: Use Confidential Virtual Machines (CVMs) in Azure Kubernetes Service (AKS) - Azure Kubernetes Service | Microsoft Learn
description: Learn how to add a node pool with Confidential Virtual Machines (CVMs) to an existing Azure Kubernetes Service (AKS) cluster to securely handle sensitive container workloads without requiring code changes.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks/use-cvm
platformId: b48bd332-a839-4a49-e349-0afa5a9e7bbb
source_path: articles/aks/use-cvm.md
---

# Use Confidential Virtual Machines (CVMs) in Azure Kubernetes Service (AKS) - Azure Kubernetes Service

[Confidential Virtual Machines (CVMs)](/en-us/azure/confidential-computing/confidential-vm-overview) offer strong security and confidentiality for tenants. CVMs offer VM-based hardware Trusted Execution Environments (TEEs) that leverage AMD SEV-SNP and Intel TDX security features to deny the hypervisor and other host management code access to VM memory and state, providing defense in depth protections against operator access. These features enable node pools with CVMs to target the migration of highly sensitive container workloads to AKS without any code refactoring while benefiting from the features of AKS. For example, you might require CVMs if you have the following:

- Workloads that handle security-critical data and sensitive customer data.
- Services that are required to meet various compliance requirements, especially for government contracts. Without a scalable solution for securing data, this could potentially lead to the loss of accreditation and contracts.

In this article, you learn how to create AKS node pools using Confidential VM sizes.

[![Screenshot of architecture diagram showing Confidential Virtual Machines in AKS.](media/use-cvm/confidential-virtual-machines.png)](media/use-cvm/confidential-virtual-machines.png#lightbox)

## AKS supported confidential VM sizes

Azure offers a choice of [Trusted Execution Environment (TEE)](/en-us/azure/confidential-computing/trusted-execution-environment) options from both AMD and Intel. AKS supports both AMD SEV-SNP and Intel TDX Confidential VM platforms. These TEEs allow you to create Confidential VM environments with excellent price-to-performance ratios, all without requiring any code changes.

For more information, see [CVM VM sizes](/en-us/azure/confidential-computing/virtual-machine-options).

## Security features

CVMs offer the following security enhancements as compared to other virtual machine (VM) sizes:

- Robust hardware-based isolation between virtual machines, hypervisor, and host management code.
- Customizable attestation policies to ensure the host's compliance before deployment.
- Cloud-based Confidential OS disk encryption before first boot. This feature protects critical OS disk partitions and binds disk encryption keys to the VM's vTPM so protected disk content is accessible only to that VM. On AKS, this behavior is enabled by default for Ubuntu 26.04 CVM node pools.
- VM encryption keys that the platform or the customer (optionally) owns and manages.
- Secure key release with cryptographic binding between the platform's successful attestation and the VM's encryption keys.
- Dedicated virtual Trusted Platform Module (TPM) instance for attestation and protection of keys and secrets in the virtual machine.
- Secure boot capability similar to Trusted launch for Azure VMs

## How does it work?

If you're running a workload that requires enhanced confidentiality and integrity, you can benefit from memory encryption and enhanced security without code changes in your application. All pods on your CVM node are part of the same trust boundary. The nodes in a node pool created with CVMs use a customized [node image](node-images) specially configured for CVMs.

### Supported OS versions

You can create CVM node pools on Linux OS types (Ubuntu and Azure Linux). However, not all OS versions support CVM node pools.

This table includes the supported OS versions:

| OS type | OS SKU | CVM support | CVM default |
| --- | --- | --- | --- |
| Linux | `Ubuntu` | Supported | Ubuntu 20.04 is default for Kubernetes version 1.24-1.34. Ubuntu 24.04 is the default for Kubernetes version 1.35-1.38. |
| Linux | `Ubuntu2204` | Not supported | AKS doesn't support CVM for Ubuntu 22.04. |
| Linux | `Ubuntu2404` | Supported | CVM is supported on `Ubuntu2404` in Kubernetes 1.32-1.38. |
| Linux | `Ubuntu2604` | Supported (preview) | CVM is supported on `Ubuntu2604` for supported AKS Kubernetes versions (1.36 and later). Ubuntu 26.04 CVM node pools are required for Intel TDX VM sizes and default-on OS disk encryption behavior. |
| Linux | `AzureLinux` | Supported on Azure Linux 3.0 | Azure Linux 3 is default when enabling CVM for Kubernetes version 1.28-1.38. |
| Linux | `AzureContainerLinux` | Supported | CVM is supported on `AzureContainerLinux` starting Kubernetes version 1.34+. |
| Linux | `flatcar` | Not supported | [Flatcar Container Linux for AKS](flatcar-container-linux-for-aks) doesn't support CVM. |
| Linux | `AzureLinuxOSGuard` | Not supported | [Azure Linux with OS Guard for AKS](use-azure-linux-os-guard) doesn't support CVM. |
| Windows | All Windows OS SKUs | Not supported | N/A |

When you use `Ubuntu` or `AzureLinux` as the `osSKU`, if the default OS version doesn't support CVMs, AKS defaults to the most recent CVM-supported version of the OS.

### Limitations

The following limitations apply when adding a node pool with CVM to AKS:

- CVM is enabled when you select a supported Confidential VM size during node pool creation. CVM follows VM size capabilities and can't be independently toggled on or off.
- Ubuntu and Azure Linux CVM node pools can't use FIPS, ARM64, Trusted Launch, Pod sandboxing, Confidential containers, or node auto-provisioning (NAP).
- Ubuntu 26.04 CVM node pools have OS disk encryption enabled by default, and you can't disable it while staying on Ubuntu 26.04 CVM.
- You can't use CVMs with Windows node pools.
- Trusted Launch can only be used with CVM node pools with Azure Container Linux (ACL).

## Prerequisites

Before you begin, make sure you have the following:

- An existing AKS cluster.
- CVM sizes must be available for your subscription in the region where the cluster is created. You must have sufficient quota to create a node pool with a CVM size.

Note

Ubuntu 26.04 support is in preview and has additional requirements. The minimum AKS Kubernetes version is `1.36`, and the minimum preview Azure CLI version is `21.0.0b14` or later. You also need preview feature registration (`Ubuntu2604Preview`) and preview CLI/extension setup. For the full requirement list and steps, see [Migrate to Ubuntu 26.04 (preview)](upgrade-os-version#migrate-to-ubuntu-2604-preview).

## Add a node pool with a CVM to your AKS cluster

Add a node pool with a CVM to your AKS cluster using the [`az aks nodepool add`](/en-us/cli/azure/aks/nodepool#az-aks-nodepool-add) command and set the `node-vm-size` to a supported [VM size](/en-us/azure/confidential-computing/virtual-machine-options).

```azurecli
az aks nodepool add \
    --resource-group myResourceGroup \
    --cluster-name myAKSCluster \
    --name cvmnodepool \
    --node-count 3 \
    --node-vm-size Standard_DC4as_v5
```

If you want to target a specific OS image, add `--os-sku` to the command and set it to one of the supported OS options.

## Verify the node pool uses CVMs

1. Verify a node pool uses CVMs by running the [`az aks nodepool show`](/en-us/cli/azure/aks/nodepool#az-aks-nodepool-show) command and checking that the `vmSize` is `Standard_DC4as_v5`.

    ```azurecli
    az aks nodepool show \
        --resource-group myResourceGroup \
        --cluster-name myAKSCluster \
        --name cvmnodepool \
        --query 'vmSize'
    ```

    The following example output shows the node pool uses CVMs:

    ```output
    "Standard_DC4as_v5"
    ```
2. Verify a node pool uses a CVM image by running the [`az aks nodepool show`](/en-us/cli/azure/aks/nodepool#az-aks-nodepool-show) command.

    ```azurecli
    az aks nodepool show \
        --resource-group myResourceGroup \
        --cluster-name myAKSCluster \
        --name cvmnodepool \
        --query 'nodeImageVersion'
    ```

    The following example output shows the node pool uses a CVM image. The OS generation and image version depend on the Kubernetes version and OS SKU of the node pool.

    ```output
    "AKSUbuntu-2404gen2CVMcontainerd-202608.06.1"
    ```

## Remove a node pool with CVMs from an AKS cluster

Remove a node pool with CVMs from an AKS cluster using the [`az aks nodepool delete`](/en-us/cli/azure/aks/nodepool#az-aks-nodepool-delete) command.

```azurecli
az aks nodepool delete \
    --resource-group myResourceGroup \
    --cluster-name myAKSCluster \
    --name cvmnodepool
```