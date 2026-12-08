---
title: Resolve AADSTS7000222 (BadRequest or InvalidClientSecret) error in AKS - Azure | Microsoft Learn
description: Learn how to resolve the AADSTS7000222 BadRequest or InvalidClientSecret error when you create or upgrade an AKS cluster. Follow these steps to fix it.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/create-upgrade-delete/error-code-badrequest-or-invalidclientsecret
platformId: c158a9ed-860d-c942-3fef-632138c26521
source_path: support/azure/azure-kubernetes/create-upgrade-delete/error-code-badrequest-or-invalidclientsecret.md
---

# Resolve AADSTS7000222 (BadRequest or InvalidClientSecret) error in AKS - Azure

## Summary

This article helps you resolve the `AADSTS7000222` error (`BadRequest` or `InvalidClientSecret`) that occurs when you create or upgrade an Azure Kubernetes Service (AKS) cluster. Learn how to identify the cause, such as an expired client secret, and restore cluster operations by updating the service principal credentials.

## Prerequisites

Ensure you have [Azure CLI](/en-us/cli/azure/install-azure-cli) installed and configured.

## Symptoms

When you try to create or upgrade an AKS cluster, you receive one of the following error messages.

| Error code | Message |
| --- | --- |
| `BadRequest` | **The credentials in ServicePrincipalProfile were invalid.** Please see https://aka.ms/aks-sp-help for more details. (Details: adal: Refresh request failed. Status Code = '401'. Response body: {"error": "invalid\_client", "error\_description": "**AADSTS7000222: The provided client secret keys for app '&lt;application-id&gt;' are expired.** Visit the Azure portal to create new keys for your app: https://aka.ms/NewClientSecret, or consider using certificate credentials for added security: https://aka.ms/certCreds." |
| `InvalidClientSecret` | **Customer auth is not valid for tenant: &lt;tenant-id&gt;**: adal: Refresh request failed. Status Code = '401'. Response body: {"error": "invalid\_client", "error\_description": "**AADSTS7000222: The provided client secret keys for app '&lt;application-id&gt;' are expired.** Visit the Azure portal to create new keys for your app: https://aka.ms/NewClientSecret, or consider using certificate credentials for added security: https://aka.ms/certCreds." |

## Cause

This service principal alert usually occurs for one of the following reasons:

- The client secret expired.
- You provided incorrect credentials.
- The service principal doesn't exist within the Microsoft Entra ID tenant of the subscription.

### Verify the cause

Use the following commands to retrieve the service principal profile for your AKS cluster and check the expiration date of the service principal. Ensure you set the appropriate variables for your AKS resource group and cluster name.

```azurecli
SP_ID=$(az aks show --resource-group $RESOURCE_GROUP_NAME \
    --name $AKS_CLUSTER_NAME \
    --query servicePrincipalProfile.clientId \
    --output tsv)
az ad app credential list --id "$SP_ID"
```

Alternatively, you can verify that the service principal name and secret are correct and aren't expired. To do this, follow these steps:

1. In the [Azure portal](https://portal.azure.com), search for and select **Microsoft Entra ID**.
2. In the navigation pane of Microsoft Entra ID, select **App registrations**.
3. On the **Owned applications** tab, select the affected application.
4. Find the service principal name and secret information, and verify that the information is correct and current.

## Solution

1. In the [Update or rotate the credentials for an AKS cluster](/en-us/azure/aks/update-credentials) article, follow the instructions in one of the following sections, as appropriate:

    - [Reset the existing service principal credentials](/en-us/azure/aks/update-credentials#reset-the-existing-service-principal-credentials)
    - [Create a new service principal](/en-us/azure/aks/update-credentials#create-a-new-service-principal)
2. Using your new service principal credentials, follow the instructions in the [Update AKS cluster with service principal credentials](/en-us/azure/aks/update-credentials#update-aks-cluster-with-service-principal-credentials) section of that article.

## References

- [Use a service principal with Azure Kubernetes Service (AKS)](/en-us/azure/aks/kubernetes-service-principal) (especially the [Troubleshoot](/en-us/azure/aks/kubernetes-service-principal#troubleshoot) section)