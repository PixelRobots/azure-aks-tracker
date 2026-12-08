---
title: Troubleshoot errors when creating or switching to an AKS Automatic cluster - Azure | Microsoft Learn
description: Learn how to troubleshoot AKS Automatic cluster errors that occur when you create or switch clusters. Follow the solutions in this guide to fix them.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/create-upgrade-delete/aks-automatic-troubleshoot
platformId: 1b1982ae-594e-aa1f-70d8-91ca78840ce9
source_path: support/azure/azure-kubernetes/create-upgrade-delete/aks-automatic-troubleshoot.md
---

# Troubleshoot errors when creating or switching to an AKS Automatic cluster - Azure

## Summary

This article helps you troubleshoot errors that occur when you create or switch to an Azure Kubernetes Service (AKS) Automatic cluster. Use the symptoms, causes, and solutions to resolve each error quickly.

## Error 1: Automatic SKU is not supported in this region

### Symptoms

When you try to create an AKS Automatic cluster, you receive the following error message.

> 
> Automatic SKU is not supported in this region.

### Cause

This error indicates that you can't create AKS Automatic clusters in regions where they're not generally available.

### Solution

Create the clusters in [GA regions](/en-us/azure/aks/automatic/aks-automatic-managed-system-node-pools-about#limitations).

## Error 2: Managed cluster `Automatic` SKU should set taint `CriticalAddonsOnlyNoSchedule` for the system node pool

### Symptoms

When you remove the `CriticalAddonsOnlyNoSchedule` taint from the system node pool of an AKS Automatic cluster, you receive the following error message.

> 
> Managed cluster `Automatic` SKU should set taint `CriticalAddonsOnlyNoSchedule` for the system node pool.

### Cause

You can't remove the `CriticalAddonsOnlyNoSchedule` taint from the system node pool of an AKS Automatic cluster.

### Solution

This behavior is by design. The `CriticalAddonsOnlyNoSchedule` taint keeps system add-ons running on the system node pool instead of on the user node pool.

**Third-party information disclaimer**

The third-party products that this article discusses are manufactured by companies that are independent of Microsoft. Microsoft makes no warranty, implied or otherwise, about the performance or reliability of these products.