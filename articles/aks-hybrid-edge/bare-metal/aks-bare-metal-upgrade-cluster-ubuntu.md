---
title: Upgrade AKS on Bare Metal on Ubuntu (Preview) | Microsoft Learn
description: Check available Kubernetes patch versions and upgrade an AKS on bare metal cluster on Ubuntu by using Azure CLI.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks-hybrid-edge/bare-metal/aks-bare-metal-upgrade-cluster-ubuntu
platformId: c5dd5464-07f3-b694-7d92-c1b5ef58b042
source_path: articles/aks-hybrid-edge/bare-metal/aks-bare-metal-upgrade-cluster-ubuntu.md
---

# Upgrade AKS on Bare Metal on Ubuntu (Preview)

Important

AKS preview features are available on a self-service, opt-in basis. Previews are provided "as is" and "as available," and they're excluded from the service-level agreements and limited warranty. AKS previews are partially covered by customer support on a best-effort basis. As such, these features aren't meant for production use. For more information, see the following support articles:

- [AKS support policies](/en-us/azure/aks/support-policies)
- [Azure support FAQ](/en-us/azure/aks/faq)

AKS on bare metal supports Kubernetes patch-version upgrades during the Ubuntu public preview. Minor-version upgrades and downgrades aren't supported.

Because the preview uses a single-node cluster, workloads are temporarily unavailable during an upgrade. Schedule the upgrade during a maintenance window and back up important workload data.

## Prerequisites

- An AKS on bare metal cluster on Ubuntu in a `Succeeded` state.
- The public-preview version of the `aksarc` Azure CLI extension.
- A healthy Azure Arc connection from the Ubuntu host.

Update the public extension before you begin:

```azurecli
az extension add --name aksarc --upgrade --allow-preview true
```

## Check available upgrades

The versions supported for new deployments don't necessarily represent valid upgrade paths for an existing cluster. For deployment versions, see [Supported Kubernetes versions](aks-bare-metal-create-cluster-ubuntu-cli#supported-kubernetes-versions).

List the patch versions available for your cluster:

```azurecli
az aksarc get-upgrades \
  --resource-group <resource-group> \
  --name <cluster-name> \
  --output table
```

## Upgrade the cluster

Upgrade to an available patch version:

```azurecli
az aksarc upgrade \
  --resource-group <resource-group> \
  --name <cluster-name> \
  --kubernetes-version <kubernetes-version>
```

## Verify the upgrade

Check the Kubernetes version that Azure reports:

```azurecli
az aksarc show \
  --resource-group <resource-group> \
  --name <cluster-name> \
  --query properties.kubernetesVersion \
  --output tsv
```

Connect to the cluster and verify the node version:

```bash
kubectl get nodes
```