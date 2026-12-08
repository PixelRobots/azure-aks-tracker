---
title: Troubleshoot connections to endpoints in the same virtual network in AKS - Azure | Microsoft Learn
description: Troubleshoot connections to endpoints in the same virtual network from an AKS cluster. Learn how to identify egress blockers and restore connectivity today.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/connectivity/troubleshoot-connections-endpoints-same-virtual-network
platformId: 9f5887ba-86f0-e28e-0e73-829fd5fd9cd5
source_path: support/azure/azure-kubernetes/connectivity/troubleshoot-connections-endpoints-same-virtual-network.md
---

# Troubleshoot connections to endpoints in the same virtual network in AKS - Azure

## Summary

This article helps you troubleshoot connections to endpoints in the same virtual network from an Azure Kubernetes Service (AKS) cluster so you can identify and fix outbound connectivity issues faster.

## Troubleshooting checklist

The troubleshooting checklist covers connections to the following items:

- Virtual machines (VMs) or endpoints in the same subnet or a different subnet
- VMs or endpoints in a peered virtual network
- Private endpoints

### Step 1: Do basic troubleshooting

Ensure that you can connect to endpoints. For instructions, see [Basic troubleshooting of outbound AKS cluster connections](basic-troubleshooting-outbound-connections).

### Step 2: Check for private endpoints

If the connection goes through a private endpoint, follow the instructions in [Troubleshoot private endpoint connectivity failures](../../private-link/troubleshoot-private-endpoint-connectivity-failure).

### Step 3: Check for virtual network peering

If the connection uses virtual network peering, follow the instructions in [Troubleshoot a connectivity issue between two peered virtual networks](/en-us/azure/virtual-network/virtual-network-troubleshoot-peering-issues#troubleshoot-a-connectivity-issue-between-two-peered-virtual-networks).

### Step 4: Check whether the AKS network security group blocks traffic in the outbound scenario

To use AKS to check the network security groups (NSGs) and their associated rules, follow these steps:

1. In the [Azure portal](https://portal.azure.com), search for and select **Virtual machine scale sets**.
2. In the list of scale set instances, select the instance that you're using.
3. In the menu pane of your scale set instance, select **Networking**.

    The **Networking** page for the scale set instance appears. In the **Outbound port rules** tab, two sets of rules are displayed. These rule sets are based on the two NSGs that act on the scale set instance. The following table describes the rule sets.

    | NSG rule level | NSG rule name | Attached to | Notes |
    | --- | --- | --- | --- |
    | Subnet | *&lt;my-aks-nsg&gt;* | The *&lt;my-aks-subnet&gt;* subnet | This is a common arrangement if the AKS cluster uses a custom virtual network and a custom subnet. |
    | Network adapter | **aks-agentpool-***&lt;agentpool-number&gt;***-nsg** | The **aks-agentpool-***&lt;vm-scale-set-number&gt;***-vmss** network interface | This NSG is applied by the AKS cluster and managed by AKS. |

By default, the NSGs allow egress traffic. However, in some scenarios, the custom NSG that you associate with the AKS subnet has a **Deny** rule with a higher priority. This rule stops traffic to some endpoints.

AKS doesn't modify the egress rules in an NSG. If AKS uses a custom NSG, verify that it allows egress traffic for the endpoints on the correct port and protocol. To ensure that the AKS cluster functions as expected, verify that the egress for custom NSGs allows [Required outbound network rules for AKS clusters](/en-us/azure/aks/outbound-rules-control-egress).

Custom NSGs can directly affect the egress traffic by blocking the outbound rules. They can also affect egress traffic indirectly. For more information, see [A custom network security group blocks traffic](custom-nsg-blocks-traffic).