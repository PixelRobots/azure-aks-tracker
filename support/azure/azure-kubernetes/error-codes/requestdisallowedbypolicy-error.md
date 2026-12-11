---
title: Resolve RequestDisallowedByPolicy error when deploying an AKS cluster - Azure | Microsoft Learn
description: Learn how to fix the RequestDisallowedByPolicy error when you create an Azure Kubernetes Service (AKS) cluster. Identify the blocking policy and resolve it.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/error-codes/requestdisallowedbypolicy-error
platformId: bbbf7a2d-7b3c-fc5c-8544-5333d7b29494
source_path: support/azure/azure-kubernetes/error-codes/requestdisallowedbypolicy-error.md
---

# Resolve RequestDisallowedByPolicy error when deploying an AKS cluster - Azure

## Summary

This article helps you resolve the `RequestDisallowedByPolicy` error that occurs when you create and deploy an Azure Kubernetes Service (AKS) cluster. Learn how to identify the Azure policy that blocks the deployment and how to fix it so that the cluster deployment succeeds.

## Symptoms

When you try to deploy an AKS cluster, you receive the following error message.

> 
> Resource request failed due to RequestDisallowedByPolicy. Please see https://aka.ms/aks-requestdisallowedbypolicy for more details. The detailed error message: Code="RequestDisallowedByPolicy"
> 
> **Message="Resource 'MC\_clustername' was disallowed by policy.**

## Cause

For security or compliance reasons, your subscription administrators might assign policies that limit how you deploy resources. For example, your subscription might have a policy that prevents you from creating public IP addresses, network security groups, user-defined routes, or route tables. The error message includes the specific reason why the cluster creation was blocked.

Note

Only you can manage the policies in your environment. Microsoft can't disable or bypass those policies.

## Solution

To fix this issue, follow these steps:

1. Find the policy that blocks the action. These policies are listed in the error message. The name of a policy assignment or definition is the last segment of the `id` string that the error message shows.

    ```
    # Example
    Code: RequestDisallowedByPolicy
    Message: Resource 'resourcegroup' was disallowed by policy. Policy identifiers: '[{"policyAssignment":{"name":"Not allowed resource types","id":"/subscriptions/00000000-0000-0000-0000-000000000000/providers/Microsoft.Authorization/policyAssignments/00000000000000000000000"},"policyDefinition":{"name":"Not allowed resource types","id":"/subscriptions/00000000-0000-0000-0000-000000000000/providers/Microsoft.Authorization/policyDefinitions/not-allowed-resourcetypes","version":"1.0.0"}}]'.
    ```
2. If possible, update your deployment to comply with the policy restrictions, and then retry the deployment. Alternatively, if you have permission to update policy, [add an exemption](/en-us/azure/governance/policy/tutorials/disallowed-resources#create-an-exemption) to the policy.

To get details about the policy that blocked your cluster deployment, see [RequestDisallowedByPolicy error with Azure resource policy](/en-us/azure/azure-resource-manager/troubleshooting/error-policy-requestdisallowedbypolicy).

Note

After you fix the policy that blocks the AKS cluster creation, run the `az aks update -g MyResourceGroup -n MyManagedCluster` command to change the cluster from a failed state to a successful state. This change reconciles the cluster and retries the last failed operation. For more information about clusters in a failed state, see [Troubleshoot Azure Kubernetes Service clusters or nodes in a failed state](../availability-performance/cluster-node-virtual-machine-failed-state).

## References

- [General troubleshooting of AKS cluster creation issues](../create-upgrade-delete/troubleshoot-aks-cluster-creation-issues)