---
title: Troubleshoot WINDOWS_CSE_ERROR_CHECK_API_SERVER_CONNECTIVITY error 5 in AKS - Azure | Microsoft Learn
description: Fix the WINDOWS_CSE_ERROR_CHECK_API_SERVER_CONNECTIVITY error (5) in AKS when adding Windows node pools. Follow these steps to restore API server connectivity.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/error-codes/windows-cse-error-check-api-server-connectivity-error
platformId: 19ed9147-cca2-4f00-ada4-accadc0d77a6
source_path: support/azure/azure-kubernetes/error-codes/windows-cse-error-check-api-server-connectivity-error.md
---

# Troubleshoot WINDOWS_CSE_ERROR_CHECK_API_SERVER_CONNECTIVITY error 5 in AKS - Azure

## Summary

This article describes how to identify and resolve the "WINDOWS\_CSE\_ERROR\_CHECK\_API\_SERVER\_CONNECTIVITY" error 5 that occurs when you try to add a Windows node pool in an Azure Kubernetes Service (AKS) cluster.

## Prerequisites

You need one of the following tools:

- The PowerShell command-line shell for Windows nodes.
- The [Netcat](https://linuxcommandlibrary.com/man/netcat) (`nc`) command-line tool for Linux nodes.

## Symptoms

When you try to add a Windows node pool in an AKS cluster, you receive the following error message.

> 
> Code="VMExtensionProvisioningError" Message="CSE Error: WINDOWS\_CSE\_ERROR\_CHECK\_API\_SERVER\_CONNECTIVITY." Exit Code: 5. Details: Unable to establish connection from agents to Kubernetes API server.

## Cause

Your cluster nodes can't connect to the cluster API server pod.

## Troubleshooting steps

1. Verify that your nodes can resolve the cluster's fully qualified domain name (FQDN):

    On existing Windows nodes, run the following command:

    ```powershell
    Test-NetConnection -ComputerName <cluster-fqdn> -Port 443
    ```

    Or, on existing Linux nodes, run the following command:

    ```bash
    nc -vz <cluster-fqdn> 443
    ```
2. If the command output shows `False` or `Timeout`, check your network configuration. For example, check whether you set "Deny" rules for the API server in network security groups (NSGs) of the virtual network.
3. If you're using egress filtering through a firewall, ensure that traffic is allowed to your cluster FQDN.
4. If you authorized IP addresses that are enabled on your cluster, the firewall's outbound IP address can be blocked. In this scenario, you must add the outbound IP address of the firewall to the list of authorized IP ranges for the cluster. For more information, see [Secure access to the API server using authorized IP address ranges in AKS](/en-us/azure/aks/api-server-authorized-ip-ranges).

## References

- [General troubleshooting of AKS cluster creation issues](../create-upgrade-delete/troubleshoot-aks-cluster-creation-issues)

**Third-party information disclaimer**

The third-party products that this article discusses are manufactured by companies that are independent of Microsoft. Microsoft makes no warranty, implied or otherwise, about the performance or reliability of these products.