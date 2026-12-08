---
title: Delete AKS on bare metal on Azure Linux cluster resources (preview) | Microsoft Learn
description: Learn how to delete Azure Kubernetes Service on bare metal cluster resources and edge machine resources from Azure in the correct order.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks-hybrid-edge/bare-metal/aks-bare-metal-delete-cluster-resources
platformId: e1f2e0be-ba0d-a46b-52fd-4e64cad495d7
source_path: articles/aks-hybrid-edge/bare-metal/aks-bare-metal-delete-cluster-resources.md
---

# Delete AKS on bare metal on Azure Linux cluster resources (preview)

Important

AKS preview features are available on a self-service, opt-in basis. Previews are provided "as is" and "as available," and they're excluded from the service-level agreements and limited warranty. AKS previews are partially covered by customer support on a best-effort basis. As such, these features aren't meant for production use. For more information, see the following support articles:

- [AKS support policies](/en-us/azure/aks/support-policies)
- [Azure support FAQ](/en-us/azure/aks/faq)

This article shows you how to delete AKS on bare metal cluster and Azure Local resources for an Azure Linux deployment. You **must** follow the deletion order described in this article. Deleting resources out of order results in orphaned resources or failed deletions. For Ubuntu, see [Delete an AKS on bare metal cluster on Ubuntu](aks-bare-metal-delete-cluster-ubuntu).

Warning

Some steps require waiting for completion before proceeding. Don't skip ahead.

## Deletion order

| Step | Resource | Wait required | Notes |
| --- | --- | --- | --- |
| 1 | AKS cluster | ✅ **Yes** | Must fully complete before continuing. |
| 1b (optional) | Data Collection Rule | No | Only if you created a data collection rule during cluster creation. |
| 2 | Logical Network (LNET) | No | — |
| 3 | Device Pool | ✅ **Yes** | Automatically deletes the Custom Location. Must fully complete before continuing. |

## Step 1: Delete the AKS cluster

1. In the [Azure portal](https://portal.azure.com), go to resource groups and then select the resource group that you created for the cluster.
2. Select the AKS cluster resource.
3. Select **Delete** and confirm.
4. **Wait** for the deletion to complete before proceeding.

**CLI alternative:**

```azurecli
az resource delete --ids <cluster-resource-id>
```

## Step 2: Delete the Azure Local Logical Network (LNET)

1. In the resource group, select the Azure Local Logical Network resource.
2. Select **Delete** and confirm.

**CLI alternative:**

```azurecli
az resource delete --ids <lnet-resource-id>
```

If you created a data collection rule during cluster creation, delete it now.

1. In the resource group, select the Data Collection Rule resource.
2. Select **Delete** and confirm.

**CLI alternative:**

```azurecli
az resource delete --ids <data-collection-rule-resource-id>
```

## Step 3: Delete the Device Pool

1. In the resource group, select the resource with a name ending in **mset** and type **Azure Stack | Preview**.
2. Select **Delete** and confirm.
3. **Wait** for the deletion to complete. This action automatically deletes the Custom Location.

**CLI alternative:**

```azurecli
az resource delete --ids <device-pool-resource-id>
```

Note

You don't need to manually delete the Custom Location. It's removed automatically when the Device Pool is deleted.

At this point, you deleted all your AKS on bare metal cluster resources. If you also want to delete the Azure Local Small Form Factor resources, follow the guidance at [How do I delete all the resources from a test?](/en-us/azure/azure-local/small-form-factor/small-form-factor-faq#how-do-i-delete-all-the-resources-from-a-test).

## Troubleshooting

| Issue | Cause | Fix |
| --- | --- | --- |
| Resource stuck in "Deleting" state | Dependency not deleted first. | Verify you followed the order above. Wait and retry. |
| Custom Location still exists after Device Pool delete | Deletion still in progress. | Wait a few more minutes. The deletion cascades automatically. |