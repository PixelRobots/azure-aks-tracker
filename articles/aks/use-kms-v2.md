---
title: Migrate to Key Management Service (KMS) v2 in Azure Kubernetes Service (AKS) (legacy) - Azure Kubernetes Service | Microsoft Learn
description: Learn how to migrate to KMS v2 for clusters with versions older than 1.27.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks/use-kms-v2
platformId: 4f09dc07-2b3a-72dd-f71d-4f25db86f2fe
source_path: articles/aks/use-kms-v2.md
---

# Migrate to Key Management Service (KMS) v2 in Azure Kubernetes Service (AKS) (legacy) - Azure Kubernetes Service

Important

This article applies to clusters using the legacy KMS experience that need to migrate from KMS v1 to KMS v2. For clusters running Kubernetes version 1.33 or later, use the new [KMS data encryption](kms-data-encryption) experience, which offers platform-managed keys, customer-managed keys with automatic key rotation, and a simplified configuration experience. To move an existing cluster, see [Migrate from legacy KMS to KMS data encryption](migrate-key-management-service-platform-managed-key-customer-managed-key).

In this article, you learn how to migrate to KMS v2 for clusters with versions older than 1.27. Beginning in AKS version 1.27, turning on the KMS feature configures KMS v2. With KMS v2, you aren't limited to the 2,000 secrets that earlier versions support. For more information, see [KMS v2 improvements](https://kubernetes.io/blog/2023/05/16/kms-v2-moves-to-beta/).

Important

If your cluster version is older than 1.27 and you already turned on KMS, the upgrade to cluster version 1.27 or later is blocked.

## Turn off KMS

1. Disable KMS on an existing cluster by using the [`az aks update`](/en-us/cli/azure/aks#az-aks-update) command with the `--disable-azure-keyvault-kms` parameter.

    ```azurecli
    az aks update --name $CLUSTER_NAME --resource-group $RESOURCE_GROUP --disable-azure-keyvault-kms
    ```
2. Update all secrets by using the `kubectl get secrets` command to ensure the secrets you created earlier are no longer encrypted. For larger clusters, consider subdividing the secrets by namespace or creating an update script. If the previous command to update KMS fails, still run the following command to avoid unexpected state for KMS plugin.

    ```bash
    kubectl get secrets --all-namespaces -o json | kubectl replace -f -
    ```

    When you run the command, you can safely ignore the following error:

    ```output
    The object has been modified; please apply your changes to the latest version and try again.
    ```

## Upgrade your AKS cluster and turn on KMS

1. Upgrade your AKS cluster to version 1.27 or later by using the [`az aks upgrade`](/en-us/cli/azure/aks#az-aks-upgrade) command with the `--kubernetes-version` parameter set to your desired version. The following example upgrades to version `1.27.1`:

    ```azurecli
    az aks upgrade --resource-group $RESOURCE_GROUP --name $CLUSTER_NAME --kubernetes-version 1.27.1
    ```
2. After the upgrade finishes, turn on KMS for a public or private key vault by using one of the following resources:

    - [Enable a public key vault and KMS on an existing AKS cluster](use-kms-etcd-encryption#enable-a-public-key-vault-and-kms-on-an-existing-aks-cluster)
    - [Update an existing AKS cluster to turn on KMS etcd encryption for a private key vault](use-kms-etcd-encryption#update-an-existing-aks-cluster-to-turn-on-kms-etcd-encryption-for-a-private-key-vault)
3. Update all secrets by using the `kubectl get secrets` command to ensure the secrets you created earlier are no longer encrypted. For larger clusters, consider subdividing the secrets by namespace or creating an update script. If the previous command to update KMS fails, still run the following command to avoid unexpected state for KMS plugin.

    ```bash
    kubectl get secrets --all-namespaces -o json | kubectl replace -f -
    ```

    When you run the command, the following error is safe to ignore:

    ```output
    The object has been modified; please apply your changes to the latest version and try again.
    ```