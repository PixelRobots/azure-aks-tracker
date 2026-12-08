---
title: Troubleshoot pods that remain in Pending state in AKS - Azure | Microsoft Learn
description: Pods stuck in the Pending state in AKS? Learn why the cluster autoscaler doesn't scale up and how to resolve resource, affinity, and taint issues.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/create-upgrade-delete/troubleshoot-pods-remain-pending-state-scenario
platformId: e4f4a18f-d9ed-c3c9-debf-0fe62432b47f
source_path: support/azure/azure-kubernetes/create-upgrade-delete/troubleshoot-pods-remain-pending-state-scenario.md
---

# Troubleshoot pods that remain in Pending state in AKS - Azure

## Summary

This article helps you troubleshoot a scenario in which pods remain in the **Pending** state in Azure Kubernetes Service (AKS).

## Symptoms

You run `kubectl describe pod` for a pod, and the pod remains in the **Pending** state. When this issue occurs, the **Event** section displays **pod didn't trigger scale-up (it wouldn't fit if a new node is added)**. Additionally, the cluster-autoscaler doesn't scale up the node count.

## Cause

These symptoms indicate one or more of the following situations:

- Even if the cluster-autoscaler adds a node, the pod can't be put onto the new node. This condition occurs because the pod's resource requests exceed the maximum resources that are available on the node.
- The node is missing a resource that the pod requires (such as a Graphics Processing Unit (GPU)).
- The pod has affinity or topology constraints, and the new nodes don't meet these requirements.

## Resolution

Review the pod resource request configuration (for example CPU, memory, or GPU), and compare it with the node size. To ensure that pod placement can occur, you might have to adjust the node size or type, or adjust the resource request configuration for the pod.

If you rule out a resource constraint, ensure that affinity or taints aren't preventing scheduling.