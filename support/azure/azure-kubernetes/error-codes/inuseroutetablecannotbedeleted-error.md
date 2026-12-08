---
title: Troubleshoot InUseRouteTableCannotBeDeleted error code in AKS - Azure | Microsoft Learn
description: Learn how to resolve the InUseRouteTableCannotBeDeleted error when you delete an Azure Kubernetes Service (AKS) cluster. Follow these steps to fix it.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/error-codes/inuseroutetablecannotbedeleted-error
platformId: e395b4b5-ac84-d84e-edc5-38ae966371ae
source_path: support/azure/azure-kubernetes/error-codes/inuseroutetablecannotbedeleted-error.md
---

# Troubleshoot InUseRouteTableCannotBeDeleted error code in AKS - Azure

## Summary

This article helps you troubleshoot the `InUseRouteTableCannotBeDeleted` error that occurs when you delete an Azure Kubernetes Service (AKS) cluster. Remove the route table association from the subnet to complete the deletion.

## Symptoms

When you try to delete an AKS cluster, you receive the following error message.

> 
> Error Code: "InUseRouteTableCannotBeDeleted"
> 
> {
> 
> "Route table aks-agentpool-routetable is in use and cannot be deleted. ...../providers/Microsoft.Network/routeTables/aks-agentpool-test-routetable"
> 
> }

## Cause

You tried to delete the AKS cluster while its associated route table was still in use.

## Solution

Remove the associated route table from the subnet. For more information (including instructions), see [Dissociate a route table from a subnet](/en-us/azure/virtual-network/manage-route-table#dissociate-a-route-table-from-a-subnet). Then, try again to delete the AKS cluster.