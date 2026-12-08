---
title: Troubleshoot issues in AKS Hybrid and Edge | Microsoft Learn
description: Learn how to troubleshoot various Kubernetes issues in AKS Hybrid and Edge.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks-hybrid-edge/local/hyperconverged/aks-troubleshoot
platformId: 91a4e77e-fbba-12cc-5e0a-60a0c4bea48c
source_path: articles/aks-hybrid-edge/local/hyperconverged/aks-troubleshoot.md
---

# Troubleshoot issues in AKS Hybrid and Edge

This section describes how to find solutions for Kubernetes issues you might encounter when using AKS Hybrid and Edge.

## Open a support request

To open a support request, see the [Get support](help-support) article for information about how to use the Azure portal to get support or open a support request for AKS.

## Guides to diagnose and troubleshoot Kubernetes CRUD failures

| AKS operation | Issue |
| --- | --- |
| General network validation errors | [Troubleshoot network validation errors](network-validation-errors) |
| Create validation | [Control plane configuration validation errors](control-plane-validation-errors) |
| Create validation | [K8sVersionValidation error](cluster-k8s-version) |
| Create validation | [KubeAPIServer unreachable error](kube-api-server-unreachable) |
| Network configuration issues | [Use diagnostic checker](aks-arc-diagnostic-checker) |
| Kubernetes steady state | [Resolve issues due to out-of-band deletion of storage volumes](delete-storage-volume) |
| Kubernetes steady state | [Repeated Entra authentication prompts when running kubectl with Kubernetes RBAC](entra-prompts) |
| Network validation | [Network validation error due to .local domain](network-validation-error-local) |
| Network validation | [Troubleshoot BGP with FRR in AKS environments](connectivity-troubleshoot) |
| Disable Windows node pools | [Disable Windows node pools](disable-windows-nodepool) |
| Azure Arc resource bridge deleted or recovered | [Impact to clusters when Arc resource bridge is deleted or recovered](azure-arc-resource-bridge-deleted-recovered) |