---
title: Plan Control Plane Networking for Azure Kubernetes Service (AKS) Workloads - Azure Kubernetes Service | Microsoft Learn
description: This article provides an overview of the networking components you need to consider when planning your Azure Kubernetes Service (AKS) control plane workloads.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks/plan-control-plane-networking
platformId: c7607490-3de5-b517-1e9e-e1e373e0e189
source_path: articles/aks/plan-control-plane-networking.md
---

# Plan Control Plane Networking for Azure Kubernetes Service (AKS) Workloads - Azure Kubernetes Service

In this article, you learn control plane networking options for Azure Kubernetes Service (AKS). We first pose a question to help guide your planning, and then provide options, recommendations, and best practices.

## How do you want to access your API server?

The Azure-managed AKS control plane consists of several components that help manage the cluster, including the API server. You need to configure networking so that nodes and end users can access the API server for things like updates and cluster management.

## Control plane networking options

When setting up control plane networking, you can choose a **public cluster** or a **private cluster**:

| Control plane networking option | Diagram of networking components | Features & functionality |
| --- | --- | --- |
| Public cluster | ![Screenshot of a diagram of the networking components of a public AKS cluster.](media/plan-networking/public-cluster.png) | • API server accessible via a *public IP address*, allowing users and nodes to connect without any extra configuration.  • You can restrict access to certain source IP ranges.  • Uses konnectivity tunnel for node and pod access.  • Supports API Server VNet Integration. |
| Private cluster | ![Screenshot of a diagram of the networking components of a private AKS cluster](media/plan-networking/private-cluster.png) | • API server accessible via internal IP address, with [Azure Private DNS](/en-us/azure/dns/private-dns-overview) used for API server hostname.  • Uses [Azure Private Link](/en-us/azure/private-link/private-link-overview) to securely connect to the API server.  • Uses konnectivity tunnel for node and pod access.  • Supports API Server VNet Integration. |

### API Server VNet Integration

[API Server VNet Integration](api-server-vnet-integration) is supported for public or private clusters. API Server VNet Integration enables network communication between the API server and the cluster nodes without requiring a private link or tunnel. The API server is available behind an internal load balancer VIP in the delegated subnet, which the nodes are configured to utilize.

With API Server VNet Integration:

- API server provisions into a delegated subnet within your virtual network (VNet).
- Can use a konnectivity tunnel for pod access in [Overlay](concepts-network-azure-cni-overlay) or [BYO CNI](use-byo-cni) clusters.
- Can add or remove API server public access at any time without cluster disruption.

Note

API Server VNet Integration isn't currently available in qatarcentral.

## Recommendations

Our **general recommendation** is to use a **public cluster**, as it simplifies the networking setup and allows for easier access to the API server. However, if you have **specific security or compliance requirements**, a **private cluster** might be more appropriate.

To enhance security and simplify network management, enable API Server VNet Integration for both public and private clusters.

Note

You can share subnets for the API server, system node pool, and agent node pool resources between multiple clusters. You must ensure sufficient IP addresses are allocated to avoid issues.