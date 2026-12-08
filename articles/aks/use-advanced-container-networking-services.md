---
title: Enable Advanced Container Networking Services on Azure Kubernetes Service (AKS) Clusters - Azure Kubernetes Service | Microsoft Learn
description: Learn how to set up Advanced Container Networking Services on your Azure Kubernetes Service (AKS) clusters to enhance network observability and security for your containerized applications.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks/use-advanced-container-networking-services
platformId: 5f25781f-ab70-4fc2-c9aa-beb7bf88cbee
source_path: articles/aks/use-advanced-container-networking-services.md
---

# Enable Advanced Container Networking Services on Azure Kubernetes Service (AKS) Clusters - Azure Kubernetes Service

This article describes how to enable and disable Advanced Container Networking Services, including [Container Network Observability](advanced-container-networking-services-overview#container-network-observability) and [Container Network Security](advanced-container-networking-services-overview#container-network-security), on your AKS clusters.

## Prerequisites

- An Azure account with an active subscription. If you don't have one, create a [free account](https://azure.microsoft.com/pricing/purchase-options/azure-account?cid=msft_learn) before you begin.
- Azure CLI version 2.79.0 or higher. Find your version using the `az --version` command. To install or upgrade, see [Install Azure CLI](/en-us/cli/azure/install-azure-cli).
- Clusters that have the Cilium data plane support *Container Network Observability* and *Container Network Security* in Kubernetes version 1.29 and later.

## Set environment variables

The examples in this article use the following environment variables:

| Variable | Description | Example value |
| --- | --- | --- |
| `RESOURCE_GROUP` | Name of the Azure resource group | `myResourceGroup` |
| `LOCATION` | Azure region for resources | `eastus` |
| `CLUSTER_NAME` | Name of the AKS cluster | `myAKSCluster` |

**All commands in this article assume these environment variables are set**. Make sure to replace the example values with your own values.

## Create a resource group

- Create a resource group using the [`az group create`](/en-us/cli/azure/group#az-group-create) command.

    ```azurecli
    az group create --name $RESOURCE_GROUP --location $LOCATION
    ```

## Create a new AKS cluster with Advanced Container Networking Services

Note

Fully qualified domain name (FQDN) filtering policies are enabled with `--enable-acns` by default. If you want to enable Layer 7 and FQDN policies, set `--acns-advanced-networkpolicies` to `L7`.

::: zone pivot="cilium"

- Create an AKS cluster with Advanced Container Networking Services and Cilium using the [`az aks create`](/en-us/cli/azure/aks#az-aks-create) command with the `--enable-acns` and `--network-dataplane cilium` flags.

    ```azurecli
    az aks create \
        --name $CLUSTER_NAME \
        --resource-group $RESOURCE_GROUP \
        --network-plugin azure \
        --network-plugin-mode overlay \
        --network-dataplane cilium \
        --enable-acns
    ```

::: zone-end

::: zone pivot="non-cilium"

Important

The [Container Network Security](advanced-container-networking-services-overview#container-network-security) feature isn't available for non-Cilium clusters.

- Create an AKS cluster with Advanced Container Networking Services using the [`az aks create`](/en-us/cli/azure/aks#az-aks-create) command with the `--enable-acns` flag.

    ```azurecli
    az aks create \
        --name $CLUSTER_NAME \
        --resource-group $RESOURCE_GROUP \
        --network-plugin azure \
        --network-plugin-mode overlay \
        --enable-acns
    ```

::: zone-end

## Enable Advanced Container Networking Services on an existing cluster

::: zone pivot="cilium"

- Enable Advanced Container Networking Services on an existing AKS cluster with Cilium using the [`az aks update`](/en-us/cli/azure/aks#az-aks-update) command with the `--enable-acns` flag.

    ```azurecli
    az aks update \
        --resource-group $RESOURCE_GROUP \
        --name $CLUSTER_NAME \
        --enable-acns
    ```

::: zone-end

::: zone pivot="non-cilium"

- Enable Advanced Container Networking Services on an existing AKS cluster using the [`az aks update`](/en-us/cli/azure/aks#az-aks-update) command with the `--enable-acns` flag.

    ```azurecli
    az aks update \
        --resource-group $RESOURCE_GROUP \
        --name $CLUSTER_NAME \
        --enable-acns
    ```

::: zone-end

## Disable Advanced Container Networking Services on an AKS cluster

- Disable Advanced Container Networking Services on an existing AKS cluster using the [`az aks update`](/en-us/cli/azure/aks#az-aks-update) command with the `--disable-acns` flag.

    ```azurecli
    az aks update \
        --resource-group $RESOURCE_GROUP \
        --name $CLUSTER_NAME \
        --disable-acns
    ```

## Disable Container Network Observability on an AKS cluster

::: zone pivot="cilium"

- Disable the Container Network Observability feature without affecting other Advanced Container Networking Services features using the [`az aks update`](/en-us/cli/azure/aks#az-aks-update) command with the `--disable-acns-observability` flag.

    ```azurecli
    az aks update \
        --resource-group $RESOURCE_GROUP \
        --name $CLUSTER_NAME \
        --enable-acns \
        --disable-acns-observability 
    ```

::: zone-end

::: zone pivot="non-cilium"

Container Network Observability is the only feature available for non-Cilium clusters, so you can disable it only by disabling the entire Advanced Container Networking Services suite.

- Disable the Container Network Observability feature on an existing AKS cluster using the [`az aks update`](/en-us/cli/azure/aks#az-aks-update) command with the `--disable-acns` flag.

    ```azurecli
    az aks update \
        --resource-group $RESOURCE_GROUP \
        --name $CLUSTER_NAME \
        --disable-acns 
    ```

::: zone-end

::: zone pivot="cilium"

## Disable Container Network Security on an AKS cluster

- Disable the Container Network Security feature without affecting other Advanced Container Networking Services features using the [`az aks update`](/en-us/cli/azure/aks#az-aks-update) command with the `--disable-acns-security` flag.

    ```azurecli
    az aks update \
        --resource-group $RESOURCE_GROUP \
        --name $CLUSTER_NAME \
        --enable-acns \
        --disable-acns-security
    ```

::: zone-end