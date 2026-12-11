---
title: Resolve SubscriptionRequestsThrottled error code (429) in AKS - Azure | Microsoft Learn
description: Resolve the SubscriptionRequestsThrottled error (429) in AKS by identifying Azure request throttling causes and applying steps to deploy your cluster—start now.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/error-codes/subscriptionrequeststhrottled
platformId: fa45278c-8b00-b4b5-cc93-5bb7c2b143bb
source_path: support/azure/azure-kubernetes/error-codes/subscriptionrequeststhrottled.md
---

# Resolve SubscriptionRequestsThrottled error code (429) in AKS - Azure

## Summary

This article discusses how to identify and resolve the `SubscriptionRequestsThrottled` error (status 429) that occurs when you try to create and deploy an Azure Kubernetes Service (AKS) cluster.

## Symptoms

When you try to create an AKS cluster, you receive the following "Reconcile standard load balancer failed" error message that shows a **SubCode** value of **SubscriptionRequestsThrottled** and a **Status** value of **429**.

> 
> Reconcile standard load balancer failed.
> 
> Details: outboundReconciler retry failed:
> 
> Category: ClientError;
> 
> SubCode: SubscriptionRequestsThrottled;
> 
> Dependency: Microsoft.Network/PublicIPAddresses;
> 
> OrginalError: autorest/azure: Service returned an error. **Status=429**
> 
> **Code="SubscriptionRequestsThrottled"**
> 
> Message="Number of requests for subscription '*&lt;subscription-id-guid&gt;*' and operation 'GET/SUBSCRIPTIONS/RESOURCEGROUPS/PROVIDERS/MICROSOFT.NETWORK/PUBLICIPADDRESSES' exceeded the backend storage limit. Please try again after '6' seconds.";
> 
> AKSTeam: Networking, Retriable: false.

Request throttling can occur on different Azure components, so the error message might be different based on the kind of resource this issue is occurring on.

## Cause

Azure Resource Manager (ARM) throttles requests. For information about how ARM limits work, and the specific limits per hour, see [Throttling Resource Manager requests](/en-us/azure/azure-resource-manager/management/request-limits-and-throttling).

## Solution 1: Use another subscription

If you have access to a different subscription, deploy the cluster to that subscription.

## Solution 2: Modify your access patterns

Examine your access patterns for the throttled subscription. The following table lists the possible access patterns and corresponding solutions.

| Access pattern | Solution |
| --- | --- |
| Automated scripts constantly scan the subscription . | Run the scripts less frequently. |
| Many users access the subscription. | Have each user use their own subscription. |
| Scripts scan every storage account in the subscription. | Scope the script to query only the resources that it must have. |

## References

- [General troubleshooting of AKS cluster creation issues](../create-upgrade-delete/troubleshoot-aks-cluster-creation-issues)