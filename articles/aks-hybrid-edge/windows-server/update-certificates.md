---
title: Update certificates in AKS on Windows Server | Microsoft Learn
description: Learn how to update certificates in AKS on Windows Server.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks-hybrid-edge/windows-server/update-certificates
platformId: c25ffa00-c430-85b0-3743-a72f6f09d904
source_path: articles/aks-hybrid-edge/windows-server/update-certificates.md
---

# Update certificates in AKS on Windows Server

> 
> Applies to: AKS on Windows Server

AKS certificate management covers two layers of the stack. First, the infrastructure layer brings up AKS clusters on Windows Server nodes. This is referred to as the *MOC* (Microsoft On-premises Cloud) layer. The second layer is the AKS Kubernetes layer. This includes the Kubernetes infrastructure certificates auto-provisioned as part of the cluster bootstrapping.

The behavior of the certificates at the MOC layer and AKS Kubernetes layer has a few differences depending on two factors: cluster shutdown and cluster updates.

## Certificate renewal dependencies on cluster shutdown

| Shutdown | MOC certificates | AKS on Windows Server Kubernetes certificates |
| --- | --- | --- |
| Shutdown less than 30 days | Not impacted | Impacted |
| Shutdown more than 30 days | Impacted | Impacted |

## Certificate renewal dependencies on cluster renewal

| Cluster | MOC certificates | AKS on Windows Server Kubernetes certificates |
| --- | --- | --- |
| Cluster updated within 90 days | Not impacted | Not impacted |
| Cluster not updated within 90 days | Not impacted | Not impacted |

## Commands for fixing certificates

| Cluster | MOC certificates | AKS on Windows Server Kubernetes control plane certificates |
| --- | --- | --- |
| Management cluster | [`Update-AksHciCertificates`](/en-us/azure/aks/aksarc/reference/ps/update-akshcicertificates) | N/A |
| Target cluster | [`Update-AksHciClusterCertificates -name -fixCloudCredentials`](/en-us/azure/aks/aksarc/reference/ps/update-akshciclustercertificates) | [`Update-AksHciClusterCertificates -name -fixKubeletCredentials`](/en-us/azure/aks/aksarc/reference/ps/update-akshciclustercertificates) |
| Load balancer | [`Update-AksHciClusterCertificates -name -patchLoadBalancer -fixCloudCredentials`](/en-us/azure/aks/aksarc/reference/ps/update-akshciclustercertificates) |  |

## When both MOC and AKS Kubernetes certificates are impacted

When the cluster has been shut down for more than 30 days, run the following commands in the following sequence:

1. `Update-AksHciCertificates` (to fix management cluster certificates).
2. `Update-AksHciClusterCertificates –fixkubeletcredentials` (to fix target cluster control plane certificates).
3. `Update-AksHciClusterCertificates –fixcloudcredentials` (to fix target cluster MOC certificates).