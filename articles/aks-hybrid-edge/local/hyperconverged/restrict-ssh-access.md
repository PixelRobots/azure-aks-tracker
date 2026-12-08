---
title: Restrict SSH access to virtual machines in AKS Hybrid and Edge on Azure Local | Microsoft Learn
description: Learn how to restrict SSH access in AKS Hybrid and Edge on Azure Local.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks-hybrid-edge/local/hyperconverged/restrict-ssh-access
platformId: 21dc738f-8e1f-c715-9ad3-6bfe012e4a3f
source_path: articles/aks-hybrid-edge/local/hyperconverged/restrict-ssh-access.md
---

# Restrict SSH access to virtual machines in AKS Hybrid and Edge on Azure Local

> 
> Applies to: AKS on Azure Local

This article describes a new security feature in AKS that restricts Secure Shell Protocol (SSH) access to underlying virtual machines (VMs). The feature limits access to only certain IP addresses, and restricts the set of commands that you can run over SSH.

## Overview

Currently, anyone with administrator access to AKS Hybrid and Edge has access to VMs through SSH on any machine. In some scenarios, you might want to limit that access, because unlimited access makes it difficult to pass compliance.

Note

Currently, this capability is available only for a new installation of AKS, and not for upgrades. Only a new installation of AKS can pass the restricted IPs and restrict the commands that run over SSH.

## Enable SSH restrictions

The following command limits the set of hosts that can be authorized to be SSH clients. You can only run the SSH commands on those hosts, and the set of commands that you can run is restricted. The hosts are designed either via IP addresses or via CIDR ranges:

```azurecli
az aksarc create --ssh-authorized-ip-ranges CIDR format
```

The CIDR format is `0.0.0.0/32`.

This command does two things: it limits the scope of the command, and it also limits the hosts from which this command can be run.