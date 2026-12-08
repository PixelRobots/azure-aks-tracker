---
title: Troubleshoot the MissingSubscriptionRegistration error - Azure | Microsoft Learn
description: Learn how to troubleshoot the MissingSubscriptionRegistration error when you create and deploy an Azure Kubernetes Service (AKS) cluster, and register the provider.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/create-upgrade-delete/error-code-missingsubscriptionregistration
platformId: a0de8225-6fd7-cd22-3925-a30c1c1edfae
source_path: support/azure/azure-kubernetes/create-upgrade-delete/error-code-missingsubscriptionregistration.md
---

# Troubleshoot the MissingSubscriptionRegistration error - Azure

## Summary

This article explains how to identify and resolve the `MissingSubscriptionRegistration` error that occurs when you try to create and deploy an Azure Kubernetes Service (AKS) cluster.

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

To resolve this issue, follow the instructions in [Resolve errors for resource provider registration](/en-us/azure/azure-resource-manager/troubleshooting/error-register-resource-provider?tabs=azure-portal#solution). Replace the existing namespace with the namespace that's shown in the error message. In the example in the Symptoms section, the namespace is `Microsoft.OperationsManagement`.

## References

- [General troubleshooting of AKS cluster creation issues](troubleshoot-aks-cluster-creation-issues)