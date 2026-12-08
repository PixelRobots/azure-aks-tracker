---
title: Overview of Azure Kubernetes Fleet Manager | Microsoft Learn
description: Overview of Azure Kubernetes Fleet Manager which enables at-scale management of hundreds of Kubernetes clusters.
canonicalUrl: https://learn.microsoft.com/en-us/azure/kubernetes-fleet/overview
platformId: dc2be365-9c28-fdc1-d5c7-168db2c1e0ed
source_path: articles/kubernetes-fleet/overview.md
---

# Overview of Azure Kubernetes Fleet Manager

Azure Kubernetes Fleet Manager enables at-scale management of multiple [supported Kubernetes clusters](concepts-member-cluster-types). Fleet Manager provides platform administrators with access to automated safe multi-cluster updates, intelligent Kubernetes resource placement, and a centralized location to access monitoring data for their clusters.

[![A screenshot of the Azure Kubernetes Fleet Manager overview page in the Azure portal. The overview shows there are five Kubernetes clusters running different Kubernetes versions. There are 125 total update runs with 55 failures and 70 successes. Across the five Kubernetes clusters there is a spread of node images.](media/overview/fleet-manager-portal-overview.png)](media/overview/fleet-manager-portal-overview.png#lightbox)

Fleet Manager supports the following scenarios:

- Join AKS clusters across regions and subscriptions, as well as Arc-enabled Kubernetes clusters across clouds and on-premises as member clusters. Read [Azure Kubernetes Fleet Manager member cluster types](concepts-member-cluster-types) to understand more.
- Safely and consistently apply Kubernetes version and node image upgrades across multiple clusters with [update runs](concepts-update-orchestration), attaching reusable update strategies to control the order and timing of cluster updates.
- Include optional [manual or automated approvals](update-strategies-gates-approvals) for update groups and stages to provide more fine-grained control over when updates are applied.
- Automatically trigger version upgrades when new Kubernetes or node image versions are published by defining one or more [auto-upgrade profile](concepts-update-orchestration#auto-upgrade-profiles-overview).
- Deploy a hub cluster to enable rollouts of Kubernetes resources across member clusters based on cluster labels and properties using [cluster resource placement](concepts-resource-placement) and [namespace-scoped resource placement](concepts-namespace-scoped-resource-propagation).
- Stage Kubernetes resources from Git repositories to Fleet Manager's hub cluster using [GitOps extensions](howto-gitops-fleet-flux) (preview).
- Use [Managed Fleet Namespaces](concepts-fleet-managed-namespace) to grant application teams access to a namespace across multiple clusters. Enforce resource quotas, network policies, and assign user access at the namespace level across multiple clusters.
- Simplify creating globally available services by configuring [cross-cluster networking](concepts-cross-cluster-networking) for your member clusters.
- Load balance incoming public traffic across service endpoints on multiple AKS clusters using [DNS-based load balancing](concepts-dns-load-balancing) (preview).
- Configure workload identity once for multiple member clusters using [identity binding profiles](concepts-fleet-identity-binding) (preview).