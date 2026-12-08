---
title: Troubleshoot AvailabilityZoneNotSupported error code in AKS - Azure | Microsoft Learn
description: Learn how to troubleshoot the AvailabilityZoneNotSupported error in AKS cluster creation, verify SKU restrictions, and create your cluster successfully.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/error-codes/availabilityzonenotsupported-error
platformId: 761c8c38-85a9-acac-3780-2b68358203c4
source_path: support/azure/azure-kubernetes/error-codes/availabilityzonenotsupported-error.md
---

# Troubleshoot AvailabilityZoneNotSupported error code in AKS - Azure

## Summary

This article helps you resolve the "AvailabilityZoneNotSupported" error that occurs when you create an Azure Kubernetes Service (AKS) cluster. Learn how to verify SKU restrictions and create your cluster successfully.

## Prerequisites

Ensure you have installed and have access to [Azure CLI](/en-us/cli/azure/get-started-with-azure-cli).

## Symptoms

An AKS cluster creation fails in specified availability zones, and you receive an "AvailabilityZoneNotSupported" error with the following message.

> 
> Preflight validation check for resource(s) for container service &lt;resource-name&gt; in resource group &lt;resource-group-name&gt; failed. Message: The zone(s) '&lt;requested-zone&gt;' for resource '&lt;node-pool-name&gt;' is not supported. The supported zones for location '&lt;location&gt;' are '&lt;supported-zones&gt;'.

The error might appear without the preflight validation prefix.

## Cause

The requested zones aren't supported for the node pool's configuration. Possible causes include:

- The VM SKU doesn't support the requested zones in the selected region.
- The subscription has [SKU availability restrictions](/en-us/azure/azure-resource-manager/troubleshooting/error-sku-not-available) in the region or in specific zones.
- The selected region doesn't support availability zones for AKS.

The supported zone list in the error applies to the affected SKU and subscription.

## Verify SKU restrictions

Follow these steps to verify SKU restrictions for the requested location and SKU:

1. List the SKU details by running one of the following commands.

    ```azurecli
    az vm list-skus -l <location> --size <SKU> 
    ```

    ```azurecli
    az rest --method get \
        --url "https://management.azure.com/subscriptions/<subscription>/providers/Microsoft.Compute/skus?%24filter=location+eq+%27<location>%27&api-version=2022-03-01"  >> availableSkus.txt
    ```

    Note

    Replace `<subscription>`, `<SKU>`, and `<location>` accordingly.
2. Search for the requested SKU in the command output.
3. If you see information like the following, it indicates that the requested SKU has restrictions in some or all zones of your subscription.

    ```json
    "restrictions": [
                    {
                        "type": "Zone",
                        "values": [
                            "<zone>"
                        ],
                        "restrictionInfo": {
                            "locations": [
                                "<location>"
                            ],
                            "zones": [
                                "1",
                                "2",
                                "3"
                            ]
                        },
                        "reasonCode": "NotAvailableForSubscription"
                    }
                ]
    ```