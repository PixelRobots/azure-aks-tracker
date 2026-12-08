---
title: Connect to Windows or Linux worker nodes with SSH | Microsoft Learn
description: Learn how to use SSH to connect to Windows or Linux worker nodes in an AKS cluster.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks-hybrid-edge/local/hyperconverged/ssh-connect-to-windows-and-linux-worker-nodes
platformId: fce22395-a7f3-e68a-0ec5-6e7bc8fdf89d
source_path: articles/aks-hybrid-edge/local/hyperconverged/ssh-connect-to-windows-and-linux-worker-nodes.md
---

# Connect to Windows or Linux worker nodes with SSH

> 
> Applies to: AKS on Azure Local

During your AKS cluster's lifecycle, you might need to directly access cluster nodes for maintenance, log collection, or troubleshooting operations. For security purposes, you must use a Secure Shell Protocol (SSH) connection to access Windows or Linux worker nodes. You sign in using the node's IP address.

This article explains how to use SSH to connect to both Windows and Linux nodes.

## Prerequisites

### **Install the Kubernetes CLI**

You can use the Kubernetes CLI, [**kubectl**](https://kubernetes.io/docs/reference/kubectl/), to connect to your Kubernetes cluster. If you use Azure Cloud Shell, **kubectl** is already installed. If you run the commands locally, you can use the Azure CLI or Azure PowerShell to install **kubectl**.

# [Azure CLI](#tab/azure-cli)
- Install **kubectl** locally using the [`az aks install-cli`](/en-us/cli/azure/aks?view=azure-cli-latest&amp;preserve-view=true#az-aks-install-cli) command:

    ```azurecli
    az aks install-cli
    ```

# [Azure PowerShell](#tab/azure-powershell)
- Install **kubectl** locally using the [`Install-AzAksCliTool`](/en-us/powershell/module/az.aks/install-azaksclitool?view=azps-14.2.0&amp;preserve-view=true) cmdlet:

    ```azurepowershell
    Install-AzAksCliTool
    ```

---

## Use SSH to connect to worker nodes

1. To access the Kubernetes cluster with the specified permissions, you must retrieve the certificate-based admin **kubeconfig** file using the [az aksarc get-credentials](/en-us/cli/azure/aksarc#az-aksarc-get-credentials) command. For more information, see [Retrieve certificate-based admin kubeconfig](retrieve-admin-kubeconfig):

    ```azurecli
    az aksarc get-credentials --resource-group $<resource_group_name> --name $<aks_cluster_name> --admin
    ```
2. Run **kubectl get** to obtain the node's IP address and capture its IP value in order to sign in to a Windows or Linux worker node using SSH:

    ```azurecli
    kubectl --kubeconfig /path/to/aks-cluster-kubeconfig get nodes -o wide
    ```
3. Run `ssh` to connect to a worker node:

    Note

    You must pass the correct location to your SSH private key. The following example uses the default location of **~/.ssh/id\_rsa**, but you might need to change this location if you requested a different path. To change the location, see [Configure SSH keys](configure-ssh-keys) to specify the `--ssh-key-value` parameter when you create an AKS cluster.

    For a Linux worker node, run the following command:

    ```azurecli
    ssh -i $env:USERPROFILE\.ssh\id_rsa clouduser@<IP address of the node>
    ```

    For a Windows worker node, run the following command:

    ```azurecli
    ssh -i $env:USERPROFILE\.ssh\id_rsa Administrator@<IP address of the node>
    ```

If you encounter SSH login issues, verify that your IP address is included in the **--ssh-auth-ip list**. To check this list, run `az aksarc show --name "$<aks_cluster_name>" --resource-group "$<resource_group_name>"` and look for `authorizedIpRanges` under `clusterVmAccessProfile`.