---
title: Deploy Azure Arc-enabled data services in AKS on Windows Server | Microsoft Learn
description: Learn how to deploy Azure Arc-enabled data services in AKS on Windows Server.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks-hybrid-edge/windows-server/deploy-arc-data-services
platformId: 0c71cd51-57f5-4f26-556f-9db625716e47
source_path: articles/aks-hybrid-edge/windows-server/deploy-arc-data-services.md
---

# Deploy Azure Arc-enabled data services in AKS on Windows Server

> 
> Applies to: AKS on Windows Server

This article provides a checklist of prerequisites you can follow to deploy Azure Arc-enabled data services on Azure Kubernetes Service (AKS) on Windows Server. You must install [AKS on Windows Server](kubernetes-walkthrough-powershell) before using the checklist.

## Prerequisites for AKS on Windows Server

- [Provision a workload cluster with only Linux node pools](/en-us/azure/aks/aksarc/use-node-pools).
- Configure storage [using the disk Container Storage Interface (CSI) drivers](../local/hyperconverged/container-storage-interface-disks#create-custom-storage-class-for-disks).

## Prerequisites for Azure Arc-enabled data services

- [Connect your clusters to Azure Arc for Kubernetes](connect-to-arc).

Confirm whether the custom location is enabled on your Kubernetes cluster by running the following command and checking for `customLocation: enabled: true`:

```console
helm get values azure-arc
```

If the custom location isn't enabled, run the following CLI command:

```azurecli
az connectedk8s enable-features -n <clusterName> -g <resourceGroupName> --features cluster-connect custom-locations
```

- [Create and manage custom locations on Azure Arc-enabled Kubernetes](/en-us/azure/azure-arc/kubernetes/custom-locations) (for direct connectivity mode only).