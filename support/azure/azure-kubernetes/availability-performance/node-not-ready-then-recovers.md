---
title: Troubleshoot Node Not Ready failures followed by recoveries in AKS - Azure | Microsoft Learn
description: Learn how to troubleshoot AKS Node Not Ready events that recover, identify root causes, and apply preventive actions to avoid repeat outages. Start now.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/availability-performance/node-not-ready-then-recovers
platformId: fcbd8f68-d1fd-a839-2e2c-cb497c56609e
source_path: support/azure/azure-kubernetes/availability-performance/node-not-ready-then-recovers.md
---

# Troubleshoot Node Not Ready failures followed by recoveries in AKS - Azure

## Summary

This article helps you troubleshoot **Node Not Ready** failures in Azure Kubernetes Service (AKS) clusters that recover on their own, so you can find root causes and prevent repeat outages. When a node enters a **NotReady** state, it disrupts the application's functionality and causes it to stop responding. Typically, the node recovers automatically after a short period. However, to prevent recurring problems and maintain a stable environment, you need to understand the underlying causes so you can implement effective resolutions.

## Cause

The following scenarios can cause a **NotReady** state:

- The unavailability of the API server. This condition causes the readiness probe to fail. This failure prevents the pod from being attached to the service so that traffic is no longer forwarded to the pod instance.
- Virtual machine (VM) host faults. To determine whether VM host faults occurred, check the following information sources:
    - [AKS diagnostics](/en-us/azure/aks/concepts-diagnostics)
    - [Azure status](https://status.azure.com/)
    - Azure notifications (for any recent outages or maintenance periods)

## Resolution

To resolve this issue, follow these steps:

1. Run `kubectl describe node <node-name>` to review detailed information about the node's status. Look for any error messages or warnings that might indicate the root cause of the problem.
2. Check the API server availability by running the `kubectl get apiservices` command. Make sure that the readiness probe is correctly configured in the deployment YAML file.
3. Verify the node's network configuration to make sure that there are no connectivity problems.
4. Check the node's resource usage, like CPU, memory, and disk, to identify potential constraints. For more information, see [Monitor your Kubernetes cluster performance with Container insights](/en-us/azure/azure-monitor/containers/container-insights-analyze#view-performance-directly-from-a-cluster).

For further steps, see [Basic troubleshooting of Node Not Ready failures](node-not-ready-basic-troubleshooting).

## Prevention

To prevent this issue, take one or more of the following actions:

- Ensure that you pay for your service tier.
- Reduce the number of `watch` and `get` requests to the API server.