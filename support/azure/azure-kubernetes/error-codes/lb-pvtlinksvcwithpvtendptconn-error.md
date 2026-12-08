---
title: Can't delete a load balancer with a private link service or a private link service with private endpoint connections in AKS - Azure | Microsoft Learn
description: Resolve AKS cluster delete errors caused by a private link service or private endpoint connection. Follow these steps to delete your cluster.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/error-codes/lb-pvtlinksvcwithpvtendptconn-error
platformId: 92d73467-5496-bf44-e227-e22e2fc15a7d
source_path: support/azure/azure-kubernetes/error-codes/lb-pvtlinksvcwithpvtendptconn-error.md
---

# Can't delete a load balancer with a private link service or a private link service with private endpoint connections in AKS - Azure

## Summary

This article discusses how to identify and resolve the `CannotDeleteLoadBalancerWithPrivateLinkService` or `PrivateLinkServiceWithPrivateEndpointConnectionsCannotBeDeleted` error that occurs when you try to delete an Azure Kubernetes Service (AKS) cluster.

## Symptoms

When you try to delete an AKS cluster, you receive one of the following error messages:

- For the `CannotDeleteLoadBalancerWithPrivateLinkService` error code.

> 
> internalErrorCode: "CannotDeleteLoadBalancerWithPrivateLinkService"
> 
> StatusCode=BadRequest
> 
> {
> 
> "Cannot delete load balancer ...../providers/Microsoft.Network/loadBalancers/kubernetes-internal since it is referenced by private link service ...../providers/Microsoft.Network/privateLinkServices/test. Please delete private link service prior to deleting load balancer."
> 
> }
- For the `PrivateLinkServiceWithPrivateEndpointConnectionsCannotBeDeleted` error code.

> 
> internalErrorCode: "PrivateLinkServiceWithPrivateEndpointConnectionsCannotBeDeleted"
> 
> StatusCode=BadRequest
> 
> {
> 
> message: "Private link service ...../Microsoft.Network/privateLinkServices/test cannot be deleted since it has 1 private endpoint connection. Please delete all private endpoint connections before deleting the private link service."
> 
> }

## Cause

The private link service can't be deleted because the cluster is associated with private endpoint connections.

## Solution

Make sure that the private link service isn't associated with any private endpoint connections. Delete all private endpoint connections before you delete the private link service. For more information, see [Azure: How to delete a private link service that has a private endpoint connected to it?](https://stackoverflow.com/questions/60623484/azure-how-to-delete-a-private-link-service-that-has-a-private-endpoint-connecte).

**Third-party information disclaimer**

The third-party products that this article discusses are manufactured by companies that are independent of Microsoft. Microsoft makes no warranty, implied or otherwise, about the performance or reliability of these products.