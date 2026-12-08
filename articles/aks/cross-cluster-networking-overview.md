---
title: Choose Cross-Cluster Networking for AKS - Azure Kubernetes Service | Microsoft Learn
description: Compare Cilium Cluster Mesh and Azure Kubernetes Application Network for cross-cluster connectivity, service discovery, and traffic policies.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks/cross-cluster-networking-overview
platformId: 0db06ec1-a6e6-f0a8-408e-a3ba595a2397
source_path: articles/aks/cross-cluster-networking-overview.md
---

# Choose Cross-Cluster Networking for AKS - Azure Kubernetes Service

Important

AKS preview features are available on a self-service, opt-in basis. Previews are provided "as is" and "as available," and they're excluded from the service-level agreements and limited warranty. AKS previews are partially covered by customer support on a best-effort basis. As such, these features aren't meant for production use. For more information, see the following support articles:

- [AKS support policies](/en-us/azure/aks/support-policies)
- [Azure support FAQ](/en-us/azure/aks/faq)

When services communicate across AKS clusters, plan both the network path between workloads and the service identity and traffic policies you need. Cilium Cluster Mesh and Azure Kubernetes Application Network provide different ways to address these needs.

## Compare the options

Use this comparison to find the documentation that matches your requirements.

| Option | Main focus | Configuration requirements |
| --- | --- | --- |
| [Cilium Cluster Mesh (preview)](cross-cluster-networking-fleet-use-cases) | Direct pod IP routing, shared service discovery, and network policies across clusters, managed through Azure Kubernetes Fleet Manager. | Azure CNI with Cilium, Advanced Container Networking Services (ACNS), and direct cross-cluster pod IP reachability. |
| [Azure Kubernetes Application Network (preview)](application-network-multi-cluster) | Managed workload identity, mutual TLS (mTLS), and optional layer 7 routing and authorization through a sidecar-free service network. | Workload enrollment, participating services, and reachability through direct pod IP paths or east-west gateways. |

## Choose by workload needs

Both options support direct cross-cluster pod connectivity. Choose based on the networking and service-mesh capabilities your workloads need:

- **Cilium-based networking across clusters**: Review [Cilium Cluster Mesh](cross-cluster-networking-fleet-use-cases) for shared service discovery and cross-cluster network policies.
- **A managed, sidecar-free service mesh across clusters**: Review [Application Network](application-network-multi-cluster) for workload identity, mTLS, and optional layer 7 traffic policies, with direct pod connectivity or east-west gateways.

You can't currently use Cilium Cluster Mesh and Application Network together on the same AKS cluster.

## Check connectivity requirements

Application Network doesn't create the underlying connectivity between clusters. For clusters that use Azure CNI Overlay, VNet peering alone doesn't provide direct cross-cluster pod IP reachability. See [Application Network topology requirements](../application-network/multi-cluster-connectivity#choose-a-topology).