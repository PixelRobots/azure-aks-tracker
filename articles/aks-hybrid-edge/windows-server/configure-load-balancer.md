---
title: Create and use load balancer with Azure Kubernetes Service in AKS on Windows Server | Microsoft Learn
description: Learn how to create and use load balancer with Azure Kubernetes Service (AKS) in AKS.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks-hybrid-edge/windows-server/configure-load-balancer
platformId: c89158d4-252a-9a76-ceaa-7128c25a0b06
source_path: articles/aks-hybrid-edge/windows-server/configure-load-balancer.md
---

# Create and use load balancer with Azure Kubernetes Service in AKS on Windows Server

> 
> Applies to: AKS on Windows Server

This article describes how to configure **HAProxy** as your load balancer for a workload cluster in AKS. For custom load balancer integration, see [Create and use a custom load balancer](configure-custom-load-balancer).

In AKS, the load balancer is deployed as a virtual machine (VM) running Linux and **HAProxy + KeepAlive** to provide load balanced services for the workload clusters. AKS load balances requests to the Kubernetes API server, and manages traffic to application services.

## Before you begin

- Install [AKS](kubernetes-walkthrough-powershell), and provide a range of virtual IP addresses for the load balancer during the network configuration step.
- Make sure you have enough memory and storage to create a new virtual machine and have virtual IP addresses to assign to application services.

## Configure load balancer

To configure a load balancer, use [New-AksHciCluster](/en-us/azure/aks/aksarc/reference/ps/new-akshcicluster) to provision a new cluster as shown in the following example:

```powershell
New-AksHciCluster -name mycluster -loadBalancerVmSize Standard_A4_v2
```

This example creates a new workload cluster with a load balancer deployed as a virtual machine running HAProxy to manage traffic for your applications.