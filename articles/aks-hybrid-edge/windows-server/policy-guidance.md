---
title: Azure policy guidance for AKS on Windows Server | Microsoft Learn
description: Learn about best practices and guidance in using Azure policy in AKS on Windows Server.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks-hybrid-edge/windows-server/policy-guidance
platformId: 3561dd0d-7a70-3a63-8a51-c6fa2d80eca3
source_path: articles/aks-hybrid-edge/windows-server/policy-guidance.md
---

# Azure policy guidance for AKS on Windows Server

> 
> Applies to: AKS on Windows Server

This article provides guidance on applying Azure policies to management clusters and recommendations for deploying AKS on Windows Server.

## Best practices in using Azure policies

Azure policies are set at the subscription level. By default, the policies apply to both management and target/workload clusters.

### Different subscriptions for different environments

Before launching a policy in production, a best practice is to test it in a preproduction environment. Because policies are set at the subscription level, it's best to keep preproduction and production environments on separate subscriptions.

### Policy testing in audit mode

Before enforcing a policy in preproduction or production environments, verify its functionality in audit mode.

## Considerations for applying Azure policies to Kubernetes management clusters

You shouldn't enable enforcement mode for Azure policy on management clusters, because management clusters don't run customer workloads. Enforcing Azure policies can cause some pods not to start.

### Disable enforcement mode on management clusters

The management cluster and target cluster, being on the same subscription, inherit the same Azure policies by default. To prevent management clusters from running Azure policies in enforcement mode, place the management and target clusters in different resource groups and apply an exclusion policy to the management cluster resource group. For more information about exclusion policy application, see [Azure Policy exemption structure](/en-us/azure/governance/policy/concepts/exemption-structure).

### Monitor management clusters

Azure policies are primarily for declarative compliance validation, not behavior-based threat detection. If there's concern about the security posture of the management cluster, a threat monitoring tool to track suspicious activities should be evaluated.