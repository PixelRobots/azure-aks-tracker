---
title: Troubleshooting overview for Azure Kubernetes Service on Windows Server | Microsoft Learn
description: An overview for troubleshooting issues encountered when using Azure Kubernetes Service on Windows Server.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks-hybrid-edge/windows-server/troubleshoot-overview
platformId: 5112cbff-ec3d-294c-bf39-fd9bebcf800d
source_path: articles/aks-hybrid-edge/windows-server/troubleshoot-overview.md
---

# Troubleshooting overview for Azure Kubernetes Service on Windows Server

This overview describes how to find solutions for issues you encounter when using Azure Kubernetes Service (AKS) on Windows Server. Known issues and errors topics are organized by functional area. You can use the links provided in this topic to find the solutions and workarounds to resolve them.

For some troubleshooting operations, you might need to use a secure SSH connection to access Windows or Linux worker nodes. An SSH connection provides secure access to the nodes for maintenance, log collection, and troubleshooting. For more information, see [Connect with SSH to Windows or Linux worker nodes for maintenance and troubleshooting](ssh-connection).

## View logs to troubleshoot an issue

Logs are an important method to collect and review data from many sources that can provide insights into your environment for troubleshooting purposes. AKS on Windows Server includes [PowerShell cmdlets to collect and view logs](/en-us/azure/aks/aksarc/view-logs), and you can also [collect and review kubelet logs](/en-us/azure/aks/aksarc/get-kubelet-logs).

Note

If you can't resolve the problem, [open a support issue](../local/hyperconverged/help-support).