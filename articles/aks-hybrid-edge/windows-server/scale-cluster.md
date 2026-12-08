---
title: Scale an Azure Kubernetes Service cluster | Microsoft Learn
description: Learn how to scale the number of nodes in a Kubernetes cluster in AKS on Windows Server.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks-hybrid-edge/windows-server/scale-cluster
platformId: 10ac9609-6cf9-21c6-be83-b9eb0d0d0a99
source_path: articles/aks-hybrid-edge/windows-server/scale-cluster.md
---

# Scale an Azure Kubernetes Service cluster

> 
> Applies to: AKS on Windows Server

If the resource needs of your applications change in AKS on Windows Server, you can manually scale a Kubernetes cluster to run a different number of control plane nodes and worker nodes. You must scale the control plane nodes and worker nodes separately.

## Scale control plane nodes

Use the [Set-AksHciCluster](/en-us/azure/aks/aksarc/reference/ps/set-akshcicluster) command to scale the control plane nodes. The following example scales the control plane nodes in a cluster named `mycluster` to a node count of 3:

```powershell
Set-AksHciCluster -name mycluster -controlPlaneNodeCount 3
```

## Scale worker nodes in a node pool

Use the [Set-AksHciNodePool](/en-us/azure/aks/aksarc/reference/ps/set-akshcinodepool) command to scale the node pool. The following example scales a node pool called `linuxnodepool` in a cluster named `mycluster` to a node count of 3:

```powershell
Set-AksHciNodePool -clustername mycluster -name linuxnodepool -count 3
```