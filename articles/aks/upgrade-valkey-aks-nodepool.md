---
title: Validate Valkey Resiliency During an Azure Kubernetes Service (AKS) Node Pool Upgrade - Azure Kubernetes Service | Microsoft Learn
description: In this article, you learn how to validate the resiliency of the Valkey cluster on Azure Kubernetes during a node pool upgrade.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks/upgrade-valkey-aks-nodepool
platformId: d537c87f-f320-7513-d842-fa57f8c1737e
source_path: articles/aks/upgrade-valkey-aks-nodepool.md
---

# Validate Valkey Resiliency During an Azure Kubernetes Service (AKS) Node Pool Upgrade - Azure Kubernetes Service

Using the same [Valkey cluster on Azure Kubernetes Service (AKS) that you deployed with Locust](validate-valkey-cluster), you can validate the resiliency of the Valkey cluster during an AKS node pool upgrade. This process helps validate that Valkey maintains resiliency during AKS node pool upgrades. Monitoring with Locust ensures visibility into request handling and shard availability, allowing you to confidently manage upgrades with minimal service disruption.

## Upgrade the AKS cluster

1. List [the available versions for the AKS cluster](/en-us/azure/aks/upgrade-aks-cluster?tabs=azure-cli#check-for-available-aks-cluster-upgrades) and identify the target version you're upgrading to using the [`az aks get-upgrades`](/en-us/cli/azure/aks#az-aks-get-upgrades) command.

    ```azurecli
    az aks get-upgrades --resource-group $MY_RESOURCE_GROUP_NAME --name $MY_CLUSTER_NAME --output table
    ```
2. Upgrade the AKS control plane using the [`az aks upgrade`](/en-us/cli/azure/aks#az-aks-upgrade) command. In this example, the target version is 1.33.0.

    ```azurecli
    az aks upgrade --resource-group $MY_RESOURCE_GROUP_NAME --name $MY_CLUSTER_NAME --control-plane-only --kubernetes-version 1.33.0
    ```

## Verify Locust client status

- Verify the [Locust client started in the previous article](validate-valkey-cluster) is still running. The Locust dashboard will show the impact of the AKS node pool upgrade on the Valkey cluster.

## Upgrade the Valkey node pool

1. Upgrade the Valkey node pool using the [`az aks nodepool upgrade`](/en-us/cli/azure/aks/nodepool#az-aks-nodepool-upgrade) command.

    ```azurecli
    az aks nodepool upgrade \
        --resource-group $MY_RESOURCE_GROUP_NAME \
        --cluster-name $MY_CLUSTER_NAME \
        --kubernetes-version 1.33.0 \
        --name valkey
    ```
2. While the upgrade process is running, you can monitor the Locust dashboard to see the status of the client requests. The dashboard should look similar to the following screenshot:

    ![Screenshot of a web page showing the Locust test dashboard during the AKS upgrade.](media/valkey-stateful-workload/aks-upgrade-impact-valkey-cluster.png)

    The dashboard shows that Locust is running with 100 users making 50 requests per second. During the upgrade process, a primary pod is evicted four times. You can see the shard isn't available for a few seconds, but the Valkey cluster can still respond to requests for the other shards.