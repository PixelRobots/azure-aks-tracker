---
title: CreateOrUpdateVirtualNetworkLinkFailed error code in AKS - Azure | Microsoft Learn
description: Fix the CreateOrUpdateVirtualNetworkLinkFailed error when you update or upgrade an Azure Kubernetes Service (AKS) cluster. Follow these steps to resolve it.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/create-upgrade-delete/createorupdatevirtualnetworklinkfailed-error
platformId: 8b86a4f9-f4f5-fd8c-d523-ecfda6d5fe54
source_path: support/azure/azure-kubernetes/create-upgrade-delete/createorupdatevirtualnetworklinkfailed-error.md
---

# CreateOrUpdateVirtualNetworkLinkFailed error code in AKS - Azure

## Summary

The "CreateOrUpdateVirtualNetworkLinkFailed" error occurs when you update or upgrade an Azure Kubernetes Service (AKS) cluster after linking a private DNS zone with a duplicate name. This article explains the cause and shows how to resolve the error so your cluster operation succeeds.

## Prerequisites

Ensure you have [Azure CLI](/en-us/cli/azure/install-azure-cli) installed and configured.

## Symptoms

An AKS cluster update or upgrade operation fails and returns the following error message.

> 
> **Code: CreateOrUpdateVirtualNetworkLinkFailed** - SubCode: BadRequest
> 
> Message: Reconcile private dns failed
> 
> Details: Create or update virtual network link failed. Subscription: &lt;SubscriptionID&gt;; resource group: &lt;RGName&gt;; private dns zone: &lt;GUID&gt;.privatelink.&lt;region&gt;.azmk8s.io; virtual network link: &lt;VNET\_Link&gt;.
> 
> Message: A virtual network cannot be linked to multiple zones with overlapping namespaces. You tried to link virtual network with '&lt;GUID&gt;.privatelink.&lt;region&gt;.azmk8s.io' and '&lt;GUID&gt;.privatelink.&lt;region&gt;.azmk8s.io' zones.

## Cause

This error happens in this scenario for the following reasons:

- You disassociate the original private Domain Name System (DNS) zone of the AKS cluster.
- You link a private DNS zone that has the same name as the original zone but is located in a different resource group or subscription.

You see the same private DNS zone name "&lt;GUID&gt;.privatelink.&lt;region&gt;.azmk8s.io" in the error message. The first is the new zone in the new resource group or subscription, while the second is the original zone created with the AKS cluster.

## Solution

To resolve this issue, follow these steps:

1. Remove the link between the AKS cluster's virtual network (VNET) and the private DNS zone created in the wrong resource group or subscription.
2. Update the cluster by running the following command.

    ```azurecli
    az aks update  -n <myAKSCluster> -g <myResourceGroup>
    ```

    The command output should show the cluster's `ProvisioningState` as `Running`.