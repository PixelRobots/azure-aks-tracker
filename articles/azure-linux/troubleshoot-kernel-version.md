---
title: Troubleshoot Outdated Kernel Versions in Azure Linux Container Host Node Images | Microsoft Learn
description: Guidance on troubleshooting issues where Azure Linux Container Host node images in AKS are running outdated kernel versions, including identifying symptoms, understanding causes, and applying solutions.
canonicalUrl: https://learn.microsoft.com/en-us/azure/azure-linux/troubleshoot-kernel-version
platformId: a28d871e-f8af-0beb-5b89-f77e0fdf7420
source_path: articles/azure-linux/troubleshoot-kernel-version.md
---

# Troubleshoot Outdated Kernel Versions in Azure Linux Container Host Node Images

During migration or when adding new node pools to your Azure Linux Container Host, you might encounter issues with outdated kernel versions. [Azure Kubernetes Service (AKS)](/en-us/azure/aks/intro-kubernetes) releases a new Azure Linux node image every week, which is used for new node pools and as the starting image for scaling up. However, older node pools might not be updating their kernel versions as expected.

This article provides guidance on how to troubleshoot issues where Azure Linux Container Host node images in AKS are running outdated kernel versions, including identifying the symptoms, understanding the underlying causes, and applying recommended solutions to ensure that your nodes are running the latest kernel versions.

## Verify the kernel version of your node pools

1. Check the kernel version of your node pools using the following command:

    ```bash
    kubectl get nodes -o wide
    ```
2. Compare the kernel version of your node pools with the latest kernel published on [packages.microsoft.com](https://packages.microsoft.com/azurelinux/).

## Symptom

A common symptom of this issue is that the Azure Linux nodes aren't using the latest kernel version.

## Causes

You might encounter outdated kernel versions on Azure Linux Container Host node images in AKS due to one or both of the following reasons:

- Automatic node-image upgrades weren't enabled when the node pool was created.
- The base image that AKS uses to start clusters runs two weeks behind the latest kernel versions due to their rollout procedure.

## Solution

You can enable automatic upgrades using [GitHub Actions](/en-us/azure/aks/node-upgrade-github-actions) and reboot the nodes.

### Enable automatic AKS node image upgrades

# [Azure CLI](#tab/azure-cli)
Enable automatic node image upgrades on a new AKS cluster using the [`az aks create`](/en-us/cli/azure/aks#az-aks-create) command with the parameter `--auto-upgrade-channel node-image`. Replace the placeholder values with your own values.

```azurecli
az aks create --name <cluster-name> --resource-group <resource-group-name> --os-sku AzureLinux --auto-upgrade-channel node-image
```

# [ARM template](#tab/arm-template)
Enable automatic node image upgrades in an Azure Resource Manager (ARM) template by setting the [`upgradeChannel`](/en-us/azure/templates/microsoft.containerservice/managedclusters?tabs=bicep&amp;pivots=deployment-language-bicep#managedclusterautoupgradeprofile) property in `autoUpgradeProfile` to `node-image`. For example:

```json
    autoUpgradeProfile: {
      upgradeChannel: 'node-image'
    }
```

---

### Reboot the nodes

When updating the kernel version, you need to reboot the node to use the new kernel version. We recommend that you set up the [kured daemonset](/en-us/azure/aks/node-updates-kured). You can use [Kured](https://github.com/kubereboot/kured) to monitor your nodes for the `/var/run/reboot-required` file, drain the workload, and reboot the nodes.

### Workaround: Manual upgrades

If you need a quick workaround, you can manually upgrade the node image on an AKS cluster using the [`az aks nodepool upgrade`](/en-us/cli/azure/aks#az-aks-nodepool-upgrade) command. For example:

```azurecli
az aks nodepool upgrade \
    --resource-group testAzureLinuxResourceGroup \
    --cluster-name testAzureLinuxCluster \
    --name myAzureLinuxNodePool \
    --node-image-only
```