---
title: Troubleshoot PublicIPCountLimitReached Error Code - Azure | Microsoft Learn
description: Learn how to troubleshoot the PublicIPCountLimitReached error during Azure Kubernetes Service upgrades, then follow steps to request a quota increase.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/error-codes/publicipcountlimitreached-error
platformId: c2dd20b8-96c8-afb4-31f4-b11393c1423a
source_path: support/azure/azure-kubernetes/error-codes/publicipcountlimitreached-error.md
---

# Troubleshoot PublicIPCountLimitReached Error Code - Azure

## Summary

This article explains how to identify and resolve the "PublicIPCountLimitReached" error. This error occurs when you try to create, update, or upgrade an Azure Kubernetes Service (AKS) cluster. This error can also be caused by any other action that triggers the creation of a Public IP address, such as deploying a Kubernetes Service-type Public Load Balancer.

## Symptoms

An AKS cluster creation, update, upgrade, or other operation that triggers the creation of a Public IP address, such as deploying a Kubernetes Service that has a Public Load Balancer, fails and returns a "PublicIPCountLimitReached" error message.

## Cause

This error occurs if you've reached the maximum number of public IP addresses that are allowed for your subscription. The limit varies based on your subscription type. For more information about public IP address limits, refer to [this detailed guide](/en-us/azure/azure-resource-manager/management/azure-subscription-service-limits#publicip-address).

## Solution

To increase the public IP limit or quota for your subscription, follow these steps:

1. Navigate to the [Azure portal](https://portal.azure.com/#view/Microsoft_Azure_Billing/SubscriptionsBladeV2), and select the subscriptions for which you're performing the operation.
2. In the **Settings** section, select **Usage + quotas**. Set the **Provider** to **Networking**, and optionally filter by the region of your AKS cluster.
3. Locate the **Public IP Addresses** record. On the same line, select the **Create a new support request** button.

    [![Screenshot of creating a support request for a Public IP address quota increase.](media/publicipcountlimitreached-error/submit-quotas-request.png)](media/publicipcountlimitreached-error/submit-quotas-request.png#lightbox)
4. On the **New support request** page, specify the new limit that you require, and then follow the instructions to create the support request.

    [![Screenshot of specifying the new limit for public IP addresses.](media/publicipcountlimitreached-error/new-limit-public-ip.png)](media/publicipcountlimitreached-error/new-limit-public-ip.png#lightbox)

After the quota change takes effect, retry the operation that initially triggered the "PublicIPCountLimitReached" error.