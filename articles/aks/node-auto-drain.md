---
title: Automatically drain Azure Kubernetes Service (AKS) nodes - Azure Kubernetes Service | Microsoft Learn
description: Learn about node auto-drain functionality and how AKS protects your workloads from scheduled VM maintenance events.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks/node-auto-drain
platformId: 2444e75a-2556-2109-525a-6d6e7489e28a
source_path: articles/aks/node-auto-drain.md
---

# Automatically drain Azure Kubernetes Service (AKS) nodes - Azure Kubernetes Service

Node auto-drain helps you protect your node workloads from disruptions when [scheduled events](/en-us/azure/virtual-machines/linux/scheduled-events) occur on the underlying virtual machines (VMs) in any of your node pools. When certain node events happen, node auto-drain attempts a cordon and drain of the affected node so the workloads can be rescheduled safely. An example of when node auto-drain might occur is when scheduled events on a [spot node pool](spot-node-pool) cause a preempt node event. The spot node with the taint `"kubernetes.azure.com/scalesetpriority: spot"` may receive a taint with `"remediator.kubernetes.azure.com/unschedulable"` when a scheduled event occurs on that node.

Note

Node auto-drain is a best effort service and can't be guaranteed to operate perfectly in all scenarios.

## Scheduled event actions

The following table shows the node events for AKS node auto-drain and describes their associated actions:

| Event | Description | Action |
| --- | --- | --- |
| Freeze | The underlying virtual machine (VM) is scheduled to pause for a few seconds. CPU and network connectivity might be suspended, but there's no impact on memory or open files. | Opt in to [pod eviction on freeze events (preview)](node-auto-drain-evict-on-freeze). |
| Reboot | The VM is scheduled for reboot. The VM's non-persistent memory is lost. | No action. |
| Redeploy | The VM is scheduled to move to another node. The VM's ephemeral disks are lost. | Cordon and drain. |
| Preempt | The spot VM is being deleted. The VM's ephemeral disks are lost. | Cordon and drain. |
| Terminate | The VM is scheduled for deletion. | No action. |

Note

Redeploy and Preempt use default behavior and don't require extra configuration. Freeze and Terminate require opt-in configuration:

- Freeze: [Configure pod eviction for freeze events](node-auto-drain-evict-on-freeze).
- Terminate: Enable [Virtual Machine Scale Set terminate notifications](/en-us/azure/virtual-machine-scale-sets/virtual-machine-scale-sets-terminate-notification) as a prerequisite for AKS node auto-drain.