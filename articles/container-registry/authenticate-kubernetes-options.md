---
title: Kubernetes Authentication Scenarios for ACR - Azure Container Registry | Microsoft Learn
description: Overview of options and scenarios to authenticate to an Azure container registry from a Kubernetes cluster to pull container images
canonicalUrl: https://learn.microsoft.com/en-us/azure/container-registry/authenticate-kubernetes-options
platformId: 8d3fa448-1c9d-d5c8-b2d0-b3f6f68fcfcf
source_path: articles/container-registry/authenticate-kubernetes-options.md
---

# Kubernetes Authentication Scenarios for ACR - Azure Container Registry

You can use an Azure container registry as a source of container images for Kubernetes. This setup can include clusters you manage, managed clusters hosted in [Azure Kubernetes Service (AKS)](/en-us/azure/aks/intro-kubernetes) or other clouds, and "local" Kubernetes configurations such as [minikube](https://minikube.sigs.k8s.io/) and [kind](https://kind.sigs.k8s.io/).

To pull images to your Kubernetes cluster from an Azure container registry, you need to establish an authentication and authorization mechanism. Depending on your cluster environment, choose one of the following methods:

## Scenarios

| Kubernetes cluster | Authentication method | Description | Example |
| --- | --- | --- | --- |
| AKS cluster | AKS managed identity | Lets the AKS kubelet [managed identity](/en-us/azure/aks/use-managed-identity) pull images from an attached Azure container registry. The registry and cluster must be in the same Azure tenant, but can be in different Azure subscriptions. | [Authenticate with Azure Container Registry from Azure Kubernetes Service](/en-us/azure/aks/cluster-container-registry-integration?toc=/azure/container-registry/toc.json&amp;bc=/azure/container-registry/breadcrumb/toc.json) |
| AKS cluster | AKS service principal | Grants the [AKS service principal](/en-us/azure/aks/kubernetes-service-principal) permissions to a target Azure container registry.The registry and cluster can be in different Azure tenants or subscriptions. | [Pull images from an Azure container registry to an AKS cluster in a different tenant](authenticate-aks-cross-tenant) |
| Kubernetes cluster other than AKS | Pod [imagePullSecrets](https://kubernetes.io/docs/tasks/configure-pod-container/pull-image-private-registry/) | Use the general Kubernetes mechanism to manage registry credentials for pod deployments.Configure service principal, repository-scoped token, or other supported [registry credentials](container-registry-authentication). | [Pull images from an Azure container registry to a Kubernetes cluster using a pull secret](container-registry-auth-kubernetes) |