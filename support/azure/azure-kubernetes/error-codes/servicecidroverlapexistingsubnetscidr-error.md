---
title: Troubleshoot ServiceCidrOverlapExistingSubnetsCidr error code during an AKS cluster upgrade - Azure | Microsoft Learn
description: Learn how to resolve the ServiceCidrOverlapExistingSubnetsCidr error when upgrading an AKS cluster. Follow these steps to fix the CIDR overlap.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/error-codes/servicecidroverlapexistingsubnetscidr-error
platformId: d89443f0-a966-68f0-b420-c908fd2c366c
source_path: support/azure/azure-kubernetes/error-codes/servicecidroverlapexistingsubnetscidr-error.md
---

# Troubleshoot ServiceCidrOverlapExistingSubnetsCidr error code during an AKS cluster upgrade - Azure

## Summary

This article explains how to resolve the "ServiceCidrOverlapExistingSubnetsCidr" error that can occur when you [upgrade an Azure Kubernetes Service (AKS) cluster](/en-us/azure/aks/upgrade-aks-cluster). Use these solutions to fix the service Classless Inter-Domain Routing (CIDR) and subnet overlap so that your upgrade can finish.

## Symptoms

An AKS cluster upgrade operation fails and displays the following error message.

> 
> (ServiceCidrOverlapExistingSubnetsCidr) The specified service CIDR &lt;service-cidr-1&gt; is conflicted with an existing subnet CIDR &lt;subnet-cidr-2&gt; Code: ServiceCidrOverlapExistingSubnetsCidr Message: The specified service CIDR &lt;service-cidr-1&gt; is conflicted with an existing subnet CIDR &lt;subnet-cidr-2&gt; Target: networkProfile.serviceCIDR

## Cause

The service address range of a cluster is the set of virtual IP addresses that Kubernetes assigns to internal services in the cluster. You define this range when you create the cluster. The range shouldn't overlap with the cluster's virtual network or any other network that you can route from the cluster. For more information, see [Deployment parameters](/en-us/azure/aks/azure-cni-overview#deployment-parameters).

Before AKS starts an upgrade operation, it checks the cluster's virtual network for any existing subnet Classless Inter-Domain Routing (CIDR) address spaces that overlap with the cluster's service CIDR. If the check finds any subnet overlap, the operation generates the "ServiceCidrOverlapExistingSubnetsCidr" error.

To resolve this issue, use one of the following solutions.

Before applying the solutions, use Azure PowerShell to run the following discovery commands.

```azurepowershell

az aks show \
  --resource-group <resource-group> \
  --name <cluster-name> \
  --query "{serviceCIDR:networkProfile.serviceCidr,subnets:agentPoolProfiles[].vnetSubnetId}" \
  --output json

  az network vnet subnet list \
  --resource-group <vnet-resource-group> \
  --vnet-name <vnet-name> \
  --query "[].{name:name,addressPrefix:addressPrefix,addressPrefixes:addressPrefixes}" \
  --output table

```

Confirm any overlap while considering the following:

- Clarify whether AKS validates only subnets in the cluster virtual network or also peered and routable networks.
- Cover multiple node pools and virtual networks with multiple address spaces.
- Verify that a subnet has no connected resources before deletion.
- Explain that changing a subnet prefix can require removing or migrating attached resources.
- Add migration considerations for workloads, persistent data, identities, Domain Name System (DNS), ingress, and downtime before recommending redeployment.

## Solution 1: Remove the overlapping subnet

Note

Use this solution if no resources are attached to the subnet.

Follow these steps to remove the overlapping subnet:

1. Delete the subnet. To delete the subnet, follow the steps in [Delete a subnet](/en-us/azure/virtual-network/virtual-network-manage-subnet#delete-a-subnet).
2. Retry the AKS cluster upgrade operation.

## Solution 2: Adjust the overlapping subnet address range

Note

Use this solution if it's acceptable to change the subnet's address range.

Follow these steps to adjust the overlapping subnet address range:

1. Change the subnet's address range. To change the address range, follow the steps in [Change subnet settings](/en-us/azure/virtual-network/virtual-network-manage-subnet#change-subnet-settings).
2. Retry the AKS cluster upgrade operation.

## Solution 3: Redeploy the cluster with a different service CIDR

Note

Use this solution if it's not acceptable or not possible to remove the overlapping subnet or adjust its configuration. You can't change the cluster's service CIDR after cluster creation.

Review the [deployment parameters](/en-us/azure/aks/azure-cni-overview#deployment-parameters) and redeploy your cluster by using a different service CIDR.

Use Azure PowerShell to validate the post-change configuration.

Run the following commands.

```azurepowershell

az aks upgrade \
  --resource-group <resource-group> \
  --name <cluster-name> \
  --kubernetes-version <version>

kubectl get nodes
kubectl get pods --all-namespaces
kubectl get services --all-namespaces

```