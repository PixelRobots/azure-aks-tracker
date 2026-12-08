---
title: Troubleshoot InvalidLoadBalancerProfileAllocatedOutboundPorts error code in AKS - Azure | Microsoft Learn
description: Learn how to fix the InvalidLoadBalancerProfileAllocatedOutboundPorts error during AKS cluster create or update by adjusting SNAT ports. Follow the steps now.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/error-codes/invalidloadbalancerprofileallocatedoutboundports-error
platformId: 68d1d9e0-73cd-759f-b17f-22150f498240
source_path: support/azure/azure-kubernetes/error-codes/invalidloadbalancerprofileallocatedoutboundports-error.md
---

# Troubleshoot InvalidLoadBalancerProfileAllocatedOutboundPorts error code in AKS - Azure

## Summary

The "InvalidLoadBalancerProfileAllocatedOutboundPorts" error occurs when an Azure Kubernetes Service (AKS) cluster create or update operation specifies an unfeasible combination of nodes, outbound IPs, and allocated SNAT ports. This article explains how to identify the cause and resolve the error so that your operation succeeds.

## Prerequisites

Ensure you have [Azure CLI](/en-us/cli/azure/install-azure-cli) installed and configured (version 2.53.0 or a later version). To find your installed version, run the `az --version` command.

## Symptoms

An AKS cluster create or update operation fails and returns the following error message.

> 
> Code: InvalidLoadBalancerProfileAllocatedOutboundPorts Message: Load balancer profile allocated ports 8000 is not in an allowable range given the number of nodes and IPs provisioned. Total node count 9 requires 72000 ports but only 64000 ports are available given 1 outbound public IPs. Refer to `https://aka.ms/aks/slb-ports` for more details.

## Cause

In clusters with outbound type `LoadBalancer`, the traffic originating from cluster nodes (including traffic from applications running in pods) egresses via the AKS-managed load balancer, which relies on Source Network Address Translation (SNAT) ports to establish these outbound connections.

By default, each cluster is assigned one outbound frontend IP address that allows for a total of 64,000 SNAT ports, and each worker node in the cluster is allocated a share of these ports. For example, if a cluster has 50 nodes or fewer, each worker node is allocated 1,024 ports. In some scenarios where applications running in a cluster require establishing large numbers of outbound connections, the default number of available SNAT ports may be insufficient, which leads to SNAT port exhaustion.

To solve the SNAT port exhaustion issue, use one or both of the following methods:

- Change the number of outbound frontend IP addresses. Each IP address provides an additional 64,000 SNAT ports.
- Change the number of SNAT ports assigned to each worker node.

The "InvalidLoadBalancerProfileAllocatedOutboundPorts" error occurs when the specified node count, the number of outbound frontend IP addresses, and the number of allocated ports per node don't constitute a feasible configuration.

## Solution

To resolve the "InvalidLoadBalancerProfileAllocatedOutboundPorts" error, follow these steps:

1. Use the following formula to check if the desired configuration is feasible.

    ```code
    64,000 ports per IP / <outbound ports per node> * <number of outbound IPs> = <maximum number of nodes in the cluster>
    ```

    Note

    When performing this check, make sure you consider node surges that happen during cluster upgrades and other operations. AKS defaults to one buffer node for upgrade operations, but this number can be modified using the [maxSurge](/en-us/azure/aks/upgrade-aks-cluster#customize-node-surge-upgrade) parameter.
2. Change the cluster's node count, the number of outbound frontend IP addresses, or the number of SNAT ports per node. For more information about how to configure the allocated outbound ports and examples and calculations of the number of ports you might need, see [Configure the allocated outbound ports](/en-us/azure/aks/load-balancer-standard#configure-the-allocated-outbound-ports).

## References

- [Use Source Network Address Translation (SNAT) for outbound connections](/en-us/azure/load-balancer/load-balancer-outbound-connections)