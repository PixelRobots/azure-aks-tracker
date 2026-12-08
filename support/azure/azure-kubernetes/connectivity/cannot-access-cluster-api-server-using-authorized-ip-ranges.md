---
title: Troubleshoot AKS API server authorized IP range access - Azure | Microsoft Learn
description: Can't access the AKS cluster API server with authorized IP ranges? Learn the fix steps and restore kubectl connectivity quickly. Start troubleshooting now.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/connectivity/cannot-access-cluster-api-server-using-authorized-ip-ranges
platformId: 7880cd20-569e-3589-bf24-c184fa9097dd
source_path: support/azure/azure-kubernetes/connectivity/cannot-access-cluster-api-server-using-authorized-ip-ranges.md
---

# Troubleshoot AKS API server authorized IP range access - Azure

## Summary

This article helps you troubleshoot AKS API server access problems when authorized IP address ranges block your connection. Follow the steps to update the allowed ranges and restore `kubectl` access to your cluster.

## Symptoms

If you try to create or manage resources in an AKS cluster, you can't access the cluster API server. When you run `kubectl`, you receive the following error message.

> 
> Unable to connect to the server: dial tcp x.x.x.x:443: i/o timeout

## Cause

You configured your AKS cluster to access the cluster API server by using authorized IP address ranges that your computer can't access.

## Solution

Make sure that when you run the [az aks create](/en-us/cli/azure/aks#az-aks-create) or [az aks update](/en-us/cli/azure/aks#az-aks-update) command in [Azure CLI](/en-us/cli/azure/install-azure-cli), the `--api-server-authorized-ip-ranges` parameter includes the IP addresses or IP address ranges of the automation, development, or tooling systems that you're using.

## References

- [How to find my IP to include in --api-server-authorized-ip-ranges?](/en-us/azure/aks/api-server-authorized-ip-ranges#how-to-find-my-ip-to-include-in---api-server-authorized-ip-ranges)