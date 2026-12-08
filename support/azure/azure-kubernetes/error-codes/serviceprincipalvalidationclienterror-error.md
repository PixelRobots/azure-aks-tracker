---
title: Troubleshoot the ServicePrincipalValidationClientError error code - Azure | Microsoft Learn
description: Troubleshoot the ServicePrincipalValidationClientError error in AKS. Learn how to reset or replace a service principal to successfully deploy your cluster.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/error-codes/serviceprincipalvalidationclienterror-error
platformId: 45be94ed-af4a-ba58-bf2f-87f6abbfd291
source_path: support/azure/azure-kubernetes/error-codes/serviceprincipalvalidationclienterror-error.md
---

# Troubleshoot the ServicePrincipalValidationClientError error code - Azure

## Summary

This article discusses how to identify and resolve the `ServicePrincipalValidationClientError` error that might occur if you try to create and deploy a Microsoft Azure Kubernetes Service (AKS) cluster.

## Prerequisites

- [Azure CLI](/en-us/cli/azure/install-azure-cli), version 2.0.59 or a later version. If Azure CLI is already installed, you can find the version number by running `az --version`.

## Symptoms

When you try to deploy an AKS cluster, you receive the following error message:

> 
> adal: Refresh request failed. Status Code = '401'.
> 
> Response body: {
> 
> "error": "invalid\_client",
> 
> "error\_description": "AADSTS7000215: **Invalid client secret provided. Ensure the secret being sent in the request is the client secret value, not the client secret ID, for a secret added to app '123456789-1234-1234-1234-1234567890987'.\r\n**
> 
> Trace ID: 12345\r\n
> 
> Correlation ID: 6789\r\n
> 
> Timestamp: 2022-02-03 03:07:11Z",
> 
> "error\_codes": [7000215],
> 
> "timestamp": "2022-02-03 03:07:11Z",
> 
> "trace\_id": "12345",
> 
> "correlation\_id": "6789",
> 
> "error\_uri": "https://login.microsoftonline.com/error?code=7000215"
> 
> } Endpoint https://login.microsoftonline.com/123456787/oauth2/token?api-version=1.0

## Cause

The secret that's provided for the highlighted service principal isn't valid.

## Solution 1: Reset the service principal secret in AKS

To resolve this issue, reset the service principal secret by using one of the following methods:

- Reset the service principal's credential by running the [az ad sp credential reset](/en-us/cli/azure/ad/sp/credential#az-ad-sp-credential-reset) command:

    ```azurecli
    az ad sp credential reset --name "01234567-89ab-cdef-0123-456789abcdef" --query password --output tsv
    ```
- Specify the expiration date by running the following command:

    ```azurecli
    az ad sp credential reset --name <service-principal-name> --credential-description "New secret for AKS" --years 1
    ```

The preceding command resets the secret and displays it as output. Then, you can specify the new secret when you try to create the new cluster again.

For failed operations in an existing cluster, ensure that you update your AKS cluster with the new secret:

```azurecli
az aks update-credentials --resource-group <resource-group> --name <aks-cluster> --reset-service-principal --client-secret <new-client-secret>
```

## Solution 2: Create a new service principal for AKS

You can create a new service principal and get the secret that's associated with it by running the [az ad sp create-for-rbac](/en-us/cli/azure/ad/sp#az-ad-sp-create-for-rbac) command:

```azurecli
az ad sp create-for-rbac --role Contributor
```

The output of the command should resemble the following JSON string:

```json
{
  "appId": "00001111-aaaa-2222-bbbb-3333cccc4444",
  "name": "23456789-abcd-ef01-2345-6789abcdef01",
  "password": "3456789a-bcde-f012-3456-789abcdef012",
  "tenant": "456789ab-cdef-0123-4567-89abcdef0123"
}
```

Note the `appId` and `password` values that are generated. After you get these values, you can rerun the cluster creation command for the new service principal and secret.

To update your AKS cluster with the new service principal's credential, run the following command:

```azurecli
az aks update-credentials --resource-group <resource-group> --name <aks-cluster> --service-principal <new-client-id> --client-secret <new-client-secret>
```

## More information

- [General troubleshooting of AKS cluster creation issues](../create-upgrade-delete/troubleshoot-aks-cluster-creation-issues)