---
title: Upgrade the Windows Server version on your node pools | Microsoft Learn
description: Learn how to upgrade the Windows Server version on your node pools in AKS Hybrid and Edge.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks-hybrid-edge/local/hyperconverged/howto-upgrade-windows-os
platformId: 395ddd5b-c6f1-5516-98cb-777abf443d43
source_path: articles/aks-hybrid-edge/local/hyperconverged/howto-upgrade-windows-os.md
---

# Upgrade the Windows Server version on your node pools

> 
> Applies to: AKS on Azure Local

This article describes the steps to upgrade the OS version for Windows workloads on AKS. While this example focuses on the upgrade from Windows Server 2019 to Windows Server 2022, you can follow the same process to upgrade from any Windows Server version to another version.

## Windows Server OS version support

When a new version of the Windows Server operating system is released, AKS is committed to supporting it, and recommends that you upgrade to the latest version to take advantage of its fixes, improvements, and new functionality.

Important

Windows Server 2019 node pools are deprecated and no longer supported.

AKS supports Windows Server 2022 node pools until support for Windows Server 2025 node pools becomes available alongside Kubernetes 1.35. Upgrade when support for Windows Server 2025 is released; this article will be updated with specific guidance at that time. Windows security patches and OS-level bug fixes follow the [Windows Server servicing and support lifecycle](/en-us/windows-server/get-started/windows-server-release-info), not the AKS support timeline.

## Before you begin

- Update the FROM statement in your Dockerfile to the new OS version.
- Check your application and verify the container app works on the new OS version.
- Deploy the verified containerized application on AKS in a development or testing environment.
- Take note of the new image name or tag for use in this article.
- Ensure that the [Windows node pool feature is enabled](howto-enable-windows-node-pools) on your AKS cluster.

## Add a new Windows-based node pool to an existing cluster

Select the right OS SKU and create a new [Windows-based node pool](howto-create-windows-node-pools) on your AKS cluster.

### gMSA authentication isn't supported for Windows node pools on Azure Local 23H2 and 24H2

[Group Managed Service Account (gMSA)](/en-us/windows-server/identity/ad-ds/manage/group-managed-service-accounts/group-managed-service-accounts/group-managed-service-accounts-overview) authentication for Windows node pools isn't supported on AKS on Azure Local 23H2 and 24H2 or Windows node pools that require gMSA-based authentication for Active Directory access.

The gMSA components are preinstalled on Windows node pools, but the configuration path to set up gMSA authentication isn't available through CLI commands, APIs, or other management tools. Customers who follow standard Kubernetes documentation for Windows containers and create a credential spec receive anonymous sign-in failures because the required `HostAccountConfig` configuration isn't supported.

For example, after deploying a Windows container workload that requires gMSA-based authentication (Kerberos or NTLM), pods fail to authenticate against Active Directory. Applications receive `NT AUTHORITY\ANONYMOUS LOGON` errors for all Kerberos and NTLM authentication calls from the container.

An option to resolve this limitation is to move workloads to a platform that supports gMSA for Windows nodes, like Azure Kubernetes Service (AKS). For more information, see how to [enable gMSA for Windows Server nodes on an Azure Kubernetes Service (AKS) cluster](/en-us/azure/aks/use-group-managed-service-accounts).

## Update the application YAML to use the new OS SKU

A node selector is the most common and recommended option for placement of Windows pods on Windows nodes.

1. Update the `nodeSelector` field in your application's deployment YAML to match the label of the new Windows node pool.

    ```yaml
    nodeSelector:
      "kubernetes.azure.com/os-sku": Windows2022
    ```

    This enforces the placement of the pod on a Windows node that's running the latest OS version.
2. Once you update the `nodeSelector` in the YAML file, you also need to update the container image you want to use. You can get this information from the previous step in which you created a new version of the containerized application by changing the FROM statement on your Dockerfile.

    Note

    You should use the same YAML file you used to initially deploy the application. This ensures that no other configuration changes besides the nodeSelector and container image.

## Apply the updated YAML file to the existing workload

1. View the nodes on your cluster using the `kubectl get nodes` command:

    ```bash
    kubectl get nodes -o wide
    ```

    This command shows all the nodes on your cluster, including the new node pool you created and the existing node pools.
2. Apply the updated YAML file to the existing workload using the `kubectl apply` command, and specify the name of the YAML file:

    ```bash
    kubectl apply -f <filename>
    ```

    At this point, AKS starts the process of terminating the existing pods and deploying new pods to the Windows Server 2022 nodes.
3. Check the status of the deployment using the `kubectl get pods` command.

    ```bash
    kubectl get pods -o wide
    ```

You should now see the pods running on the new Windows node pool you created. You can now delete the old Windows node pool that's running on the older Windows SKU.