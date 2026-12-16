---
title: AKS service permissions reference - Azure Kubernetes Service | Microsoft Learn
description: Reference for the Azure permissions required by the identity creating an AKS cluster, the cluster identity at runtime, and AKS node access.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks/aks-service-permissions
platformId: 59b93a2c-45d9-4808-3d58-d7f70e249088
source_path: articles/aks/aks-service-permissions.md
---

# AKS service permissions reference - Azure Kubernetes Service

When creating a cluster, AKS generates or modifies resources it needs (like VMs and NICs) to create and run the cluster on behalf of the user. This identity is distinct from the cluster's identity permission, which is created during cluster creation.

For the built-in roles used to grant these permissions, see [Azure built-in roles for Containers](/en-us/azure/role-based-access-control/built-in-roles#containers). For a worked example of granting a service principal the permissions needed for a custom virtual network, see [Use a service principal with AKS](kubernetes-service-principal). For an orientation across the four AKS identity scenarios, see [Access and identity options for AKS](concepts-identity).

## Identity creating and operating the cluster permissions

The following permissions are needed by the identity creating and operating the cluster.

| Permission | Reason |
| --- | --- |
| `Microsoft.Compute/diskEncryptionSets/read` | Required to read disk encryption set ID. |
| `Microsoft.Compute/proximityPlacementGroups/write` | Required for updating proximity placement groups. |
| `Microsoft.Network/applicationGateways/read``Microsoft.Network/applicationGateways/write``Microsoft.Network/virtualNetworks/subnets/join/action` | Required to configure application gateways and join the subnet. |
| `Microsoft.Network/virtualNetworks/subnets/join/action` | Required to configure the Network Security Group for the subnet when using a custom VNET. |
| `Microsoft.Network/publicIPAddresses/join/action``Microsoft.Network/publicIPPrefixes/join/action` | Required to configure the outbound public IPs on the Standard Load Balancer. |
| `Microsoft.OperationalInsights/workspaces/sharedKeys/action``Microsoft.OperationalInsights/workspaces/read``Microsoft.OperationsManagement/solutions/write``Microsoft.OperationsManagement/solutions/read``Microsoft.ManagedIdentity/userAssignedIdentities/assign/action` | Required to create and update Log Analytics workspaces and Azure monitoring for containers. See Linked workspace permissions. |
| `Microsoft.Network/virtualNetworks/joinLoadBalancer/action` | Required to configure the IP-based Load Balancer Backend Pools. |

### Linked workspace permissions

Azure Resource Manager (ARM) checks for `Microsoft.OperationalInsights/workspaces/sharedKeys/action` when an AKS managed-cluster create or update request includes a Log Analytics workspace reference in one of these profiles:

- Container Insights: the `addonProfiles.omsagent` add-on profile.
- Defender for Containers: the `securityProfile.defender` security profile.
- Legacy Defender configuration: the `securityProfile.azureDefender` security profile.

This requirement also applies to Kubernetes-version upgrades submitted as managed-cluster create-or-update requests that include these workspace references, even when the workspace reference is unchanged. These requests are authorized through `Microsoft.ContainerService/managedClusters/write`.

Assign an appropriate role containing `Microsoft.OperationalInsights/workspaces/sharedKeys/action` to the user, service principal, or managed identity submitting the request. Use the specific linked Log Analytics workspace as the recommended least-privilege scope. An applicable role assignment inherited from a parent scope can also satisfy the check. Permissions granted only on the AKS cluster don't grant access to the linked workspace.

`Microsoft.OperationalInsights/workspaces/sharedKeys/read` alone isn't sufficient. This requirement applies to the identity submitting the request, not the cluster or kubelet identity. The other permissions in the preceding table still apply as relevant to your configuration.

If the linked-workspace authorization check fails, ARM can return `403 LinkedAuthorizationFailed` before AKS begins processing the operation.

#### Example: grant access at workspace scope

The following Bash example creates a custom role containing only `Microsoft.OperationalInsights/workspaces/sharedKeys/action` and assigns it at the linked workspace's resource scope. It supplements the caller's existing AKS and workspace permissions; it isn't a complete AKS operator role.

Ask your identity or security administrator to approve the grant and run the example if you don't have the required Azure RBAC permissions. Creating this custom role requires `Microsoft.Authorization/roleDefinitions/write` on the workspace's resource group, and assigning it requires `Microsoft.Authorization/roleAssignments/write` on the workspace or an inherited parent scope. Kubernetes cluster-admin access alone doesn't grant these permissions. For more information, see [Create custom roles using Azure CLI](/en-us/azure/role-based-access-control/custom-roles-cli) and [Assign Azure roles using Azure CLI](/en-us/azure/role-based-access-control/role-assignments-cli).

Before running the commands, sign in to Azure CLI in the workspace's tenant and replace the placeholders:

- Use the workspace identified in the `LinkedAuthorizationFailed` error or the cluster's monitoring configuration. Its subscription and resource group can differ from those of the AKS cluster.
- Set `callerObjectId` to the Microsoft Entra object ID of the identity submitting the AKS create, update, or upgrade request, not the administrator making this role assignment. For a service principal, use its object ID, not its application (client) ID. For a managed identity, use its principal ID.
- Set `callerPrincipalType` to `User` for a user or `ServicePrincipal` for a service principal or managed identity.
- Choose a custom role name that is unique in your tenant. If an approved role already contains this action and is available for assignment to the workspace, set `roleId` to its ID and skip `az role definition create`.

```azurecli
set -e

workspaceSubscriptionId="<workspace-subscription-id>"
workspaceResourceGroup="<workspace-resource-group>"
workspaceName="<workspace-name>"
callerObjectId="<aks-request-caller-object-id>"
callerPrincipalType="User"
roleName="AKS Linked Workspace Shared Key Access"

workspaceId="/subscriptions/$workspaceSubscriptionId/resourceGroups/$workspaceResourceGroup/providers/Microsoft.OperationalInsights/workspaces/$workspaceName"

roleId=$(az role definition create \
  --subscription "$workspaceSubscriptionId" \
  --role-definition "{
    \"Name\": \"$roleName\",
    \"Description\": \"Access shared keys for an AKS-linked Log Analytics workspace.\",
    \"Actions\": [\"Microsoft.OperationalInsights/workspaces/sharedKeys/action\"],
    \"NotActions\": [],
    \"AssignableScopes\": [\"/subscriptions/$workspaceSubscriptionId/resourceGroups/$workspaceResourceGroup\"]
  }" \
  --query name --output tsv)

az role assignment create \
  --subscription "$workspaceSubscriptionId" \
  --assignee-object-id "$callerObjectId" \
  --assignee-principal-type "$callerPrincipalType" \
  --role "$roleId" \
  --scope "$workspaceId" \
  --query "{principalId:principalId, roleDefinitionId:roleDefinitionId, scope:scope}" \
  --output json
```

`AssignableScopes` makes the role available within the workspace's resource group; it doesn't grant access to that resource group. The role assignment's `--scope "$workspaceId"` limits this grant to the single workspace. Check that the returned `principalId` and `scope` match the intended AKS caller and workspace.

This permission allows access to workspace keys, so grant it only to an approved identity. Role definitions and assignments can take time to propagate. If the new role isn't immediately available, retry the assignment after propagation, then retry the AKS operation.

## AKS cluster identity permissions

The following permissions are used by the AKS cluster identity, which is created and associated with the AKS cluster. Each permission is used for the reasons below:

| Permission | Reason |
| --- | --- |
| `Microsoft.ContainerService/managedClusters/*` | Required for creating users and operating the cluster |
| `Microsoft.Network/loadBalancers/delete``Microsoft.Network/loadBalancers/read``Microsoft.Network/loadBalancers/write` | Required to configure the load balancer for a LoadBalancer service. |
| `Microsoft.Network/publicIPAddresses/delete``Microsoft.Network/publicIPAddresses/read``Microsoft.Network/publicIPAddresses/write` | Required to find and configure public IPs for a LoadBalancer service. |
| `Microsoft.Network/publicIPAddresses/join/action` | Required for configuring public IPs for a LoadBalancer service. |
| `Microsoft.Network/networkSecurityGroups/read``Microsoft.Network/networkSecurityGroups/write` | Required to create or delete security rules for a LoadBalancer service. |
| `Microsoft.Compute/disks/delete``Microsoft.Compute/disks/read``Microsoft.Compute/disks/write``Microsoft.Compute/locations/DiskOperations/read` | Required to configure AzureDisks. |
| `Microsoft.Storage/storageAccounts/delete``Microsoft.Storage/storageAccounts/listKeys/action``Microsoft.Storage/storageAccounts/read``Microsoft.Storage/storageAccounts/write``Microsoft.Storage/operations/read` | Required to configure storage accounts for AzureFile or AzureDisk. |
| `Microsoft.Network/routeTables/read``Microsoft.Network/routeTables/routes/delete``Microsoft.Network/routeTables/routes/read``Microsoft.Network/routeTables/routes/write``Microsoft.Network/routeTables/write` | Required to configure route tables and routes for nodes. |
| `Microsoft.Compute/virtualMachines/read` | Required to find information for virtual machines in a VMAS, such as zones, fault domain, size, and data disks. |
| `Microsoft.Compute/virtualMachines/write` | Required to attach AzureDisks to a virtual machine in a VMAS. |
| `Microsoft.Compute/virtualMachineScaleSets/read``Microsoft.Compute/virtualMachineScaleSets/virtualMachines/read``Microsoft.Compute/virtualMachineScaleSets/virtualmachines/instanceView/read` | Required to find information for virtual machines in a virtual machine scale set, such as zones, fault domain, size, and data disks. |
| `Microsoft.Network/networkInterfaces/write` | Required to add a virtual machine in a VMAS to a load balancer backend address pool. |
| `Microsoft.Compute/virtualMachineScaleSets/write` | Required to add a virtual machine scale set to a load balancer backend address pools and scale out nodes in a virtual machine scale set. |
| `Microsoft.Compute/virtualMachineScaleSets/delete` | Required to delete a virtual machine scale set to a load balancer backend address pools and scale down nodes in a virtual machine scale set. |
| `Microsoft.Compute/virtualMachineScaleSets/virtualmachines/write` | Required to attach AzureDisks and add a virtual machine from a virtual machine scale set to the load balancer. |
| `Microsoft.Network/networkInterfaces/read` | Required to search internal IPs and load balancer backend address pools for virtual machines in a VMAS. |
| `Microsoft.Compute/virtualMachineScaleSets/virtualMachines/networkInterfaces/read` | Required to search internal IPs and load balancer backend address pools for a virtual machine in a virtual machine scale set. |
| `Microsoft.Compute/virtualMachineScaleSets/virtualMachines/networkInterfaces/ipconfigurations/publicipaddresses/read` | Required to find public IPs for a virtual machine in a virtual machine scale set. |
| `Microsoft.Network/virtualNetworks/read``Microsoft.Network/virtualNetworks/subnets/read` | Required to verify if a subnet exists for the internal load balancer in another resource group. |
| `Microsoft.Compute/snapshots/delete``Microsoft.Compute/snapshots/read``Microsoft.Compute/snapshots/write` | Required to configure snapshots for AzureDisk. |
| `Microsoft.Compute/locations/vmSizes/read``Microsoft.Compute/locations/operations/read` | Required to find virtual machine sizes for finding AzureDisk volume limits. |

## Additional AKS cluster identity permissions

When creating a cluster with specific attributes, you will need the following additional permissions for the cluster identity. Since these permissions are not automatically assigned, you must add them to the cluster identity after it's created.

| Permission | Reason |
| --- | --- |
| `Microsoft.Network/networkSecurityGroups/write``Microsoft.Network/networkSecurityGroups/read` | Required if using a network security group in another resource group. Required to configure security rules for a LoadBalancer service. |
| `Microsoft.Network/virtualNetworks/subnets/read``Microsoft.Network/virtualNetworks/subnets/join/action` | Required if using a subnet in another resource group such as a custom VNET. |
| `Microsoft.Network/routeTables/routes/read``Microsoft.Network/routeTables/routes/write` | Required if using a subnet associated with a route table in another resource group such as a custom VNET with a custom route table. Required to verify if a subnet already exists for the subnet in the other resource group. |
| `Microsoft.Network/virtualNetworks/subnets/read` | Required if using an internal load balancer in another resource group. Required to verify if a subnet already exists for the internal load balancer in the resource group. |
| `Microsoft.Network/privatednszones/*` | Required if using a private DNS zone in another resource group such as a custom privateDNSZone. |

## AKS node mapped identity

The kubelet managed identity assigned to AKS nodes is used to pull images from Azure Container Registry. The required data actions depend on the registry's [role assignment permissions mode](/en-us/azure/container-registry/container-registry-rbac-built-in-roles-overview).

### Registries configured with "RBAC Registry Permissions"

| Permission | Reason |
| --- | --- |
| `Microsoft.ContainerRegistry/registries/pull/read` | Required to pull container images from Azure Container Registry. Granted by the [`AcrPull`](/en-us/azure/role-based-access-control/built-in-roles/containers#acrpull) built-in role. |

### Registries configured with "RBAC Registry + ABAC Repository Permissions"

ABAC-enabled mode is becoming the default for new Azure Container Registries. In this mode, the legacy `AcrPull` role isn't honored and you must grant the equivalent ABAC-enabled role permissions to the kubelet identity. For more information, see [Azure ABAC repository permissions in Azure Container Registry](/en-us/azure/container-registry/container-registry-rbac-abac-repository-permissions).

| Permission | Reason |
| --- | --- |
| `Microsoft.ContainerRegistry/registries/repositories/content/read``Microsoft.ContainerRegistry/registries/repositories/metadata/read` | Required to pull container images and read image tags and metadata from repositories. Granted by the [`Container Registry Repository Reader`](/en-us/azure/container-registry/container-registry-rbac-built-in-roles-directory-reference#container-registry-repository-reader) built-in role, which can be optionally scoped to specific repositories using ABAC conditions. |
| `Microsoft.ContainerRegistry/registries/catalog/repositories/read` | Required only if the kubelet identity needs to list all repositories in the registry. Granted by the [`Container Registry Repository Catalog Lister`](/en-us/azure/container-registry/container-registry-rbac-built-in-roles-directory-reference#container-registry-repository-catalog-lister) built-in role. This role doesn't support ABAC conditions. |