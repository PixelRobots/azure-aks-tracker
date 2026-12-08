---
title: Troubleshoot known issues in AKS Hybrid and Edge | Microsoft Learn
description: Learn about known issues and workarounds in AKS Hybrid and Edge.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks-hybrid-edge/local/hyperconverged/aks-arc-known-issues
platformId: 85c47f8b-c125-6ae1-07f8-489d76f74cbe
source_path: articles/aks-hybrid-edge/local/hyperconverged/aks-arc-known-issues.md
---

# Troubleshoot known issues in AKS Hybrid and Edge

This article identifies known issues and their workarounds in AKS. These release notes are continuously updated, and as you discover issues that require a workaround, add them here.

If you encounter an issue that isn't listed here, [open a support request](help-support).

Important

AKS on Azure Local is supported only when the underlying Azure Local instance is within its six-month support window. If your Azure Local version falls out of support, update to a supported version before troubleshooting further. For details, see [End of support for Azure Local versions](/en-us/azure/azure-local/release-information-23h2#end-of-support-for-azure-local-versions) and [AKS on Azure Local support policies](aks-on-azure-local-support-policy#azure-local-version-support-window).

## Known issues

The following section describes known issues for AKS Hybrid and Edge:

| AKS CRUD operation | Issue | Fix status |
| --- | --- | --- |
| AKS cluster upgrade | [Cluster with Azure Policy or Gatekeeper unhealthy after upgrade](cluster-unhealthy-after-kubernetes-upgrade) | Active |
| AKS cluster create | [Cluster create fails after Azure Local update from 2510](cluster-create-fails-after-azure-local-upgrade) | Active |
| AKS cluster create | [Can't create AKS cluster with GPU-enabled default node pool](gpu-enabled-cluster-issue) | Active |
| AKS cluster delete | [Deleted AKS cluster still visible on Azure portal](deleted-cluster-visible) | Active |