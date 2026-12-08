---
title: Supported Kubernetes versions in Azure Kubernetes Fleet Manager | Microsoft Learn
description: Learn the Kubernetes version support policy and lifecycle of clusters in Azure Kubernetes Fleet Manager.
canonicalUrl: https://learn.microsoft.com/en-us/azure/kubernetes-fleet/concepts-fleet-kubernetes-version-support
platformId: 4a9af317-aaba-cfab-0407-69ba2a02f968
source_path: articles/kubernetes-fleet/concepts-fleet-kubernetes-version-support.md
---

# Supported Kubernetes versions in Azure Kubernetes Fleet Manager

**Applies to:** ✔️ Fleet Manager ✔️ Fleet Manager with hub cluster

This article describes the Kubernetes version support policy for member clusters in Azure Kubernetes Fleet Manager, along with how Kubernetes versions affect access to some Fleet Manager features.

## Azure Kubernetes Service (AKS) member clusters

Azure Kubernetes Fleet Manager follows the [Kubernetes version support policy](../aks/supported-kubernetes-versions) for Azure Kubernetes Service (AKS).

To ensure you can take advantage of the latest Fleet Manager, AKS, and Kubernetes features, we recommend upgrading your clusters to a supported AKS Kubernetes version, including [AKS long term support (LTS)](../aks/supported-kubernetes-versions#long-term-support-lts).

## Azure Arc-enabled Kubernetes member clusters

Azure Arc-enabled Kubernetes clusters are subject to the [version support policy](/en-us/azure/azure-arc/kubernetes/agent-upgrade#version-support-policy) of Azure Arc's Kubernetes agent.

## Fleet Manager feature support

Some Fleet Manager features require a minimum Kubernetes version in order to function. Those features indicate the minimum version on their documentation page.

Member clusters running supported AKS and Arc-enabled Kubernetes versions, but that don't meet the minimum Kubernetes version required for a Fleet Manager feature, don't have access to that feature.