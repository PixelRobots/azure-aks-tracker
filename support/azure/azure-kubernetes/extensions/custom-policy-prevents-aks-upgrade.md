---
title: AKS upgrade fails when using an Azure custom policy - Azure | Microsoft Learn
description: Resolve AKS upgrade failures caused by Azure custom policies blocking upgrades. Learn how to fix this issue by starting the upgrade in the Azure portal.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/extensions/custom-policy-prevents-aks-upgrade
platformId: 1b7bdc08-260d-f876-079b-bfaceedabc93
source_path: support/azure/azure-kubernetes/extensions/custom-policy-prevents-aks-upgrade.md
---

# AKS upgrade fails when using an Azure custom policy - Azure

## Summary

This article explains how to resolve Azure Kubernetes Service (AKS) upgrade failures that occur when an Azure custom policy blocks the upgrade. Learn the cause of this issue and how to fix it by starting the upgrade in the Azure portal instead of Azure CLI.

## Symptoms

You see a message in the [Azure portal](https://portal.azure.com) that indicates that your AKS cluster is compliant with your Azure custom policy. However, when you try to upgrade AKS, the custom policy blocks the upgrade attempt.

## Cause

During an AKS upgrade, the policies that are defined for the upgrade might differ from the policies that are defined for a running cluster. This scenario can create policy-related issues that appear only during the upgrade process. The scenario might occur if you start the upgrade process by using Azure CLI.

## Solution

Try using the [Azure portal](https://portal.azure.com) instead of Azure CLI to start the upgrade.