---
title: Troubleshoot the ERR_VHD_FILE_NOT_FOUND error code in AKS - Azure | Microsoft Learn
description: Learn how to troubleshoot the ERR_VHD_FILE_NOT_FOUND error (65) when you try to create and deploy an Azure Kubernetes Service (AKS) cluster.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/create-upgrade-delete/error-code-vhdfilenotfound
platformId: 4f15209b-11b2-7bb0-2687-22ed4c436d06
source_path: support/azure/azure-kubernetes/create-upgrade-delete/error-code-vhdfilenotfound.md
---

# Troubleshoot the ERR_VHD_FILE_NOT_FOUND error code in AKS - Azure

## Summary

This article discusses how to identify and resolve the `ERR_VHD_FILE_NOT_FOUND` error code (error code number 65) that occurs when you try to create and deploy an Azure Kubernetes Service (AKS) cluster.

## Symptoms

When you try to create an AKS cluster, you receive the following error message.

> 
> VMExtensionProvisioningError: VM has reported a failure when processing extension 'vmssCSE'.
> 
> Error message: "Enable failed: failed to execute command: command terminated with exit status=65

## Cause

Under rare circumstances, the 65 exit code for the Azure Virtual Machine Scale Set custom script extension (`vmssCSE`) might happen instead of the following error codes.

| Error code name | Error code number |
| --- | --- |
| `OutboundConnFailVMExtensionError` | 50 |
| `K8SAPIServerConnFailVMExtensionError` | 51 |
| `K8SAPIServerDNSLookupFailVMExtensionError` | 52 |

This error occurs if a connectivity issue exists between your AKS cluster and the required Azure endpoints, such as `mcr.microsoft.com` or `acs-mirror.azureedge.net`.

## Solution

Review [outbound network and FQDN rules for Azure Kubernetes Service (AKS) clusters](/en-us/azure/aks/outbound-rules-control-egress) and ensure that you allow all API services' fully qualified domain names (FQDNs).

For detailed troubleshooting steps, refer to the following articles:

- [Troubleshoot the OutboundConnFailVMExtensionError error code (50)](error-code-outboundconnfailvmextensionerror)
- [Troubleshoot the K8SAPIServerConnFailVMExtensionError error code (51)](error-code-k8sapiserverconnfailvmextensionerror)
- [Troubleshoot the K8SAPIServerDNSLookupFailVMExtensionError error code (52)](error-code-k8sapiserverdnslookupfailvmextensionerror)

## References

- [General troubleshooting of AKS cluster creation issues](troubleshoot-aks-cluster-creation-issues)
- [Outbound network and FQDN rules for Azure Kubernetes Service (AKS) clusters](/en-us/azure/aks/outbound-rules-control-egress)