---
title: Update an Azure Linux Virtual Machine (VM) | Microsoft Learn
description: This article describes how to keep an Azure Linux virtual machine (VM) up to date using image-based or package-based updates.
canonicalUrl: https://learn.microsoft.com/en-us/azure/azure-linux/update-vm-azure-linux
platformId: ca6658bf-6ac8-ed40-429c-5fccc73892f4
source_path: articles/azure-linux/update-vm-azure-linux.md
---

# Update an Azure Linux Virtual Machine (VM)

This article explains how to keep an Azure Linux virtual machine (VM) updated using:

- **Image-based updates**: Redeploy the VM from a newer Azure Linux image. This approach aligns naturally with safe deployment practices (SDP).
- **Package-based updates**: Apply package updates in place on a running VM. This approach requires more coordination to roll out safely.

Select the method that best fits your release process. You can also combine both approaches.

## Image-based updates

Azure Linux ships a new image release each month that includes the previous month's package updates. To stay current, redeploy your fleet from the latest Azure Linux image release.

A typical rollout looks like this:

1. Pull the latest Azure Linux image when it's published.
2. Add the latest versions of any extra packages your workload uses.
3. Test the new image.
4. Roll out the image using a safe deployment practice (SDP).

### Automatic OS image upgrades for Virtual Machine Scale Sets

If your workload runs on a Virtual Machine Scale Set (VMSS), you can opt in to [Automatic operating system (OS) image upgrades](/en-us/azure/virtual-machine-scale-sets/virtual-machine-scale-sets-automatic-upgrade) to roll out new image versions to your scale set without manual intervention.

## Package-based updates

Package-based updates apply package changes to a VM that's already running. You can orchestrate them to follow a safe deployment framework, but doing so requires more coordination than image-based updates.

### Use dnf-automatic

[Install dnf-automatic](/en-us/azure/azure-linux/manage-packages#install-dnf-automatic)

### Use Azure VM guest patching

For a managed alternative, enable [Azure VM guest patching](/en-us/azure/virtual-machines/automatic-vm-guest-patching), which applies package updates following a safe deployment framework managed by Azure.