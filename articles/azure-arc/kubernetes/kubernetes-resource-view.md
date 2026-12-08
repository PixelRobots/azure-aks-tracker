---
title: Access Kubernetes resources from Azure portal - Azure Arc | Microsoft Learn
description: Learn how to interact with Kubernetes resources to manage an Azure Arc-enabled Kubernetes cluster from the Azure portal.
canonicalUrl: https://learn.microsoft.com/en-us/azure/azure-arc/kubernetes/kubernetes-resource-view
platformId: 7b4a3087-04a9-c169-4878-2ff1f4c47fc3
source_path: articles/azure-arc/kubernetes/kubernetes-resource-view.md
---

# Access Kubernetes resources from Azure portal - Azure Arc

The Azure portal includes a Kubernetes resource view for easy access to the Kubernetes resources in your Azure Arc-enabled Kubernetes cluster. Viewing Kubernetes resources from the Azure portal reduces context switching between the Azure portal and the `kubectl` command-line tool, streamlining the experience for viewing and editing your Kubernetes resources. The resource viewer currently includes multiple resource types, including deployments, pods, and replica sets.

## Prerequisites

- An existing Kubernetes cluster [connected](quickstart-connect-cluster) to Azure as an Azure Arc-enabled Kubernetes resource.
- An account that can authenticate to the cluster and access the resources in the portal:

    - If using [Azure role-based access control (Azure RBAC)](azure-rbac), ensure that the Microsoft Entra account has a role that lets it authenticate to the cluster, such as [Azure Arc Kubernetes Reader](/en-us/azure/role-based-access-control/built-in-roles):

    ```azurecli
    az role assignment create --role "Azure Arc Kubernetes Reader" --assignee $AAD_ENTITY_OBJECT_ID --scope $ARM_ID_CLUSTER
    ```

    - If using [cluster connect with service account token authentication](cluster-connect#service-account-token-authentication-option), ensure that the account uses a Kubernetes cluster role that can authenticate to the cluster, such as `cluster-admin`:

    ```console
    kubectl create clusterrolebinding demo-user-binding --clusterrole cluster-admin --user=$AAD_ENTITY_OBJECT_ID`
    ```

    The same account must have an Azure role such as [Azure Arc Kubernetes Reader](/en-us/azure/role-based-access-control/built-in-roles) in order to authenticate to the Azure portal and view Arc-enabled cluster resources.

## View Kubernetes resources

To see the Kubernetes resources, navigate to your cluster in the Azure portal. In the service menu, expand **Kubernetes resources (preview)**. Within this section, there are several options to view information:

- **Namespaces**: The namespaces of your cluster. The filter at the top of the namespace list provides a quick way to filter and display your namespace resources.
- **Workloads**: Information about deployments, pods, replica sets, stateful sets, daemon sets, jobs, and cron jobs deployed to your cluster.
- **Services and ingresses**: Your cluster's service and ingress resources.
- **Storage**: Your Azure storage classes and persistent volume information.
- **Configuration**: Your cluster's config maps and secrets.

[![Screenshot of Kubernetes workloads information in the Azure portal.](media/kubernetes-resource-view/workloads.png)](media/kubernetes-resource-view/workloads.png#lightbox)

## Edit YAML

The Kubernetes resource view also includes a YAML editor. A built-in YAML editor means you can update Kubernetes objects from within the portal and apply changes immediately.

Warning

The Azure portal Kubernetes management capabilities and the YAML editor are built for learning and flighting new deployments in a development and test setting. Performing direct production changes by editing the YAML isn't recommended. For production environments, consider using [GitOps to apply configurations](tutorial-use-gitops-flux2).

After you edit the YAML, select **Review + save**, confirm the changes, and then save again.

![Screenshot showing the YAML editor for Kubernetes objects displayed in the Azure portal.](media/kubernetes-resource-view/yaml-editor.png)