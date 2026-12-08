---
title: Azure policy reports ConstraintNotProcessed for a running container - Azure | Microsoft Learn
description: Learn why Azure Policy reports running containers as ConstraintNotProcessed in AKS, and follow the fix to upgrade your cluster and restore compliance.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/extensions/error-azure-policy-constraintnotprocessed
platformId: c7164dae-a04d-3ee9-03fa-ba59f1a2b99f
source_path: support/azure/azure-kubernetes/extensions/error-azure-policy-constraintnotprocessed.md
---

# Azure policy reports ConstraintNotProcessed for a running container - Azure

## Summary

If Azure Policy reports a running container as `ConstraintNotProcessed`, this article helps you identify the AKS version issue and apply the cluster upgrade fix.

## Symptoms

A container such as Gatekeeper is running. However, Azure Policy reports the container as `ConstraintNotProcessed`.

## Cause

The issue could be related to the version or compatibility of your Azure Kubernetes Service (AKS).

## Solution

To resolve the issue, upgrade the AKS cluster to a newer or supported version that offers additional features, security enhancements, and updates to prevent issues such as this one.