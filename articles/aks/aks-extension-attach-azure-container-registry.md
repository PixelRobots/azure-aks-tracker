---
title: Attach to Azure Container Registry (ACR) using the Azure Kubernetes Service (AKS) extension for Visual Studio Code - Azure Kubernetes Service | Microsoft Learn
description: Learn how to attach to Azure Container Registry (ACR) using the Azure Kubernetes Service (AKS) extension for Visual Studio Code.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks/aks-extension-attach-azure-container-registry
platformId: 2e95babf-f51c-977b-810d-0d8d92770324
source_path: articles/aks/aks-extension-attach-azure-container-registry.md
---

# Attach to Azure Container Registry (ACR) using the Azure Kubernetes Service (AKS) extension for Visual Studio Code - Azure Kubernetes Service

In this article, you learn how to attach to Azure Container Registry (ACR) using the Azure Kubernetes Service (AKS) extension for Visual Studio Code.

## Prerequisites

Before you begin, make sure you have the following resources:

- An Azure container registry. If you don't have one, create one using the steps in [Quickstart: Create a private container registry](/en-us/azure/container-registry/container-registry-get-started-azure-cli).
- An AKS cluster. If you don't have one, create one using the steps in [Quickstart: Deploy an AKS cluster](learn/quick-kubernetes-deploy-cli).
- The Azure Kubernetes Service (AKS) extension for Visual Studio Code downloaded. For more information, see [Install the Azure Kubernetes Service (AKS) extension for Visual Studio Code](aks-extension-vs-code#installation).

## Attach your Azure container registry to your AKS cluster

You can access the screen for attaching your container registry to your AKS cluster using the command palette or the Kubernetes view.

# [Command palette](#tab/command-palette)
1. On your keyboard, press `Ctrl+Shift+P` to open the command palette.
2. Enter the following information:

    - **Subscription**: Select the Azure subscription that holds your resources.
    - **ACR Resource Group**: Select the resource group for your container registry.
    - **Container Registry**: Select the container registry you want to attach to your cluster.
    - **Cluster Resource Group**: Select the resource group for your cluster.
    - **Cluster**: Select the cluster you want to attach to your container registry.
3. Select **Attach**.

    You should see a green checkmark, which means your container registry is attached to your AKS cluster.

# [Kubernetes view](#tab/kubernetes-view)
1. In the Kubernetes tab, under Clouds &gt; Azure &gt; your subscription &gt; Automated Deployments, right click on your cluster and select **Attach ACR to Cluster**.
2. Enter the following information:

    - **Subscription**: Select the Azure subscription that holds your resources.
    - **ACR Resource Group**: Select the resource group for your container registry.
    - **Container Registry**: Select the container registry you want to attach to your cluster.
    - **Cluster Resource Group**: Select the resource group for your cluster.
    - **Cluster**: Select the cluster you want to attach to your container registry.
3. Select **Attach**.

    You should see a green checkmark, which means your container registry is attached to your AKS cluster.

---

For more information, see [AKS extension for Visual Studio Code features](https://code.visualstudio.com/docs/azure/aksextensions#_features).

## Product support and feedback

If you have a question or want to offer product feedback, please open an issue on the [AKS extension GitHub repository](https://github.com/Azure/vscode-aks-tools/issues/new/choose).