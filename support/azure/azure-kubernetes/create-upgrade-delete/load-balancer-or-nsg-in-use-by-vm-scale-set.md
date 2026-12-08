---
title: Troubleshoot LoadBalancerInUseByVirtualMachineScaleSet or NetworkSecurityGroupInUseByVirtualMachineScaleSet error code - Azure | Microsoft Learn
description: Troubleshoot the LoadBalancerInUseByVirtualMachineScaleSet or NetworkSecurityGroupInUseByVirtualMachineScaleSet error when deleting an AKS cluster. Follow these steps to resolve it.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/create-upgrade-delete/load-balancer-or-nsg-in-use-by-vm-scale-set
platformId: 72275e1c-665c-ffff-156b-b4c90e9955d9
source_path: support/azure/azure-kubernetes/create-upgrade-delete/load-balancer-or-nsg-in-use-by-vm-scale-set.md
---

# Troubleshoot LoadBalancerInUseByVirtualMachineScaleSet or NetworkSecurityGroupInUseByVirtualMachineScaleSet error code - Azure

## Summary

This article helps you resolve the `LoadBalancerInUseByVirtualMachineScaleSet` or `NetworkSecurityGroupInUseByVirtualMachineScaleSet` error that occurs when you delete an Azure Kubernetes Service (AKS) cluster, so that you can complete the deletion successfully.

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
- Dissociate the NSG that the subnet uses. For more information, see [Associate or dissociate a network security group](/en-us/azure/virtual-network/virtual-network-network-interface#associate-or-dissociate-a-network-security-group).