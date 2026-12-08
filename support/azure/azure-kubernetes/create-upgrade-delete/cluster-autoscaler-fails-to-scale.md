---
title: Cluster autoscaler fails to scale with failed to fix group sizes error in AKS - Azure | Microsoft Learn
description: Learn how to resolve the cluster autoscaler "failed to fix node group sizes" error in AKS when scaling stops working. Follow these steps to restore scaling.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/create-upgrade-delete/cluster-autoscaler-fails-to-scale
platformId: cb103f16-5081-10fa-2172-361f2638e016
source_path: support/azure/azure-kubernetes/create-upgrade-delete/cluster-autoscaler-fails-to-scale.md
---

# Cluster autoscaler fails to scale with failed to fix group sizes error in AKS - Azure

## Summary

This article explains how to resolve the cluster autoscaler "failed to fix node group sizes" error in Azure Kubernetes Service (AKS). Use the solution to restore scaling up and down when the autoscaler is stuck.

## Symptoms

Your cluster autoscaler isn't scaling up or down, and you see an error similar to the following error in the [cluster autoscaler logs](/en-us/azure/aks/monitor-aks-reference#resource-logs).

```output
E1114 09:58:55.367731 1 static_autoscaler.go:239] Failed to fix node group sizes: failed to decrease aks-default-35246781-vmss: attempt to delete existing nodes
```

## Cause

This error is caused by an upstream cluster autoscaler race condition. In this case, cluster autoscaler gets stuck in a deadlock. For more information, see [cluster-autoscaler gets stuck with "Failed to fix node group sizes" error](https://github.com/kubernetes/autoscaler/issues/6128).

## Solution

To get out of this state, disable and re-enable the [cluster autoscaler](/en-us/azure/aks/cluster-autoscaler).