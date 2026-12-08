---
title: Concepts - Services in Azure Kubernetes Services (AKS) - Azure Kubernetes Service | Microsoft Learn
description: Learn about networking services in Azure Kubernetes Service (AKS), including what Kubernetes Services are and what types of services are available in AKS.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks/concepts-network-services
platformId: a54ff448-f332-145b-cc56-55d747327136
source_path: articles/aks/concepts-network-services.md
---

# Concepts - Services in Azure Kubernetes Services (AKS) - Azure Kubernetes Service

You can use Kubernetes Services to logically group pods and provide network connectivity by allowing direct access to them through a specific IP address or DNS name on a designated port. This allows you to expose your application workloads to other services within the cluster or to external clients without having to manually manage the network configuration for each pod hosting a workload.

You can specify what kind of service you want using Kubernetes *Service `type` values*. For more information, see the [Kubernetes Service documentation](https://kubernetes.io/docs/concepts/services-networking/service/#publishing-services-service-types).

The following Service types are available in AKS: `ClusterIP`, `NodePort`, `LoadBalancer`, and `ExternalName`.

## ClusterIP

`ClusterIP` creates an internal IP address for use within the AKS cluster. The `ClusterIP` Service is good for *internal-only applications* that support other workloads within the cluster. ClusterIP is used by default if you don't explicitly specify a type for a Service.

![Screenshot of a diagram showing ClusterIP traffic flow in an AKS cluster.](media/concepts-network/aks-cluster-ip.png)

## NodePort

`NodePort` creates a port mapping on the underlying node that allows the application to be accessed directly with the node IP address and port.

![Screenshot of a diagram showing NodePort traffic flow in an AKS cluster.](media/concepts-network/aks-node-port.png)

## LoadBalancer

`LoadBalancer` creates an Azure load balancer resource, configures an external IP address, and connects the requested pods to the load balancer backend pool. To allow customer traffic to reach the application, load balancing rules are created on the desired ports.

![Screenshot of a diagram showing Load Balancer traffic flow in an AKS cluster.](media/concepts-network/aks-load-balancer.png)

For HTTP load balancing of inbound traffic, you can also use an [Ingress controller](concepts-network-ingress#ingress-controllers).

You can also use the `LoadBalancer` type to create multiple public load balancers in a single AKS cluster. This is useful for large clusters or port-heavy workloads that can quickly exhaust the limits of a single load balancer. For more information, see [Use multiple public load balancers in Azure Kubernetes Service (preview)](use-multiple-standard-load-balancer).

## ExternalName

`ExternalName` creates a specific DNS entry for easier application access. You can dynamically assign the load balancers and service IP address, or you can specify an existing static IP address. You can assign both internal and external static IP addresses. Existing static IP addresses are often tied to a DNS entry.

You can create both *internal* and *external* load balancers. Internal load balancers are only assigned a private IP address, so they can't be accessed from the Internet.