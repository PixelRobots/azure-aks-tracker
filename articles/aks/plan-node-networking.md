---
title: Plan Node Networking for Azure Kubernetes Service (AKS) Workloads - Azure Kubernetes Service | Microsoft Learn
description: This article provides an overview of the networking components you need to consider for Azure Kubernetes Service (AKS) nodes.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks/plan-node-networking
platformId: ac787872-337a-4f79-0ea5-4f745100cd88
source_path: articles/aks/plan-node-networking.md
---

# Plan Node Networking for Azure Kubernetes Service (AKS) Workloads - Azure Kubernetes Service

In this article, you learn node networking options for Azure Kubernetes Service (AKS). We first pose a question to help guide your planning, and then provide options, recommendations, and best practices.

## How do you want your cluster to access the internet?

You need to configure networking for AKS nodes (Azure virtual machines (VMs)) to access each other, the API server, and the internet. When selecting a VNet, you can choose between a managed VNet or a bring-your-own (BYO) VNet. There are also different cluster outbound types available depending on your networking needs.

## Node networking options

When setting up node networking, you can choose between **Load Balancer**, **NAT Gateway**, and **User Defined Routing (UDR)** :

| Node networking option | Diagram of networking components | Features & functionality |
| --- | --- | --- |
| Load Balancer | ![Screenshot of a diagram of the networking components of a Load Balancer.](media/plan-networking/load-balancer.png) | • Default configuration.  • Managed entirely by AKS.  • Follows [Azure Standard Load Balancer](/en-us/azure/load-balancer/load-balancer-overview) rules.  • Provides fixed SNAT ports assigned per node upon node creation. |
| NAT Gateway | ![Screenshot of a diagram of the networking components of a NAT Gateway.](media/plan-networking/nat-gateway.png) | • Can select a managed or user-assigned (BYO) option.  • Provides improved SNAT port handling over Load Balancer.  • Requires extra configuration for zone redundancy. |
| User Defined Routing (UDR) | ![Screenshot of a diagram of the networking components of a User Defined Routing (UDR).](media/plan-networking/user-defined-routing.png) | • Used for explicit network control with BYO VNet.  • Managed by you, providing a more customizable experience.  • Must have a default route to an Azure Firewall, vWAN, or third-party network virtual appliance (NVA).  • Typically doesn't support external Load Balancer services directly. |

## Recommendations

Our **general recommendation** is to use a **Load Balancer**. If you have a **high volume of outbound connections**, consider using a **NAT Gateway** for better SNAT port management. If you have any **custom egress needs (Azure Firewall, NVA, etc.)**, you might want to explore **User Defined Routing (UDR)**.

Note

You can share subnets for system and agent node pools between multiple clusters. You must ensure sufficient IP addresses are allocated to avoid issues.