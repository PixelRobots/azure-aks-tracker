---
title: Reduce Time to Deployment with Artifact Streaming on Azure Kubernetes Service (AKS) - Azure Kubernetes Service | Microsoft Learn
description: Learn how to enable Artifact Streaming on Azure Kubernetes Service (AKS) to reduce time to deployment and idle compute time.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks/artifact-streaming
platformId: a8f390c6-80c7-f7bd-3652-4304bbe774a1
source_path: articles/aks/artifact-streaming.md
---

# Reduce Time to Deployment with Artifact Streaming on Azure Kubernetes Service (AKS) - Azure Kubernetes Service

Large container images can increase image pull time and delay workload deployment. [Artifact Streaming](artifact-streaming-overview) allows you to stream container images from Azure Container Registry (ACR) to Azure Kubernetes Service (AKS). AKS only pulls the necessary layers for initial pod startup, reducing the time it takes to deploy your workloads.

This article describes how to enable and disable the Artifact Streaming feature on your AKS node pools to stream artifacts from ACR.

## Prerequisites

- An Azure subscription. If you don't have an Azure subscription, you can create a [free account](https://azure.microsoft.com/free).
- Enable Artifact Streaming on ACR.
- Azure CLI version 2.87.0 or later. Run `az --version` to find your version. If you need to install or upgrade, see [Install Azure CLI](/en-us/cli/azure/install-azure-cli).
- This feature requires Kubernetes version 1.25 or later. To check your AKS cluster version, see [Check for available AKS cluster upgrades](upgrade-cluster).
- An existing AKS cluster with ACR integration. If you don't have one, you can create one using [Authenticate with ACR from AKS](cluster-container-registry-integration).
- The [Azure Kubernetes Service Contributor Role](/en-us/azure/role-based-access-control/built-in-roles/containers#azure-kubernetes-service-contributor-role) is required to modify node pool configurations.

## Limitations

- Windows node pools aren't supported.
- Ubuntu based node pools in AKS must use Ubuntu version 20.04 or higher.
- Only Premium SKU ACR registries are supported.
- CMK (Customer-Managed Keys) registries aren't supported.
- Kubernetes `regcred`, such as `imagePullSecrets`, isn't supported. Image pulls from ACR using [non-Entra scope-mapped token credentials](/en-us/azure/container-registry/container-registry-token-based-repository-permissions) or [ACR admin user credentials](/en-us/azure/container-registry/container-registry-authentication?tabs=azure-cli#admin-account) default to non-Artifact Streaming pulls, even if the node pool and image are enabled for streaming.
- Artifact Streaming only supports image pulls by tag. Artifact Streaming works by resolving image pulls by tag to a streaming variant of the image. If image pulls are done by digest, you can't use Artifact Streaming.

## Enable Artifact Streaming on ACR

1. Create an Azure resource group to hold your ACR instance using the [`az group create`](/en-us/cli/azure/group#az-group-create) command.

    ```azurecli
    az group create --name myStreamingTest --location westus
    ```
2. Create a new Premium SKU ACR using the [`az acr create`](/en-us/cli/azure/acr#az-acr-create) command with the `--sku Premium` flag.

    ```azurecli
    az acr create --resource-group myStreamingTest --name mystreamingtest --sku Premium
    ```
3. Configure the default ACR instance for your subscription using the [`az configure`](/en-us/cli/azure#az-configure) command.

    ```azurecli
    az configure --defaults acr="mystreamingtest"
    ```
4. Push or import an image to the registry using the [`az acr import`](/en-us/cli/azure/acr#az-acr-import) command.

    ```azurecli
    az acr import --source docker.io/jupyter/all-spark-notebook --repository jupyter/all-spark-notebook
    ```
5. Create a streaming artifact from the image using the [`az acr artifact-streaming create`](/en-us/cli/azure/acr/artifact-streaming#az-acr-artifact-streaming-create) command.

    ```azurecli
    az acr artifact-streaming create --image jupyter/all-spark-notebook:latest
    ```
6. Verify the generated Artifact Streaming using the [`az acr manifest list-referrers`](/en-us/cli/azure/acr/manifest#az-acr-manifest-list-referrers) command.

    ```azurecli
    az acr manifest list-referrers --name jupyter/all-spark-notebook:latest
    ```

## Enable Artifact Streaming on AKS

You can enable Artifact Streaming on new or existing node pools in your AKS cluster with ACR integration.

Note

If you don't have a Premium tier ACR integrated with your AKS cluster, you can't use Artifact Streaming on AKS.

Note

Clusters with [Node Auto Provisioning (NAP)](node-auto-provisioning) enabled can enable artifact streaming by using the `spec.artifactStreaming.enabled` field of the [AKSNodeClass CRD](node-auto-provisioning-aksnodeclass). Set this field to `true` to enable artifact streaming for any new or existing NAP-managed nodes associated with this AKSNodeClass CRD.

### Enable Artifact Streaming on a new node pool

Create a new AKS node pool with Artifact Streaming enabled using the [`az aks nodepool add`](/en-us/cli/azure/aks/nodepool#az-aks-nodepool-add) command with the `--enable-artifact-streaming` flag.

```azurecli
az aks nodepool add \
    --resource-group myResourceGroup \
    --cluster-name myAKSCluster \
    --name myNodePool \
    --enable-artifact-streaming
```

### Enable Artifact Streaming on an existing node pool

Enable Artifact Streaming on an existing AKS node pool using the [`az aks nodepool update`](/en-us/cli/azure/aks/nodepool#az-aks-nodepool-update) command with the `--enable-artifact-streaming` flag.

```azurecli
az aks nodepool update \
    --resource-group myResourceGroup \
    --cluster-name myAKSCluster \
    --name myNodePool \
    --enable-artifact-streaming
```

## Disable Artifact Streaming on an existing node pool

Disable Artifact Streaming on an existing AKS node pool using the [`az aks nodepool update`](/en-us/cli/azure/aks/nodepool#az-aks-nodepool-update) command with the `--disable-artifact-streaming` flag.

```azurecli
az aks nodepool update \
    --resource-group myResourceGroup \
    --cluster-name myAKSCluster \
    --name myNodePool \
    --disable-artifact-streaming
```

## Check Artifact Streaming enablement status

Check if Artifact Streaming is enabled on an AKS node pool using the [`az aks nodepool show`](/en-us/cli/azure/aks/nodepool#az-aks-nodepool-show) command with the `--query` flag set to `artifactStreamingProfile`.

```azurecli
az aks nodepool show \
    --resource-group myResourceGroup \
    --cluster-name myAKSCluster \
    --name myNodePool \
    --query artifactStreamingProfile
```

In the output, check the `Enabled` field. `true` means Artifact Streaming is enabled, and `false` means Artifact Streaming is disabled.