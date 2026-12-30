---
title: Azure Arc-enabled Kubernetes validation - Azure Arc | Microsoft Learn
description: Describes Arc validation program for Kubernetes distributions
canonicalUrl: https://learn.microsoft.com/en-us/azure/azure-arc/kubernetes/validation-program
platformId: 3a35a10a-c85f-e80e-85fc-756c41dcdb6d
source_path: articles/azure-arc/kubernetes/validation-program.md
---

# Azure Arc-enabled Kubernetes validation - Azure Arc

The Azure Arc team works with key industry Kubernetes offering providers to validate Azure Arc-enabled Kubernetes with their Kubernetes distributions. Future major and minor versions of Kubernetes distributions released by these providers will be validated for compatibility with Azure Arc-enabled Kubernetes.

Important

Azure Arc-enabled Kubernetes works with any Kubernetes clusters that are certified by the Cloud Native Computing Foundation (CNCF), even if they are not listed on this page.

## Validated distributions

The following Microsoft-provided Kubernetes distributions and infrastructure providers successfully passed the conformance tests for Azure Arc-enabled Kubernetes:

| Distribution and infrastructure provider | Version |
| --- | --- |
| Cluster API Provider on Azure | Release version: [1.21.1](https://github.com/kubernetes-sigs/cluster-api-provider-azure/releases/tag/v1.21.1); API version v1.13.2; Kubernetes version: [v1.36.x](https://github.com/kubernetes/kubernetes/releases/) |
| AKS Enabled by Azure Arc | Release version: [AKS on Azure Local version 2602](/en-us/azure/aks/aksarc/aks-whats-new-local#release-2602); Kubernetes version: [1.33.5](https://github.com/kubernetes/kubernetes/releases/tag/v1.33.5); [1.32.9](https://github.com/kubernetes/kubernetes/releases/tag/v1.32.9); [1.31.13](https://github.com/kubernetes/kubernetes/releases/tag/v1.31.13) |
| K8s on Azure Stack Edge | Release version: Azure Stack Edge 2501 (3.3.2501.1176); Kubernetes version: [1.29.4](https://github.com/kubernetes/kubernetes/releases/tag/v1.29.4) |
| AKS Edge Essentials | Release version [1.12.269.0](https://github.com/Azure/AKS-Edge/releases); Kubernetes version [1.33.5](https://github.com/kubernetes/kubernetes/releases/tag/v1.33.5) |

The following providers and their corresponding Kubernetes distributions successfully passed the conformance tests for Azure Arc-enabled Kubernetes:

| Provider name | Distribution name | Validated versions |
| --- | --- | --- |
| SUSE Rancher | [Rancher Kubernetes Engine (RKE/RKE2)](https://docs.rke2.io/) | [v1.36.1+rke2r1](https://github.com/rancher/rke2/releases)v1.35.0+rke2r1v1.34.2+rke2r1 |
| SUSE Rancher | [K3s](https://rancher.com/products/k3s/) | [K3S version v1.36.1+k3s1](https://github.com/k3s-io/k3s/releases/tag/v1.36.1%2Bk3s1)[K3S version v1.35.0+k3s1](https://github.com/k3s-io/k3s/releases/tag/v1.35.0%2Bk3s1)[K3S version v1.34.1+k3s1](https://github.com/k3s-io/k3s/releases/tag/v1.34.1%2Bk3s1) |
| Red Hat | [OpenShift Container Platform](https://www.openshift.com/products/container-platform) | [4.22.8](https://docs.redhat.com/en/documentation/openshift_container_platform/4.22/html/release_notes/ocp-4-22-release-notes), [4.21.2](https://docs.redhat.com/en/documentation/openshift_container_platform/4.21/html/release_notes/ocp-4-21-release-notes), [4.20.8](https://docs.redhat.com/en/documentation/openshift_container_platform/4.20/html/release_notes/ocp-4-20-release-notes), |
| VMware | [Tanzu Kubernetes Grid/vSphere Kubernetes Service](https://tanzu.vmware.com/kubernetes-grid) | v1.32.7+vmware.3-fips-vkr.1v1.31.11+vmware.3-fips-vkr.1 v1.30.14+vmware.1-fips-vkr.3 |
| Canonical | [Charmed Kubernetes](https://ubuntu.com/kubernetes/charmed-k8s/docs) | [1.35](https://ubuntu.com/kubernetes/charmed-k8s/docs/1.35/components), [1.34](https://ubuntu.com/kubernetes/docs/1.34/components), [1.33](https://ubuntu.com/kubernetes/charmed-k8s/docs/1.33/components) |
| Canonical | [Microk8s](https://canonical.com/microk8s/docs/getting-started) | 1.36; 1.35; 1.34 |
| Wind River | [Wind River Cloud Platform](https://www.windriver.com/studio/operator/cloud-platform) | Wind River Cloud Platform 26.10; Upstream K8s version: 1.35.2 |

## Scenarios validated

The conformance tests run as part of the Azure Arc-enabled Kubernetes validation cover the following scenarios:

1. Connect Kubernetes clusters to Azure Arc:

    - Deploy Azure Arc-enabled Kubernetes agent Helm chart on cluster.
    - Agents send cluster metadata to Azure.
2. Configuration:

    - Create configuration on top of Azure Arc-enabled Kubernetes resource.
    - [Flux](https://docs.fluxcd.io/), needed for setting up [GitOps workflow](tutorial-use-gitops-flux2), is deployed on the cluster.
    - Flux pulls manifests and Helm charts from demo Git repo and deploys to cluster.