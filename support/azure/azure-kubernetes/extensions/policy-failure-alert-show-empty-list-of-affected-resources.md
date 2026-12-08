---
title: Azure policy failure alert shows an empty list of affected resources - Azure | Microsoft Learn
description: Learn how to troubleshoot an Azure policy failure alert that shows an empty affected resources list in AKS, and take the next step to resolve persistent alerts.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/extensions/policy-failure-alert-show-empty-list-of-affected-resources
platformId: 92b89cf0-9916-8e5a-8da3-d3d65a864853
source_path: support/azure/azure-kubernetes/extensions/policy-failure-alert-show-empty-list-of-affected-resources.md
---

# Azure policy failure alert shows an empty list of affected resources - Azure

## Summary

This article provides a solution to an issue where a policy failure alert shows an empty list of affected resources when you use the Azure Policy Add-on for Azure Kubernetes Service (AKS).

## Symptoms

When an Azure policy deployed in an AKS cluster fails, the policy failure alert incorrectly displays an empty list of affected resources in the Azure portal.

## Cause

This issue might be caused by a delay or Graph API issue. This issue can occur even if the policy violation has been resolved.

## Resolution

If you suspect the alert is erroneous and the policy violation has been mitigated, wait for some time to allow for potential updates and synchronizations. In most cases, the issue can be resolved automatically when the system updates the alert status.

However, if the alert persists for more than a week or you believe the alert is inaccurate, we recommend opening a support case with Azure Support. Provide details about the specific policy, the related alert, error messages, or any relevant information. The Azure Support team will assist in investigating and resolving the issue.