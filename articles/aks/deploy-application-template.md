---
title: Deploy an Azure Kubernetes application by using an ARM template - Azure Kubernetes Service | Microsoft Learn
description: Learn how to deploy an Azure Kubernetes application by using an ARM template.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks/deploy-application-template
platformId: d0f42e1d-dfdc-6fd0-bba5-84abccd1f8d3
source_path: articles/aks/deploy-application-template.md
---

# Deploy an Azure Kubernetes application by using an ARM template - Azure Kubernetes Service

To deploy a Kubernetes application programmatically through Azure CLI, you select the Kubernetes application and settings, generate an ARM template, accept legal terms and conditions, and finally deploy the ARM template.

## Select Kubernetes application

First, you need to select the Kubernetes application that you want to deploy in the Azure portal.

1. In the Azure portal, go to the [Marketplace page](https://portal.azure.com/#view/Microsoft_Azure_Marketplace/MarketplaceOffersBlade/selectedMenuItemId/home/fromContext/AKS).
2. Select your Kubernetes application.
3. Select the required plan.
4. Select the **Usage Information + Support** tab. Copy the values for `publisherID`, `productID`, and `planID`. You'll need these values later.

    ![Screenshot showing the Usage Information + Support tab for a Kubernetes application.](media/deploy-application-template/usage-information.png)

## Generate ARM template

Continue on to generate the ARM template for your deployment.

1. Select the **Create** button.
2. Fill out all the application (extension) details.
3. At the bottom of the **Review + Create** tab, select **Download a template for automation**.

    ![Screenshot showing the option to download a template for a Kubernetes application.](media/deploy-application-template/download-template.png)

    If all the validations are passed, you'll see the ARM template in the editor.

    ![Screenshot showing an ARM template for a Kubernetes application.](media/deploy-application-template/download-arm-template.png)
4. Download the ARM template and save it to a file on your computer.

## Accept terms and agreements

Before you can deploy a Kubernetes application, you need to accept its terms and agreements. To do so, use [Azure CLI](/en-us/cli/azure/vm/image/terms) or [Azure PowerShell](/en-us/powershell/module/az.marketplaceordering/). Be sure to use the values you copied for `plan-publisher`, `plan-offerID`, and `plan-name` in your command.

```azurecli
az vm image terms accept --offer <Product ID> --plan <Plan ID> --publisher <Publisher ID>
```

Note

Although this Azure CLI command is for VMs, it also works for containers. For more information, see the [`az cm image terms` reference](/en-us/cli/azure/vm/image/terms).

```azurepowershell
## Get-AzMarketplaceTerms -Publisher <Publisher ID> -Product <Product ID> -Name <Plan ID>
```

## Deploy ARM template

Once you've accepted the terms, you can deploy your ARM template. For instructions, see [Tutorial: Create and deploy your first ARM template](/en-us/azure/azure-resource-manager/templates/template-tutorial-create-first-template).