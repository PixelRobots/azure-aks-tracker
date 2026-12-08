---
title: Custom locations with Azure Arc-enabled Kubernetes - Azure Arc | Microsoft Learn
description: This article provides a conceptual overview of the custom locations capability of Azure Arc-enabled Kubernetes.
canonicalUrl: https://learn.microsoft.com/en-us/azure/azure-arc/kubernetes/conceptual-custom-locations
platformId: cd76be9c-3c24-6d3f-330c-b48349ab51e4
source_path: articles/azure-arc/kubernetes/conceptual-custom-locations.md
---

# Custom locations with Azure Arc-enabled Kubernetes - Azure Arc

As an extension of the Azure location construct, the *custom locations* feature provides a way for tenant administrators to use their Azure Arc-enabled Kubernetes clusters as target locations for deploying Azure services instances. Examples of Azure offerings that can be deployed on top of custom locations include databases, such as SQL Managed Instance enabled by Azure Arc.

Similar to Azure locations, end users within the tenant who have access to Custom Locations can deploy resources there using their company's private compute.

![Diagram showing the Arc platform layers.](media/conceptual-arc-platform-layers.png)

You can visualize custom locations as an abstraction layer on top of Azure Arc-enabled Kubernetes clusters, cluster connect, and cluster extensions. Custom locations create the granular [RoleBindings and ClusterRoleBindings](https://kubernetes.io/docs/reference/access-authn-authz/rbac/#rolebinding-and-clusterrolebinding) necessary for other Azure services to access the cluster. These other Azure services require cluster access to manage deployed resources.

## Architecture

When the admin [enables the custom locations feature on the cluster](custom-locations), a `ClusterRoleBinding` is created on the cluster, authorizing the Microsoft Entra application used by the custom locations resource provider. Once authorized, the custom locations resource provider can create `ClusterRoleBinding` or `RoleBinding` objects that are needed by other Azure resource providers to create custom resources on this cluster. The cluster extensions installed on the cluster determine the list of resource providers to authorize.

[![Diagram of custom locations architecture, using Arc-enabled data services as an example.](media/conceptual-custom-locations-usage.png)](media/conceptual-custom-locations-usage.png#lightbox)

*To download architecture diagrams in high resolution, visit [Jumpstart Gems](https://aka.ms/JumpstartGems_Docs).*

When the user creates a data service instance on the cluster:

1. The PUT request is sent to Azure Resource Manager.
2. The PUT request is forwarded to the Azure Arc-enabled data services resource provider.
3. The RP fetches the `kubeconfig`file associated with the Azure Arc-enabled Kubernetes cluster on which the custom location exists.
    - Custom location is referenced as `extendedLocation` in the original PUT request.
4. The Azure Arc-enabled data services resource provider uses the `kubeconfig`to communicate with the cluster to create a custom resource of the Azure Arc-enabled data services type on the namespace mapped to the custom location.
    - The Azure Arc-enabled data services operator was deployed via cluster extension creation before the custom location existed.
5. The Azure Arc-enabled data services operator reads the new custom resource created on the cluster and creates the data controller, translating into realization of the desired state on the cluster.