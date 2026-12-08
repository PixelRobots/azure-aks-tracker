---
title: Uninstall the Open Service Mesh (OSM) add-on from your Azure Kubernetes Service (AKS) cluster - Azure Kubernetes Service | Microsoft Learn
description: How to uninstall the Open Service Mesh on Azure Kubernetes Service (AKS) using Azure CLI.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks/open-service-mesh-uninstall-add-on
platformId: 8ba4c347-0b36-832c-1429-df6644657730
source_path: articles/aks/open-service-mesh-uninstall-add-on.md
---

# Uninstall the Open Service Mesh (OSM) add-on from your Azure Kubernetes Service (AKS) cluster - Azure Kubernetes Service

This article shows you how to uninstall the OMS add-on and related resources from your AKS cluster.

Important

Starting on **September 30, 2027**, Azure Kubernetes Service (AKS) no longer supports the Open Service Mesh (OSM) add-on. The upstream [Open Service Mesh project](https://www.cncf.io/projects/open-service-mesh/) has been retired.

If your cluster uses the OSM add-on, migrate to the Istio add-on before the end-of-support date. This retirement notice applies only to the managed OSM add-on and doesn't address open-source or self-managed service mesh installations. For migration steps, see [Migration guidance from the OSM add-on to the Istio add-on](open-service-mesh-istio-migration-guidance). To stay informed about AKS announcements and updates, follow the [AKS release notes](https://github.com/Azure/AKS/releases).

## Disable the OSM add-on from your cluster

- Disable the OSM add-on from your cluster using the [`az aks disable-addon`](/en-us/cli/azure/aks#az-aks-disable-addons) command and the `--addons` parameter.

    ```azurecli
    az aks disable-addons \
      --resource-group myResourceGroup \
      --name myAKSCluster \
      --addons open-service-mesh
    ```

## Remove OSM resources

- Uninstall the remaining resources on the cluster using the `osm uninstall cluster-wide-resources` command.

    ```console
    osm uninstall cluster-wide-resources
    ```

    Note

    For version 1.1, the command is `osm uninstall mesh --delete-cluster-wide-resources`

    Important

    You must remove these additional resources after you disable the OSM add-on. Leaving these resources on your cluster may cause issues if you enable the OSM add-on again in the future.