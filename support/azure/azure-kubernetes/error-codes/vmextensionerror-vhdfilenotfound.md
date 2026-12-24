---
title: Troubleshoot VMExtensionError_VHDFileNotFound error when deploying AKS clusters - Azure | Microsoft Learn
description: Troubleshoot VMExtensionError_VHDFileNotFound in AKS clusters. Learn the causes and step-by-step solutions to fix this error and deploy successfully.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/error-codes/vmextensionerror-vhdfilenotfound
platformId: 348e639a-8ba1-2c0d-3cb8-e8197848c8b4
source_path: support/azure/azure-kubernetes/error-codes/vmextensionerror-vhdfilenotfound.md
---

# Troubleshoot VMExtensionError_VHDFileNotFound error when deploying AKS clusters - Azure

## Summary

This article explains how to troubleshoot the `VMExtensionError_VHDFileNotFound` error in Azure Kubernetes Service (AKS) when you try to create and deploy a cluster. It helps you restore connectivity and complete deployment successfully.

## Symptoms

When you try to create an AKS cluster, you receive the following error message.

> 
> VMExtensionProvisioningError: VM has reported a failure when processing extension 'vmssCSE'.
> 
> Message: CSE failed with 'VMExtensionError\_VHDFileNotFound'. There was a connectivity issue between your cluster and required azure endpoints, please see `https://learn.microsoft.com/troubleshoot/azure/azure-kubernetes/error-codes/vhdfilenotfound` for more information.
> 
> "In some logs, this may also appear as exit status=65 / ExitCode: 65"

## Cause

Under rare circumstances, the 65 exit code for the Azure Virtual Machine Scale Set custom script extension (`vmssCSE`) might happen instead of the following error codes.

| Error code name | Error code number |
| --- | --- |
| `OutboundConnFailVMExtensionError` | 50 |
| `K8SAPIServerConnFailVMExtensionError` | 51 |
| `K8SAPIServerDNSLookupFailVMExtensionError` | 52 |

This error occurs if a connectivity issue exists between your AKS cluster and the required Azure endpoints, such as `mcr.microsoft.com` or `acs-mirror.azureedge.net`.

## Solution

Review [outbound network and FQDN rules for Azure Kubernetes Service (AKS) clusters](/en-us/azure/aks/outbound-rules-control-egress) and ensure that you allow all API services fully qualified domain names (FQDN).

For detailed troubleshooting steps, refer to the following articles:

- [Troubleshoot the VMExtensionError_OutboundConnFail message](vmextensionerror-outboundconnfail)
- [Troubleshoot the VMExtensionError_K8SAPIServerConnFail message](vmextensionerror-k8sapiserverconnfail)
- [Troubleshoot the VMExtensionError_K8SAPIServerDNSLookupFail message](vmextensionerror-k8sapiserverdnslookupfail)

## References

- [General troubleshooting of AKS cluster creation issues](../create-upgrade-delete/troubleshoot-aks-cluster-creation-issues)
- [Outbound network and FQDN rules for Azure Kubernetes Service (AKS) clusters](/en-us/azure/aks/outbound-rules-control-egress)