---
title: Could not change permissions using Azure Files - Azure | Microsoft Learn
description: Troubleshoot the "could not change permissions" Azure Files error in Azure Kubernetes Service (AKS), then apply the workaround to get PostgreSQL running.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/storage/could-not-change-permissions-azure-files
platformId: 9033c34f-3491-236d-b1e2-05560a05d2fc
source_path: support/azure/azure-kubernetes/storage/could-not-change-permissions-azure-files.md
---

# Could not change permissions using Azure Files - Azure

## Summary

Use this article to troubleshoot the "could not change permissions" error in Azure Files and restore PostgreSQL startup in your Azure Kubernetes Service (AKS) cluster.

## Symptoms

When you run PostgreSQL on the Azure Files plug-in, you receive an error that resembles the following output:

> 
> initdb: could not change permissions of directory "/var/lib/postgresql/data": Operation not permitted
> 
> fixing permissions on existing directory /var/lib/postgresql/data
> 
> Message: 'OSError while changing ownership of the log file. 'Arguments: PermissionError: [Errno 1] Operation not permitted

## Cause

The Azure Files plug-in uses the Common Internet File System (CIFS) protocol, which is a dialect of the Server Message Block (SMB) protocol. When this protocol is in use, the file and directory permissions can't be changed after the files and directories are mounted.

## Workaround

Use the Azure Disk plug-in instead, and [use the subPath property](https://kubernetes.io/docs/concepts/storage/volumes/#using-subpath).

Note

For the ext3 or ext4 disk type, there's a *lost+found* directory after the disk is formatted.

**Third-party information disclaimer**

The third-party products that this article discusses are manufactured by companies that are independent of Microsoft. Microsoft makes no warranty, implied or otherwise, about the performance or reliability of these products.