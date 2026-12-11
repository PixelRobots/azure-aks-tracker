---
title: Troubleshoot MissingSubscriptionRegistration error code in AKS - Azure | Microsoft Learn
description: Learn how to fix the MissingSubscriptionRegistration error by registering the resource provider so you can deploy your AKS cluster. Start troubleshooting now.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/error-codes/missingsubscriptionregistration-error
platformId: 95524e1d-010e-4ebb-3174-0a960eee39c9
source_path: support/azure/azure-kubernetes/error-codes/missingsubscriptionregistration-error.md
---

# Troubleshoot MissingSubscriptionRegistration error code in AKS - Azure

## Summary

This article helps you troubleshoot the `MissingSubscriptionRegistration` error by registering the required resource provider, so you can create and deploy an Azure Kubernetes Service (AKS) cluster successfully.

## Symptoms

When you try to deploy an AKS cluster, you receive the following error message.

> 
> Code="MissingSubscriptionRegistration"
> 
> Message="**The subscription is not registered to use namespace 'Microsoft.OperationsManagement'.** See https://aka.ms/rps-not-found for how to register subscriptions."
> 
> Details=[{
> 
> "code": "MissingSubscriptionRegistration",
> 
> "message": "The subscription is not registered to use namespace 'Microsoft.OperationsManagement'. See https://aka.ms/rps-not-found for how to register subscriptions.",
> 
> "target": "Microsoft.OperationsManagement"
> 
> }]

## Cause

You receive this error message for one of the following reasons:

- You didn't register the required resource provider for your subscription.
- You used an API version that isn't supported for the resource type.
- You selected a location that isn't supported for the resource type.

## Solution

To resolve this issue, follow the instructions in [Resolve errors for resource provider registration](/en-us/azure/azure-resource-manager/troubleshooting/error-register-resource-provider?tabs=azure-portal#solution). Replace the existing namespace with the namespace that's shown in the error message. In the preceding example, the namespace is `Microsoft.OperationsManagement`.

## References

- [General troubleshooting of AKS cluster creation issues](../create-upgrade-delete/troubleshoot-aks-cluster-creation-issues)