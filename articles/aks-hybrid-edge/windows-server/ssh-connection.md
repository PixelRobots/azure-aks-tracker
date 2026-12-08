---
title: Connect with SSH to Azure Kubernetes Service nodes | Microsoft Learn
description: Learn how to use Secure Shell Protocol (SSH) to connect to worker nodes for maintenance and troubleshooting in AKS on Windows Server.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks-hybrid-edge/windows-server/ssh-connection
platformId: 6fbb4204-f366-c8f2-01b5-be4373459485
source_path: articles/aks-hybrid-edge/windows-server/ssh-connection.md
---

# Connect with SSH to Azure Kubernetes Service nodes

> 
> Applies to: AKS on Windows Server

You might need to access Windows or Linux worker nodes in AKS on Windows Server for maintenance, log collection, or other troubleshooting operations. For security purposes, you must create a Secure Shell Protocol (SSH) connection to access the Windows or Linux worker nodes. To use SSH, you sign in using the node's IP address.

This article describes how to create an SSH connection to access both Windows and Linux nodes.

## Use SSH to connect to Windows worker nodes

To use SSH to sign in to a Windows worker node, run `kubectl get` to obtain the IP address of your node and capture the `EXTERNAL-IP` value.

Note

You must pass the correct location to your SSH private key. The following example uses the default location of **%systemdrive%\akshci.ssh\akshci\_rsa**, but you might need to change this location if you requested a different path. To change the location, specify the `-sshPublicKey` parameter for [Set-AksHciConfig](/en-us/azure/aks/aksarc/reference/ps/set-akshciconfig).

To obtain the IP address of the Windows worker node, run the following command:

```cmd
kubectl --kubeconfig=yourkubeconfig get nodes -o wide
```

Next, run `ssh Administrator@ip` to connect to a Windows node:

```cmd
ssh -i $env:SYSTEMDRIVE\AksHci\.ssh\akshci_rsa administrator@<IP Address of the Node>
```

After you use SSH to connect to the node, you can run `net user administrator *` to update your administrator password.

## Use SSH to connect to Linux worker nodes

To use SSH to sign in to a Linux worker node, first run `kubectl get` to obtain the IP address of your node and capture the `EXTERNAL-IP` value.

Note

You must pass the correct location to your SSH private key. The following example uses the default location of **%systemdrive%\akshci.ssh\akshci\_rsa**, but you might need to change this location if you requested a different path. To change the location, specify the `-sshPublicKey` parameter for [Set-AksHciConfig](/en-us/azure/aks/aksarc/reference/ps/set-akshciconfig).

To get the IP address of the Linux worker node:

```cmd
kubectl --kubeconfig=yourkubeconfig get nodes -o wide
```

Use `ssh clouduser@ip` to connect to the Linux node:

```cmd
ssh -i $env:SYSTEMDRIVE\AksHci\.ssh\akshci_rsa clouduser@<IP Address of the Node>
```

After you use SSH to connect to the node, you can run `net user administrator *` to update your administrator password.