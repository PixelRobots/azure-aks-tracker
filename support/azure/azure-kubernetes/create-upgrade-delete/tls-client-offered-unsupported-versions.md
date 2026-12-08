---
title: Resolve tls client offered only unsupported versions error in AKS - Azure | Microsoft Learn
description: Fix the "tls - client offered only unsupported versions" error when connecting to the AKS API server. Learn the cause and upgrade to TLS 1.2 to resolve it.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/create-upgrade-delete/tls-client-offered-unsupported-versions
platformId: 2f0ef625-896a-949d-7e47-1be4778a5260
source_path: support/azure/azure-kubernetes/create-upgrade-delete/tls-client-offered-unsupported-versions.md
---

# Resolve tls client offered only unsupported versions error in AKS - Azure

## Summary

This article helps you resolve the "tls: client offered only unsupported versions" error that occurs on a client computer or virtual machine when you connect to the Azure Kubernetes Service (AKS) API server. Upgrade your client to TLS 1.2 to restore the connection.

## Symptoms

When you try to connect to the AKS API server, you receive the following error message from your client computer or virtual machine.

> 
> tls: client offered only unsupported versions

## Cause

Your version of the Transport Layer Security (TLS) protocol is out of date. The minimum supported version in AKS is TLS 1.2.

## Solution

Upgrade your TLS version to 1.2. For upgrade instructions, see [Enable support for TLS 1.2 in your environment](../../entra-id/ad-dmn-services/enable-support-tls-environment).