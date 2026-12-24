---
title: Troubleshoot OrasPullNetworkTimeoutVMExtensionError (error code 211) message when deploying AKS clusters - Azure | Microsoft Learn
description: Troubleshoot OrasPullNetworkTimeoutVMExtensionError (211) in AKS. Fix private link and network issues, then create your cluster successfully—start now.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/error-codes/vmextensionerror-oraspullnetworktimeout
platformId: 38dff187-7967-3544-604c-9e9e3558c8ea
source_path: support/azure/azure-kubernetes/error-codes/vmextensionerror-oraspullnetworktimeout.md
---

# Troubleshoot OrasPullNetworkTimeoutVMExtensionError (error code 211) message when deploying AKS clusters - Azure

## Summary

This article explains how to identify and resolve the `OrasPullNetworkTimeoutVMExtensionError` (error code 211) message that occurs when you try to create and deploy an Azure Kubernetes Service (AKS) cluster.

## Symptoms

When you try to create an AKS cluster with the outbound type `none` or `block`, you receive the following error message.

> 
> VMExtensionProvisioningError: VM reported a failure when processing extension 'vmssCSE'.
> 
> Error message: "Enable failed: failed to execute command: command terminated with exit status=211
> 
> Bootstrap Container Registry isn't reachable. Check the network configuration and try again.

## Cause

For [network isolated cluster](/en-us/azure/aks/concepts-network-isolated), egress traffic is limited. The feature introduces a private Azure Container Registry (ACR) cache that acts as a proxy to download necessary binaries or images from Microsoft Artifact Registry (MAR) for AKS bootstrap. Virtual machine (VM) instances connect to the private ACR through a private link. Incorrect configuration of the private link causes VM bootstrap Custom Script Extension (CSE) to fail.

## Solution

To resolve this error, follow these steps:

1. Retrieve the ACR resource ID that AKS uses as the bootstrap ACR by running the following command:

    ```console
    az aks show -g ${RESOURCE_GROUP} -n ${CLUSTER_NAME} --query 'bootstrapProfile.containerRegistryResourceId'
    ```
2. Verify the ACR cache rule. It should include `aks-managed-rule` with source repo `mcr.microsoft.com/*` and target repo `aks-managed-repository/*`. Ensure no other cache rule exists with source or target repo as `*`, which override `aks-managed-rule`.
3. Review the [container registry private link](/en-us/azure/container-registry/container-registry-private-link) to ensure that the connection configuration is correct, including the private Domain Name System (DNS) zone and private link.
4. Verify that the AKS kubelet identity has `AcrPull` access to the bootstrap ACR: AKS requires permission to pull images and artifacts from the bootstrap Azure Container Registry (ACR). Verify that the AKS kubelet identity has the required permissions (AcrPull) on the bootstrap Azure Container Registry (ACR).
5. Access any failed VM instance by using Secure Shell (SSH) and run curl on the ACR host. If successful, reconcile the cluster. If it still fails, return to step 3.

## References

- [General troubleshooting of AKS cluster creation issues](../create-upgrade-delete/troubleshoot-aks-cluster-creation-issues)
- [Network isolated Azure Kubernetes Service (AKS) clusters](/en-us/azure/aks/concepts-network-isolated)
- [Container registry private link](/en-us/azure/container-registry/container-registry-private-link)
- [The AKS-ACR integration](/en-us/azure/aks/cluster-container-registry-integration?pivots=azure-cli)