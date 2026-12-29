---
title: Multi-cluster layer-4 load balancing (preview) | Microsoft Learn
description: This article describes the concept of multi-cluster layer-4 load balancing.
canonicalUrl: https://learn.microsoft.com/en-us/azure/kubernetes-fleet/concepts-l4-load-balancing
platformId: 56cd36dc-e5b2-3650-50b3-a5d18e0523ee
source_path: articles/kubernetes-fleet/concepts-l4-load-balancing.md
---

# Multi-cluster layer-4 load balancing (preview)

**Applies to**: ✔️ Fleet Manager with hub cluster

Azure Kubernetes Fleet Manager can be used to set up layer 4 multi-cluster load balancing across workloads deployed across member clusters.

Important

Azure Kubernetes Fleet Manager preview features are available on a self-service, opt-in basis. Previews are provided "as is" and "as available," and they're excluded from the service-level agreements and limited warranty. Azure Kubernetes Fleet Manager previews are partially covered by customer support on a best-effort basis. As such, these features aren't meant for production use.

[![Diagram showing how multi-cluster layer 4 load balancing works.](media/conceptual-load-balancing.png)](media/conceptual-load-balancing.png#lightbox)

For multi-cluster load balancing, Fleet Manager requires target clusters to be using [Azure CNI networking](/en-us/azure/aks/configure-azure-cni). Azure CNI networking enables pod IPs to be directly addressable on the Azure virtual network so that they can be routed to from the Azure Load Balancer.

The `ServiceExport` itself can be distributed from the Fleet Manager hub cluster to one or more member clusters using the Fleet Manager's [resource placement feature](concepts-resource-placement), or it can be created directly on the member cluster. Once the `ServiceExport` is created, it results in a `ServiceImport` being created on the Fleet Manager hub cluster, and all other member clusters to build the awareness of the service.

The user can then create a `MultiClusterService` custom resource to indicate that they want to set up layer 4 multi-cluster load balancing. This `MultiClusterService` configures the Azure Load Balancer in each member cluster to distribute incoming layer 4 traffic across the service’s endpoints in multiple member clusters.

Important

Fleet Manager treats the member clusters of a fleet as mutually trusted for multi-cluster networking. By design, each member agent is authorized to create and update `EndpointSliceExport` resources on the hub to publish service endpoints. Because those endpoints are distributed to the members that consume a service, a member agent can change where the traffic of another member's multi-cluster service is sent. Only join clusters that you trust to the same fleet, and protect member agent credentials as you would cluster administrator credentials.

Users who create a `MultiClusterService` don't need access to member agent credentials or permission to create or update Fleet networking resources on the hub, such as `InternalServiceImport` or `EndpointSliceExport`.