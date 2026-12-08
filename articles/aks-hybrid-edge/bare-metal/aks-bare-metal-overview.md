---
title: What is Azure Kubernetes Service on bare metal? (preview) | Microsoft Learn
description: Learn how Azure Kubernetes Service on bare metal runs Kubernetes directly on Azure Linux or Ubuntu hosts without a hypervisor.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks-hybrid-edge/bare-metal/aks-bare-metal-overview
platformId: f6934729-9309-5498-f877-3cab62d36869
source_path: articles/aks-hybrid-edge/bare-metal/aks-bare-metal-overview.md
---

# What is Azure Kubernetes Service on bare metal? (preview)

Important

AKS preview features are available on a self-service, opt-in basis. Previews are provided "as is" and "as available," and they're excluded from the service-level agreements and limited warranty. AKS previews are partially covered by customer support on a best-effort basis. As such, these features aren't meant for production use. For more information, see the following support articles:

- [AKS support policies](/en-us/azure/aks/support-policies)
- [Azure support FAQ](/en-us/azure/aks/faq)

Azure Kubernetes Service (AKS) on bare metal deploys Kubernetes directly on a supported host operating system without a hypervisor. The Kubernetes control plane and worker components run on the host hardware, and Azure Arc connects the cluster and host to Azure for management.

## Key benefits

- **No hypervisor overhead**: Run Kubernetes directly on the host operating system and hardware.
- **Azure-connected management**: Use Azure Arc and the AKS resource provider to manage the Kubernetes lifecycle from Azure.
- **Consistent Kubernetes experience**: Use standard Kubernetes APIs and tools to manage workloads.
- **Flexible infrastructure choices**: Deploy on validated Azure Local hardware with Azure Linux or on customer-provided hardware with Ubuntu.

## Choose a host operating system

AKS on bare metal currently supports two host operating systems:

- **Azure Linux** runs on validated and supported Azure Local small form factor hardware. Use this option for a new-infrastructure deployment managed through the Azure Local platform lifecycle. Create clusters by using the Azure portal, an Azure Resource Manager template, or Bicep.
- **Ubuntu** runs on customer-provided hardware that meets the published requirements. Use this option to add AKS to existing infrastructure without reimaging the host. You install, configure, patch, and maintain Ubuntu, while AKS manages the Kubernetes layer. Create and manage clusters by using the Azure CLI extension.

The supported interfaces for cluster creation, upgrade, and deletion differ by host operating system. Follow the procedure for your host option.

For a detailed comparison, see [Compare Azure Linux and Ubuntu](aks-bare-metal-compare-azure-linux-ubuntu).

## When to use AKS on bare metal

Use AKS on bare metal when you need to:

- Run workloads without hypervisor overhead.
- Deploy Kubernetes at retail stores, factories, field sites, or other edge locations.
- Keep workloads and data on-premises while managing the Kubernetes layer through Azure.
- Deploy AKS to an existing Ubuntu host or deploy new validated Azure Local hardware.

## How it works

AKS on bare metal has three layers:

- **Azure management and Azure Arc** connect the host and Kubernetes cluster to Azure.
- **The AKS-managed Kubernetes layer** provides the control plane and worker components.
- **The host operating system and hardware layer** provides compute, storage, and networking.

AKS manages the Kubernetes layer for both host options. Host ownership differs: Azure Linux follows the Azure Local platform lifecycle, while you maintain the Ubuntu host operating system and hardware.

## Public preview scope

During public preview, capabilities and limitations can differ between Azure Linux and Ubuntu. See [AKS on bare metal preview limitations](aks-bare-metal-preview-limitations) before you deploy.