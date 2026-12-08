---
title: Troubleshoot AKS errors after restricting egress traffic - Azure | Microsoft Learn
description: Learn how to troubleshoot AKS errors after restricting egress traffic and restore cluster operations. Follow these steps to resolve connectivity issues.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/connectivity/errors-arfter-restricting-egress-traffic
platformId: d94385af-0c8a-608c-edf4-b45d91c56dc5
source_path: support/azure/azure-kubernetes/connectivity/errors-arfter-restricting-egress-traffic.md
---

# Troubleshoot AKS errors after restricting egress traffic - Azure

## Summary

This article helps you troubleshoot errors that occur after you restrict egress traffic for cluster nodes in Azure Kubernetes Service (AKS). Use it to identify conflicting outbound network and FQDN rules and restore kubectl commands, cluster creation, and node pool scaling.

## Symptoms

Certain commands of the [kubectl](https://kubernetes.io/docs/reference/kubectl/) command-line tool don't work correctly, or you experience errors when you create an AKS cluster or scale a node pool.

## Cause

When you restrict egress traffic from an AKS cluster, your settings must comply with required outbound network and fully qualified domain name (FQDN) rules for AKS clusters. If your settings conflict with any of these rules, the egress traffic restriction causes problems.

## Solution

Verify that your configuration doesn't conflict with any of the [required Outbound network and FQDN rules for AKS clusters](/en-us/azure/aks/outbound-rules-control-egress) for the following items:

- Outbound ports
- Network rules
- FQDNs
- Application rules

Check for conflicts with the rules that might occur in the network security group (NSG), firewall, or appliance that AKS traffic passes through according to the configuration.

Note

The AKS outbound dependencies are almost entirely defined by using FQDNs. These FQDNs don't have static addresses behind them. The lack of static addresses means that you can't use NSGs to restrict outbound traffic from an AKS cluster. Additionally, scenarios that allow only IPs that are obtained from required FQDNs after all deny in NSG aren't enough to restrict outbound traffic. Because the IPs aren't static, issues might occur later.

## References

- [Limit network traffic with Azure Firewall in AKS clusters](/en-us/azure/aks/limit-egress-traffic)

**Third-party information disclaimer**

The third-party products that this article discusses are manufactured by companies that are independent of Microsoft. Microsoft makes no warranty, implied or otherwise, about the performance or reliability of these products.