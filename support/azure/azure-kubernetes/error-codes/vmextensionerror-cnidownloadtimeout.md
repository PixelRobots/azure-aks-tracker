---
title: Troubleshoot VMExtensionError_CniDownloadTimeout message in AKS - Azure | Microsoft Learn
description: Fix the VMExtensionError_CniDownloadTimeout error in AKS. Learn why CNI download fails and follow step-by-step guidance to deploy your cluster successfully.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/error-codes/vmextensionerror-cnidownloadtimeout
platformId: b6a5f203-e0f5-ab64-90a1-fe991dd80b3e
source_path: support/azure/azure-kubernetes/error-codes/vmextensionerror-cnidownloadtimeout.md
---

# Troubleshoot VMExtensionError_CniDownloadTimeout message in AKS - Azure

## Summary

This article explains how to identify and resolve the `VMExtensionError_CniDownloadTimeout` error (also known as error code `ERR_CNI_DOWNLOAD_TIMEOUT`) in Azure Kubernetes Service (AKS) so that you can successfully create and deploy your cluster.

## Prerequisites

Ensure you have the [curl](https://curl.se/download.html) command-line tool installed.

## Symptoms

When you try to create a Linux-based AKS cluster, you receive the following error message.

> 
> Code: "VMExtensionProvisioningError"
> 
> Message: CSE failed with 'VMExtensionError\_CniDownloadTimeout', which means agents are unable to connect to the endpoint that's used to download the container network interface libraries. It's likely that a network virtual appliance is blocking SSL communication or an SSL certificate, please see https://aka.ms/aks/vmextensionerror_cnidownloadtimeout for more information.
> 
> "In some logs, this may also appear as exit status=41 / ExitCode: 41"

## Cause

Your cluster nodes can't connect to the endpoint that's used to download the Container Network Interface (CNI) libraries. In most cases, this issue occurs because a network virtual appliance is blocking Secure Sockets Layer (SSL) communication or an SSL certificate.

## Solution

Run the following curl commands to verify that your nodes can download the binaries.

```bash
curl https://acs-mirror.azureedge.net/cni/azure-vnet-cni-linux-amd64-v1.0.25.tgz

curl --fail --ssl https://acs-mirror.azureedge.net/cni/azure-vnet-cni-linux-amd64-v1.0.25.tgz  --output /opt/cni/downloads/azure-vnet-cni-linux-amd64-v1.0.25.tgz
```

If you can't download these files, ensure that traffic is allowed to the downloading endpoint. For more information, see [Azure Global required FQDN/application rules](/en-us/azure/aks/outbound-rules-control-egress#azure-global-required-fqdn--application-rules).

## References

- [General troubleshooting of AKS cluster creation issues](../create-upgrade-delete/troubleshoot-aks-cluster-creation-issues)