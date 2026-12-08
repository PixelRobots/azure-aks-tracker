---
title: Troubleshoot common node auto-repair errors - Azure | Microsoft Learn
description: Troubleshoot common node auto-repair errors in AKS. Find causes and fixes for NotReady nodes, and follow the steps to restore node health.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/availability-performance/node-auto-repair-errors
platformId: 7eaeb733-29b7-4b2a-f4df-bdb838ca12b4
source_path: support/azure/azure-kubernetes/availability-performance/node-auto-repair-errors.md
---

# Troubleshoot common node auto-repair errors - Azure

## Summary

When Azure Kubernetes Service (AKS) detects a node with a `NotReady` status for more than five minutes, it uses node auto-repair to try to restore the node. This article helps you troubleshoot common node auto-repair errors and understand why this best-effort service might not restore a node to a healthy state. For more information, see [node auto-repair process](/en-us/azure/aks/node-auto-repair).

During the node auto-repair process, AKS initiates `reboot`, `reimage`, and `redeploy` actions on your unhealthy node. Errors can occur for various reasons. You can discover error codes through [Kubernetes events](/en-us/azure/aks/events). Use Kubernetes events to monitor the status of your node and the auto-repair actions.

This article provides potential causes and solutions to common node auto-repair errors. It also outlines best practices for monitoring the node auto-repair process.

## Prerequisites

Check the following Kubernetes events to identify the type of node auto-repair error.

| Reason | Event message | Description |
| --- | --- | --- |
| NodeRebootError | Node auto-repair reboot action failed due to an operation failure: [error code here] | Emitted when there's an error with the `reboot` action. |
| NodeReimageError | Node auto-repair reimage action failed due to an operation failure: [error code here] | Emitted when there's an error with the `reimage` action. |
| NodeRedeployError | Node auto-repair redeploy action failed due to an operation failure: [error code here] | Emitted when there's an error with the `redeploy` action. |

Note

Because your node is already in an unhealthy state before the auto-repair process, in most cases, node auto-repair errors don't impact your cluster or applications. When you encounter node auto-repair errors, try to repair the node by following the instructions in [Basic troubleshooting of Node Not Ready failures](node-not-ready-basic-troubleshooting). If you can't restore it to a `Succeeded` status and see persistent errors reported by node auto-repair, contact [Azure support](https://ms.portal.azure.com/#blade/Microsoft_Azure_Support/HelpAndSupportBlade/overview?DMC=troubleshoot) for assistance.

## Common error codes

The following table lists common error codes that you might encounter during node auto-repair. It provides their causes and potential solutions.

| Error code | Cause and solution |
| --- | --- |
| VMExtensionProvisioningError | One or more virtual machine (VM) extensions failed to provision on the VM. For more information about possible error types and troubleshooting steps, see [Troubleshoot the ERR_VHD_FILE_NOT_FOUND error code (124)](../create-upgrade-delete/error-code-vhdfilenotfound). To determine the exact VM extension provisioning error on your node, [view error details in the Azure portal](../create-upgrade-delete/troubleshoot-aks-cluster-creation-issues#find-aks-cluster-creation-errors-in-the-azure-portal). |
| InvalidParameter | This error occurs if the node auto-repair process tries to access a node that no longer exists. |
| scaleSetNameAndInstanceIDFromProviderID failed | This issue occurs when the node isn't provisioned correctly. |
| ManagedIdentityCredential authentication failed | This issue occurs when the node isn't initialized correctly. |
| VMRedeploymentFailed | This error occurs when you try to redeploy the node. In this case, your node pool might enter a failed state. For more information about potential causes and troubleshooting steps, see [Troubleshoot AKS upgrade, scaling, and failed-state errors](cluster-node-virtual-machine-failed-state#failed-operation-or-resource). |
| TooManyVMRedeploymentRequests | This error occurs when your cluster exceeds the limit for VM redeployment requests. `Redeploy` is one of the node auto-repair actions. This error means that the `redeploy` action can't repair your node. To troubleshoot the Node Not Ready issue, see [Basic troubleshooting of Node Not Ready failures](node-not-ready-basic-troubleshooting). |
| OutboundConnectivityNotEnabledOnVMSS | This error occurs when your node or overall Virtual Machine Scale Set doesn't have outbound access enabled. To resolve this issue, enable secure outbound access for your scale set by using a method that's best suited for your application. For more information, see ["OutboundConnectivityNotEnabledOnVM. No outbound connectivity configured for virtual machine."](../../virtual-machine-scale-sets/deploy/vmss-outbound-connectivity-not-enabled#solution) |

## Best practices for monitoring node auto-repair

The following best practices help you monitor node auto-repair and respond to errors effectively:

- AKS stores Kubernetes events from the past hour by default. Enable [Container Insights](/en-us/azure/azure-monitor/containers/kubernetes-monitoring-enable#enable-container-insights) so that you can store events for up to 90 days. You can also [query events and configure alerts](/en-us/azure/aks/events#automating-event-notifications) to quickly detect node auto-repair errors.
- Node auto-repair is a best-effort service. It doesn't guarantee that your node can be restored to a `Ready` status. Actively monitor and set alerts for Node Not Ready issues, and troubleshoot and resolve these issues yourself. For more information, see [basic troubleshooting of Node Not Ready issues](node-not-ready-basic-troubleshooting).