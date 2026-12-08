---
title: AKS cluster error code SubnetWithExternalResourcesCannotBeUsedByOtherResources - Azure | Microsoft Learn
description: Learn how to fix the SubnetWithExternalResourcesCannotBeUsedByOtherResources error in AKS when creating, upgrading, or scaling a cluster.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/error-codes/subnetwithexternalresourcescannotbeusedbyotherresources-error
platformId: f87a58a0-2483-eed6-19d6-3104fb85e43f
source_path: support/azure/azure-kubernetes/error-codes/subnetwithexternalresourcescannotbeusedbyotherresources-error.md
---

# AKS cluster error code SubnetWithExternalResourcesCannotBeUsedByOtherResources - Azure

## Summary

This article provides solutions to the "SubnetWithExternalResourcesCannotBeUsedByOtherResources" error code that occurs when you create, update, or scale a Microsoft Azure Kubernetes Service (AKS) cluster.

## Symptoms

When attempting to create an AKS cluster or perform an "update" or "scale" operation on an existing AKS cluster, you may encounter the following error message:

> 
> Code: SubnetWithExternalResourcesCannotBeUsedByOtherResources Error Message: Subnet &lt;URI of subnet1&gt; referenced by &lt;URI of the AKS resource referencing the subnet1&gt; cannot be used because it contains external resources. The external resources in this subnet are &lt;URI of the external reference used by subnet1&gt;. You need to delete these external resources before deploying into this subnet.

## Cause

This error is related to the configuration of subnets. It means that you're trying to use a subnet that already has external resources associated with it for another resource. However, a subnet that has external resources associated with it isn't allowed to be used by other resources. For more information, see [Effect of subnet delegation on your subnet](/en-us/azure/virtual-network/subnet-delegation-overview#effect-of-subnet-delegation-on-your-subnet).

## Solution

If you need to use the subnet for another resource, use one of the following methods:

- Create a new subnet and associate it with the new resource.
- Delete the external references, including service association links, subnet delegations, and so on.