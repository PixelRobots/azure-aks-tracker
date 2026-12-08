---
title: Resolve LoadBalancerInUseByVirtualMachineScaleSet or NetworkSecurityGroupInUseByVirtualMachineScaleSet error code in AKS - Azure | Microsoft Learn
description: Resolve the LoadBalancerInUseByVirtualMachineScaleSet or NetworkSecurityGroupInUseByVirtualMachineScaleSet error so you can delete your AKS cluster. Follow these steps.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/error-codes/networksecuritygroupinusebyvirtualmachinescaleset-error
platformId: 09c19008-716c-2d30-5c74-9491ef2838ae
source_path: support/azure/azure-kubernetes/error-codes/networksecuritygroupinusebyvirtualmachinescaleset-error.md
---

# Resolve LoadBalancerInUseByVirtualMachineScaleSet or NetworkSecurityGroupInUseByVirtualMachineScaleSet error code in AKS - Azure

## Summary

This article discusses how to identify and resolve the `LoadBalancerInUseByVirtualMachineScaleSet` or `NetworkSecurityGroupInUseByVirtualMachineScaleSet` error that occurs when you try to delete an Azure Kubernetes Service (AKS) cluster.

## Symptoms

When you try to delete an AKS cluster, you receive the following error message for `LoadBalancerInUseByVirtualMachineScaleSet`.

> 
> internalErrorCode: "LoadBalancerInUseByVirtualMachineScaleSet"
> 
> StatusCode=409
> 
> {
> 
> "Cannot delete load balancer .../Microsoft.Network/loadBalancers/kubernetes since its child resources aksOutboundBackendPool, kubernetes are in use by virtual machine scale set .../Microsoft.Compute/virtualMachineScaleSets/aks-worker-test-vmss"
> 
> }

Or, you receive the following error message for `NetworkSecurityGroupInUseByVirtualMachineScaleSet`.

> 
> internalErrorCode: "NetworkSecurityGroupInUseByVirtualMachineScaleSet"
> 
> StatusCode=409
> 
> {
> 
> "Cannot delete network security group .../Microsoft.Network/networkSecurityGroups/aks-agentpool since it is in use by virtual machine scale set .../Microsoft.Compute/virtualMachineScaleSets/aks-vmss"
> 
> }

## Cause

You tried to delete an AKS cluster while the virtual machine scale set was still using the associated public IP address or network security group (NSG).

## Solution

To fix this issue, use one of the following methods:

- Remove all public IP addresses that are associated with Azure Load Balancer. For more information, see [View, modify settings for, or delete a public IP address](/en-us/azure/virtual-network/ip-services/virtual-network-public-ip-address#view-modify-settings-for-or-delete-a-public-ip-address).
- Dissociate the NSG that's used by the subnet. For more information, see [Associate or dissociate a network security group](/en-us/azure/virtual-network/virtual-network-network-interface#associate-or-dissociate-a-network-security-group).