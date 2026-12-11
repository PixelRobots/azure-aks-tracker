---
title: AI and ML Workloads in Azure Kubernetes Service (AKS) - Azure Kubernetes Service | Microsoft Learn
description: Learn about running AI and ML workloads in Azure Kubernetes Service (AKS), including guidance for AKS Automatic and AKS Standard.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks/ai-ml-overview
platformId: 7407f45a-3fb6-8b25-4188-86ee56b94afc
source_path: articles/aks/ai-ml-overview.md
---

# AI and ML Workloads in Azure Kubernetes Service (AKS) - Azure Kubernetes Service

**Applies to**: ✔️ AKS Automatic ✔️ AKS Standard

This article provides an overview of running artificial intelligence (AI) and machine learning (ML) workloads in Azure Kubernetes Service (AKS).

## AKS cluster modes for AI and ML

AKS supports two cluster modes:

- **AKS Automatic**, which provides more preconfigured platform defaults.
- **AKS Standard**, which provides broader direct operator control.

Many workload-level AI and ML practices apply to both cluster modes. The primary differences are in platform ownership and day-2 operations.

| Area | AKS Automatic | AKS Standard |
| --- | --- | --- |
| Cluster operations | More preconfigured defaults for production readiness | More explicit operator configuration and lifecycle control |
| Node management and scaling | Managed system node pools and node autoprovisioning are preconfigured | Operators explicitly define and manage node pools and scaling strategy |
| Upgrades | Automatic cluster and node OS image upgrades are preconfigured | Operators choose manual or configured upgrade channels |
| Security baseline | Deployment safeguards and baseline Pod Security Standards are preconfigured in enforce mode | Security and policy controls are optional and explicitly configured |
| Monitoring baseline | Managed Prometheus and Container Insights are default when using Azure CLI or Azure portal creation flows | Monitoring components are optional and enabled explicitly |
| Networking baseline | Managed virtual network defaults and managed ingress and egress patterns in supported configurations | Networking model and ingress and egress patterns are selected explicitly |

For detailed feature comparisons, see [AKS Automatic and AKS Standard feature comparison](intro-aks-automatic#aks-automatic-and-standard-feature-comparison).

## Develop and deploy AI and ML applications with AKS

AKS is an effective platform for deploying and managing containerized AI and ML applications that require scalability, portability, and high availability.

Using AKS for AI and ML enables you to:

- Use high-performance infrastructure for training and inference workloads.
- Integrate with open-source frameworks and existing DevOps processes.
- Improve operational reliability with managed Kubernetes capabilities.
- Strengthen security posture with policy and platform controls.
- Optimize cost by aligning compute resources to workload demand.

For platform strategy:

- Choose AKS Automatic when you want faster setup, more preconfigured production defaults, and reduced operational overhead.
- Choose AKS Standard when you need deeper customization of networking, identity, node pool topology, and upgrade behavior.

## Design and deploy AI and ML workloads on Azure

- [Deploy an application that uses OpenAI on Azure Kubernetes Service (AKS)](open-ai-quickstart)
- [Deploy an AI model on Azure Kubernetes Service (AKS) with the AI toolchain operator add-on](ai-toolchain-operator)
- [Run Microsoft Foundry hosted agents on your own AKS cluster](/en-us/azure/foundry/agents/quickstarts/quickstart-hosted-agent-own-aks?tabs=portal)
- [Run Ray AI workloads with Kueue on Azure Kubernetes Service (AKS)](ray-overview)
- [Deploy a model with AI Manager (preview)](ai-manager/quickstart)
- [Learn AI Manager concepts (preview)](ai-manager/concepts)
- [Build and deploy data and machine learning pipelines with Flyte on Azure Kubernetes Service (AKS)](use-flyte)