---
title: Resolve changing property imageReference isn't allowed error in AKS - Azure | Microsoft Learn
description: Resolve the 'Changing property imageReference isn't allowed' error when you upgrade or scale an Azure Kubernetes Service (AKS) cluster. Follow these steps to resolve it.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/create-upgrade-delete/changing-property-imagereference-not-allowed
platformId: 4500a182-49b2-2f2f-737c-b705bd32e15d
source_path: support/azure/azure-kubernetes/create-upgrade-delete/changing-property-imagereference-not-allowed.md
---

# Resolve changing property imageReference isn't allowed error in AKS - Azure

## Summary

This article helps you resolve the "Changing property 'imageReference' isn't allowed" error that occurs when you upgrade or scale an Azure Kubernetes Service (AKS) cluster, so that your operation completes successfully.

## Symptoms

When you try to upgrade or scale an AKS cluster, you might receive the "Changing property 'imageReference' isn't allowed" error message.

## Cause

Unexpected results can occur if you modify or delete tags and other properties of resources within the *MC\_*\* resource group. Also, altering the resources within the *MC\_*\* group in the AKS cluster breaks the service-level objective (SLO).

## Solution

Add another node pool, and then delete the affected node pool to resolve the error.