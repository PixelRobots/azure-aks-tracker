---
title: Upgrade the Kubernetes version of Azure Kubernetes Service workload clusters with Windows Admin Center | Microsoft Learn
description: Learn how to upgrade the Kubernetes version of AKS workload clusters in AKS on Windows Server.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks-hybrid-edge/windows-server/upgrade-kubernetes
platformId: 6a690b33-730c-8ec7-4d93-cb0deabb77cd
source_path: articles/aks-hybrid-edge/windows-server/upgrade-kubernetes.md
---

# Upgrade the Kubernetes version of Azure Kubernetes Service workload clusters with Windows Admin Center

> 
> Applies to: AKS on Windows Server

This article describes how to upgrade an Azure Kubernetes Service (AKS) workload cluster to a new Kubernetes version in AKS on Windows Server. You should [update the AKS hosts](update-akshci-host-windows-admin-center) to a new version of the operating system before updating the Kubernetes version.

Note

You can also use PowerShell to [upgrade AKS workload clusters](upgrade).

We recommend updating an AKS workload cluster in AKS at least once every 60 days. New updates are available every 30 days. To avoid outages in workload availability, rolling updates are performed.

When you bring a new node with a newer build into the cluster, resources move from the old node to the new node, and when the resources are successfully moved, the old node is decommissioned and removed from the cluster.

## Upgrade the Kubernetes version

To upgrade the Kubernetes version of an AKS workload cluster with Windows Admin Center, follow these steps:

1. On the Windows Admin Center **Connections** page, connect to your management cluster.
2. Select **Azure Kubernetes Service** from the **Tools** list. When the tool loads, the **Overview** page is displayed.
3. Select the workload cluster you want to upgrade.
4. Select **Settings** under Kubernetes clusters to navigate to the **Settings** page.

    [![Screenshot showing the Settings option for Kubernetes clusters in Windows Admin Center.](../media/wac-kubernetes-upgrade/kubernetes-upgrade-settings.png)](../media/wac-kubernetes-upgrade/kubernetes-upgrade-settings.png#lightbox)
5. Select **Update now** to upgrade your workload cluster's Kubernetes version.

    [![Screenshot showing the Update Now button on the Host Settings page in Windows Admin Center.](../media/wac-kubernetes-upgrade/kubernetes-cluster-update-now.png)](../media/wac-kubernetes-upgrade/kubernetes-cluster-update-now.png#lightbox)

The following update scenarios are not supported in Windows Admin Center, but you can [use PowerShell](upgrade) to perform them:

- Windows Admin Center doesn't support skipping a patch update. You can only update a workload cluster to the next available patch version, even when a minor update is available.
- Windows Admin Center doesn't support upgrading the OS image of the Kubernetes cluster without updating the Kubernetes version.