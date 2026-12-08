---
title: Pods are created in the user namespaces - Azure | Microsoft Learn
description: Learn why AKS allows pods in user namespaces with system-critical priority classes, and use this guide to confirm your cluster isn't at risk.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/extensions/pods-created-user-namespaces
platformId: c8b1a640-8717-b6b1-aef2-2e5b56308b39
source_path: support/azure/azure-kubernetes/extensions/pods-created-user-namespaces.md
---

# Pods are created in the user namespaces - Azure

## Summary

This article explains why AKS can create pods in user namespaces when system-critical priority classes are used, and clarifies why this behavior isn't a security risk.

## Symptoms

When you use the Azure Policy Add-on for AKS and try to create pods by adding the `system-cluster-critical` and `system-node-critical` priority class names in the pod manifests, AKS unexpectedly accepts these names and creates the pods in the user namespaces.

## Cause

This is expected behavior. The two system-critical priority classes, `system-cluster-critical` and `system-node-critical`, already exist in the system. Creating pods that have these priority class names in the pod manifests is allowed, even in user namespaces.

## Solution

No action is required. The ability to specify the `system-cluster-critical` and `system-node-critical` priority class names is user namespaces is intentional. This ability isn't a security risk by design.

If you have concerns about security, consider reviewing other aspects of your cluster's configuration to enhance security measures.

## Resources

- [Pod priority and preemption](https://kubernetes.io/docs/concepts/scheduling-eviction/pod-priority-preemption/)