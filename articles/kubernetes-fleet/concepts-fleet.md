---
title: Azure Kubernetes Fleet Manager fleets and member clusters | Microsoft Learn
description: This article provides a conceptual overview of Azure Kubernetes Fleet Manager and member clusters.
canonicalUrl: https://learn.microsoft.com/en-us/azure/kubernetes-fleet/concepts-fleet
platformId: 2f4e3575-96e3-3bf9-9774-e1ac3af6180c
source_path: articles/kubernetes-fleet/concepts-fleet.md
---

# Azure Kubernetes Fleet Manager fleets and member clusters

**Applies to:** ✔️ Fleet Manager ✔️ Fleet Manager with hub cluster

This article provides a conceptual overview of fleets and member clusters in Azure Kubernetes Fleet Manager.

## What are fleets?

A fleet is a group for Kubernetes clusters that can be managed via a single Fleet Manager resource.

A Fleet Manager, depending on the selected configuration, supports safe multi-cluster updates (Kubernetes and node images), Kubernetes resource propagation, and multi-tenancy with Managed Fleet Namespaces.

For more information about the configuration options for Fleet Manager see [choosing an Azure Kubernetes Fleet Manager option](concepts-choosing-fleet).

## What are member clusters?

You can join [supported Kubernetes clusters](concepts-member-cluster-types) as members. Member clusters must reside in the same Microsoft Entra tenant as the Fleet Manager, but they can be in different Azure regions, resource groups, or subscriptions.

When Fleet Manager is configured with a hub cluster, a `MemberCluster` Kubernetes resource is created on the hub cluster to represent each member cluster. The API for this resource offers a dependable way for multi-cluster application placements to identify registered clusters within a fleet. It also facilitates querying a list of clusters managed by the Fleet Manager or in observing cluster statuses for placement management actions.

### Labels

When Fleet Manager is configured with a hub cluster, Member clusters can have service-defined and user-defined labels associated with them, which are used to select clusters for workload placement. When you apply a [resource placement](concepts-resource-placement), you can use label selectors to target specific member clusters based on their labels. This allows you to deploy workloads only to clusters that match certain criteria, such as region, environment, team, or other custom attributes.

By default, Fleet Manager populates these [service-defined labels](concepts-resource-placement#member-cluster-labels) on each `MemberCluster` resource on the hub cluster.

Member labels should be modified using the Azure CLI (`az fleet member update`) or REST API. They may not be modified directly on the `MemberCluster` resource on the hub cluster.

### Taints

When Fleet Manager is configured with a hub cluster, member clusters support the specification of taints, which apply to the `MemberCluster` resource on the hub cluster. Each taint object consists of the following fields:

- `key`: The key of the taint. Required and must be unique.
- `value`: The value of the taint. Optional.
- `effect`: The effect of the taint. Required. The only supported option is `NoSchedule`.

When you taint a `MemberCluster` with `NoSchedule`, the Fleet Manager scheduler knows the cluster shouldn't receive resources as part of [resource placements](concepts-resource-placement) unless the taint is tolerated. For more information, see [Use taints on member clusters and tolerations on resource placements](use-taints-tolerations).

### Tags

Fleet Manager supports tags like all other Azure services. When you configure Fleet Manager with a hub cluster, the [published tag limits for AKS clusters](../aks/use-tags#azure-tags-and-aks-clusters) apply to Fleet Manager.