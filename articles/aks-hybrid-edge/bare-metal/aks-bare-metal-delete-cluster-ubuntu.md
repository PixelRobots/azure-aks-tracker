---
title: Delete AKS on Bare Metal on Ubuntu (Preview) | Microsoft Learn
description: Delete an AKS on bare metal cluster from an Ubuntu host in the correct dependency order by using Azure CLI.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks-hybrid-edge/bare-metal/aks-bare-metal-delete-cluster-ubuntu
platformId: c5d1d4a7-657a-6748-906f-75f2b0cad26e
source_path: articles/aks-hybrid-edge/bare-metal/aks-bare-metal-delete-cluster-ubuntu.md
---

# Delete AKS on Bare Metal on Ubuntu (Preview)

Important

AKS preview features are available on a self-service, opt-in basis. Previews are provided "as is" and "as available," and they're excluded from the service-level agreements and limited warranty. AKS previews are partially covered by customer support on a best-effort basis. As such, these features aren't meant for production use. For more information, see the following support articles:

- [AKS support policies](/en-us/azure/aks/support-policies)
- [Azure support FAQ](/en-us/azure/aks/faq)

Use `az aksarc undeploy` to delete the Kubernetes cluster and its dependent resources from an Ubuntu host in the correct order.

Important

Don't delete an AKS on bare metal cluster on Ubuntu through the Azure portal. Use `az aksarc undeploy` so that AKS removes the cluster and its dependent resources from the host in the correct order.

Warning

Don't delete the resource group before you undeploy the cluster. Deleting resources out of order can leave components on the Ubuntu host. Undeploying permanently deletes the cluster and its workloads. Back up any data that you need to keep.

## Delete the cluster

Install or update the public-preview version of the `aksarc` extension:

```azurecli
az extension add --name aksarc --upgrade --allow-preview true
```

- Sign in and select the subscription that contains the Arc-enabled server.

```azurecli
az login
az account set --subscription <subscription-id>
```

Undeploy the cluster:

```azurecli
az aksarc undeploy \
  --resource-group <resource-group> \
  --arc-machine-names <host-name> \
  --yes
```

## Verify deletion

Confirm that the cluster no longer appears in the resource group:

```azurecli
az aksarc list \
  --resource-group <resource-group> \
  --output table
```

The Ubuntu host remains connected to Azure Arc. Disconnect or delete the Arc-enabled server only if you no longer need Azure management for that host. For more information, see [Manage the Azure Connected Machine agent](/en-us/azure/azure-arc/servers/manage-agent).