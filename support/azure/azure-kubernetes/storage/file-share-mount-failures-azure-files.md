---
title: File share mounting failures for Azure Files - Azure | Microsoft Learn
description: Troubleshoot Azure Files file share mounting failures on Azure Kubernetes Service (AKS) clusters and restore storage access by following these steps.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/storage/file-share-mount-failures-azure-files
platformId: 63f0ccc9-230b-fe50-8890-12fa1aa735f9
source_path: support/azure/azure-kubernetes/storage/file-share-mount-failures-azure-files.md
---

# File share mounting failures for Azure Files - Azure

## Summary

This article discusses how to troubleshoot file share mounting failures for Azure Files so that you can set up storage successfully on your Microsoft Azure Kubernetes Service (AKS) clusters.

## Cause

Your storage account key changed. This problem can cause a range of errors. The following pod error is typical:

```
Error: failed to generate container "56907e9807c6f4203c3aace8c5a6e3a75832cf07d3080a3869d355114657b54f" spec: failed to generate spec: failed to stat "/var/lib/kubelet/pods/xxxxxxxx-9fe6-46d7-b12e-339951b8d2f5/volumes/kubernetes.io~csi/pvc-xxxxxxxx-3b70-498c-b357-3488e1c1f429/mount": stat /var/lib/kubelet/pods/xxxxxxxx-9fe6-46d7-b12e-339951b8d2f5/volumes/kubernetes.io~csi/pvc-xxxxxxxx-3b70-498c-b357-3488e1c1f429/mount: host is down
```

## Solution

Manually update the `azurestorageaccountkey` field in an Azure file secret to add your base64-encoded storage account key. To make this update, follow these steps:

1. Encode your storage account key in base64 by running the following command:

```console
echo <storage-account-key> | base64
```

1. [Update your Azure secret file](https://kubernetes.io/docs/concepts/configuration/secret/#editing-a-secret) by running the `kubectl edit secret` command to open the secret file in your default text editor:

```console
kubectl edit secret azure-storage-account-<storage-account-name>-secret
```

1. Change the `azurestorageaccountkey` field to use the new base64-encoded storage account key, and then save the file.
2. Ensure proper unmount and recovery by using one of the following options. Redeploying pods alone often fails to fix the issue if an existing mount with a stale account key is reused.

**Option 1: Cordon the node (single pod or node scenario)**

1. Cordon the current node where the pod is running:

```console
kubectl cordon <node-name>
```

1. Force the pod to restart on a different node:

```console
kubectl delete pod <pod-name>
```

The new pod mounts the file share by using the updated credential.

**Option 2: Scale replicas (recommended for Deployment or StatefulSet scenarios)**

1. Scale replicas down to 0:

```console
kubectl scale deployment <deployment-name> --replicas=0
```

1. Wait 3-5 minutes for the account key cache to expire.
2. Scale replicas back to the original count:

```console
kubectl scale deployment <deployment-name> --replicas=<original-count>
```

The new pods mount the file share by using the updated credentials.

**Third-party information disclaimer**

The third-party products that this article discusses are manufactured by companies that are independent of Microsoft. Microsoft makes no warranty, implied or otherwise, about the performance or reliability of these products.