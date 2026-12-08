---
title: Supported Azure Services in Azure Linux | Microsoft Learn
description: Learn about the Azure services that are supported on the Azure Linux platform, including agents, extensions, and add-ons for AKS.
canonicalUrl: https://learn.microsoft.com/en-us/azure/azure-linux/supported-azure-services
platformId: 1890c4fe-f307-d3d3-4ac1-21bfc063afeb
source_path: articles/azure-linux/supported-azure-services.md
---

# Supported Azure Services in Azure Linux

Azure Linux supports a range of Azure agents, extensions, and add-ons. These services are available as RPMs on https://packages.microsoft.com, container images on Azure Container Registry (ACR), virtual machine (VM) extensions, and add-ons for Azure Kubernetes Service (AKS). This article provides an overview of the supported services and their compatibility with the Azure Linux platform.

## Supported agents and extensions

The following table highlights commonly used agents and extensions in Azure Linux. For the complete list of supported agents and their compatibility status, see the respective documentation for each agent or extension.

| Agent / Extension | Description |
| --- | --- |
| **.NET** | Cross-platform runtime for building cloud, web, and microservice applications |
| **Azure Arc** | Management and governance of servers and Kubernetes clusters across on-premises, multicloud, and edge environments |
| **Azure CLI** | Command-line interface for managing Azure resources |
| **Azure Monitor** | End-to-end observability for applications and infrastructure |
| **Azure Resource Manager (ARM) templates** | JSON-based templates for defining and deploying Azure infrastructure as code |
| **cloud-init** | Industry-standard multi-distribution method for cross-platform cloud instance initialization |
| **Key Vault** | Secure retrieval of secrets, keys, and certificates from Azure Key Vault |
| **Microsoft Build of Go** | Microsoft's distribution of Go for building Go-based applications |
| **Microsoft Build of OpenJDK** | Microsoft's distribution of the Java Development Kit for running Java-based workloads |
| **Microsoft Defender for Cloud** | Threat detection, vulnerability management, and security monitoring for cloud workloads |
| **PowerShell** | Cross-platform shell and scripting language for task automation and configuration management |
| **Watson** | Error reporting and crash diagnostics |

## Add-ons and extensions for AKS

All existing and future AKS extensions and add-ons support Azure Linux. For more information, see the following resources:

- [Available add-ons](/en-us/azure/aks/integrations)
- [Currently available extensions](/en-us/azure/aks/cluster-extensions#currently-available-extensions)