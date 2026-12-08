---
title: Plan Networking for Azure Kubernetes Service (AKS) Workloads - Azure Kubernetes Service | Microsoft Learn
description: This article provides an overview of the networking components you need to consider when planning your Azure Kubernetes Service (AKS) workloads.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks/plan-networking
platformId: 66a2746b-0771-5f97-79f0-11943a584bbb
source_path: articles/aks/plan-networking.md
---

# Plan Networking for Azure Kubernetes Service (AKS) Workloads - Azure Kubernetes Service

This article provides an overview of the networking components you need to consider when planning your Azure Kubernetes Service (AKS) workloads.

## Networking components

When planning your AKS networking, you need to consider four main components: the **control plane**, **nodes**, **pods**, and **applications**.

Each component has its own networking requirements, considerations, and options. You can use the following articles to learn more about and plan for each component:

- [Plan control plane networking for Azure Kubernetes Service (AKS)](plan-control-plane-networking)
- [Plan node networking for Azure Kubernetes Service (AKS)](plan-node-networking)
- [Plan pod networking for Azure Kubernetes Service (AKS)](plan-pod-networking)
- [Plan application networking for Azure Kubernetes Service (AKS)](plan-application-networking)

Each article poses a question to help guide your planning, and then provides options, recommendations, and best practices.

Note

You can share subnets for API server, system node pool, and agent node pool resources between multiple clusters. Ensure you allocate sufficient IP addresses to avoid issues.