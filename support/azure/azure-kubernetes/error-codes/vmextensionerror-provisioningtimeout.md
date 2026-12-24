---
title: Troubleshoot VMExtensionProvisioningTimeout error code in AKS - Azure | Microsoft Learn
description: Fix the VMExtensionProvisioningTimeout error in AKS cluster deployments. Learn to identify the cause and resolve the issue quickly.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/error-codes/vmextensionerror-provisioningtimeout
platformId: aca965af-13be-a7da-aac4-36b633a8c697
source_path: support/azure/azure-kubernetes/error-codes/vmextensionerror-provisioningtimeout.md
---

# Troubleshoot VMExtensionProvisioningTimeout error code in AKS - Azure

## Summary

This article discusses how to troubleshoot the `VMExtensionProvisioningTimeout` error code that occurs when you try to create and deploy an Azure Kubernetes Service (AKS) cluster.

## Prerequisites

Ensure that [Azure CLI](/en-us/cli/azure/install-azure-cli) is installed and configured (version 2.28.0 or a later version). If Azure CLI is already installed, run `az --version` to check the version number.

## Symptoms

When you try to create an AKS cluster by using Azure CLI, you receive the `VMExtensionProvisioningTimeout` error with text like the following example.

> 
> Code: "VMExtensionProvisioningTimeout"
> 
> Message: "Provisioning of VM extension `[extension name]` has timed out. Extension provisioning has taken too long to complete. The extension did not report a message. More information on troubleshooting is available at `https://aka.ms/vmextensionlinuxtroubleshoot`".
> 
> You also can [view the error details in the Azure portal](../create-upgrade-delete/troubleshoot-aks-cluster-creation-issues#find-aks-cluster-creation-errors-in-the-azure-portal).

## Cause

Several different issues can cause the `VMExtensionProvisioningError` class of errors. However, the troubleshooting steps are the same for all the issues. Possible causes are as follows:

- The custom script extension that provisions the virtual machines (VMs) can't connect to the endpoint that's used for downloading the Kubernetes binaries.
- The custom script extension that provisions the VMs can't connect to the endpoint that's used for downloading the CNI binaries.
- The custom script extension that provisions the VMs can't establish the required outbound connectivity to obtain packages.
- The cluster can't resolve the necessary Domain Name System (DNS) address to correctly provision the node.
- The custom script extension that provisions the VMs timed out while running a package management update (such as [apt-get](https://manpages.ubuntu.com/manpages/xenial/man8/apt-get.8.html) if the node pool uses Linux).

## Solution

Follow these steps:

1. If you set up egress filtering on the cluster (such as [custom user-defined routes](/en-us/azure/virtual-network/virtual-networks-udr-overview#custom-routes)), see [Limit network traffic with Azure Firewall in Azure Kubernetes Service (AKS)](/en-us/azure/aks/limit-egress-traffic) and [Outbound network and FQDN rules for AKS clusters](/en-us/azure/aks/outbound-rules-control-egress) to view the necessary prerequisites, and ensure that your setup meets the prerequisites.
2. On your DNS servers and firewall, ensure that nothing blocks the resolution of your cluster's fully qualified domain name (FQDN).
3. Because your custom DNS server might be configured incorrectly, review the following articles if FQDN resolution continues to be blocked:
    - [Create a private AKS cluster](/en-us/azure/aks/private-clusters)
    - [Private Azure Kubernetes service with custom DNS server](https://github.com/Azure/terraform/tree/00d15e09c54f25fb6387330c36aa4366122c5aaa/quickstart/301-aks-private-cluster)
    - [What is IP address 168.63.129.16?](/en-us/azure/virtual-network/what-is-ip-address-168-63-129-16)

## References

- [General troubleshooting of AKS cluster creation issues](../create-upgrade-delete/troubleshoot-aks-cluster-creation-issues)