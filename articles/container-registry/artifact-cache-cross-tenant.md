---
title: Cache images from an Azure container registry in another tenant (preview) - Azure Container Registry | Microsoft Learn
description: Configure cross-tenant Azure Container Registry artifact cache with Microsoft Entra workload identity federation and a user-assigned managed identity.
canonicalUrl: https://learn.microsoft.com/en-us/azure/container-registry/artifact-cache-cross-tenant
platformId: ad645708-8a31-3d45-000c-6c7fa0f4d0da
source_path: articles/container-registry/artifact-cache-cross-tenant.md
---

# Cache images from an Azure container registry in another tenant (preview) - Azure Container Registry

Azure Container Registry artifact cache, also known as pull-through cache, lets you pull images from an upstream registry through a downstream Azure registry. When the registries belong to different Microsoft Entra tenants, use workload identity federation to authenticate to the upstream registry without storing a client secret, registry password, or credential set in Azure Key Vault.

This article configures a user-assigned managed identity, a multitenant Microsoft Entra application, and a cache rule by using Azure CLI in PowerShell 7. It also includes a Bicep alternative for deploying the cache rule.

Important

Cross-tenant Container Registry artifact cache with Microsoft Entra federation uses the preview Resource Manager API version `2026-10-15-preview`. Before configuring the rule, confirm that preview support is available and enabled for your downstream registry. To request availability and enablement information, create an [Azure support request](/en-us/azure/azure-portal/supportability/how-to-create-azure-support-request) for cross-tenant Container Registry artifact cache with Microsoft Entra federation. Include the downstream registry resource ID. Availability of the preview API specification alone doesn't establish service availability.

## How authentication works

In this article, the **cache tenant** contains the downstream registry, the cache rule's managed identity, and the application registration. The **source tenant** contains the upstream registry and the enterprise application (service principal) for that multitenant application.

1. Container Registry obtains an assertion token by using the user-assigned managed identity attached to the cache rule.
2. A federated identity credential on the application registration trusts that managed identity.
3. Container Registry exchanges the assertion for an application access token in the source tenant.
4. The application's service principal in the source tenant uses its upstream registry pull permissions to retrieve the image.

The application registration and managed identity must belong to the **same cache tenant**. Cross-tenant access comes from provisioning the multitenant application's service principal in the source tenant, not from assigning a foreign managed identity directly to the upstream registry.

Important

Assign upstream pull permissions to the application's **service principal in the source tenant**. Don't assign them to the managed identity or the application's home-tenant object ID. The downstream registry's own identity doesn't replace the identity attached to the cache rule.

## Prerequisites

- An existing downstream Azure container registry with the preview support available and enabled.
- An upstream Azure container registry in another Microsoft Entra tenant, containing the repository and image tag to cache.
- Permissions in the cache subscription to create a user-assigned managed identity, create or update cache rules, and assign the identity to the rule. Identity assignment requires permissions such as **Managed Identity Operator** on that identity.
- Permissions in the cache tenant to create a multitenant application and manage its federated identity credentials. See [Configure an application to trust a managed identity](/en-us/entra/workload-id/workload-identity-federation-config-app-trust-managed-identity).
- An administrator in the source tenant who can provision the application's service principal in accordance with tenant consent policies, and permissions to assign upstream registry data-plane roles.
- [Azure CLI](/en-us/cli/azure/install-azure-cli), PowerShell 7, and Docker or another OCI client. The Bicep alternative also requires [Bicep tools](/en-us/azure/azure-resource-manager/bicep/install).
- A new target repository path that doesn't overlap another cache rule or an existing repository. See [Artifact cache overview](artifact-cache-overview).
- Pull permissions for the client on the downstream registry. Upstream application permissions don't grant the client access to the downstream registry.

Keep the normal network, firewall, DNS, and private-endpoint requirements for both registries in place. Federation grants authentication, not network access. For a network-restricted downstream registry, review [Allow trusted services to access a network-restricted registry](allow-access-trusted-services).

## Supported configurations

This authentication method requires a Container Registry upstream and exactly one **user-assigned** managed identity on the cache rule. System-assigned identities and multiple user-assigned identities aren't supported for this configuration.

Use passive, pull-triggered caching. Don't enable active artifact synchronization or set `credentialSetResourceId` on the same rule. This article doesn't configure federation for ECR, Google Artifact Registry, Docker Hub, or another upstream service.

Both tenants must belong to the same Azure cloud. Cross-cloud federation isn't supported. The examples use Azure public cloud endpoints and the `api://AzureADTokenExchange` audience. For other clouds, confirm Container Registry preview availability before selecting the Azure CLI cloud and adapting the authority and audience.

## Set your configuration values

Replace each tenant and subscription placeholder with its GUID. Use GUIDs without braces or surrounding whitespace. Replace the registry and resource group names with existing resources. Choose an upstream tag that exists and isn't already cached.

```powershell
$cacheTenantId = "<cache-tenant-guid>"
$cacheSubscriptionId = "<cache-subscription-guid>"
$cacheResourceGroup = "cacheResourceGroup"
$cacheRegistryName = "myCacheRegistry"
$identityResourceGroup = $cacheResourceGroup
$identityName = "acr-cross-tenant-cache-identity"

$sourceTenantId = "<source-tenant-guid>"
$sourceSubscriptionId = "<source-subscription-guid>"
$sourceResourceGroup = "sourceResourceGroup"
$sourceRegistryName = "mySourceRegistry"

$applicationDisplayName = "acr-cross-tenant-cache"
$federatedCredentialName = "acr-cache-managed-identity"
$cacheRuleName = "cross-tenant-app"
$sourceRepositoryPath = "team/app"
$targetRepositoryPath = "cached-acr/team/app"
$imageTag = "v1"
$apiVersion = "2026-10-15-preview"
```

Source and target repository paths don't include a scheme, tag, or digest. You construct a full source value such as `mySourceRegistry.azurecr.io/team/app` later from the registry's actual login server.

Keep the following identifiers distinct:

| Identifier | Where it's used |
| --- | --- |
| Cache tenant ID | Application registration home tenant and federated credential issuer. |
| Managed identity resource ID | Identity reference on the cache rule. |
| Managed identity principal ID | Federated credential `subject`; not the managed identity client ID. |
| Application object ID | Managing the federated credential on the application registration. |
| Application client ID (`appId`) | Cache rule `federatedApplicationClientId` and source-tenant enterprise application provisioning. |
| Source tenant ID | Cache rule `sourceTenantId`; tenant that issues the upstream application token. |
| Source-tenant service principal object ID | Upstream registry role assignment. |

## Create the managed identity in the cache tenant

Sign in to the cache tenant and select the cache subscription. Create a dedicated user-assigned managed identity in an existing resource group.

```powershell
az login --tenant $cacheTenantId
az account set --subscription $cacheSubscriptionId

$identityLocation = az group show --name $identityResourceGroup --query location --output tsv
$identity = az identity create --name $identityName `
    --resource-group $identityResourceGroup --location $identityLocation `
    --output json | ConvertFrom-Json

$managedIdentityResourceId = $identity.id
$managedIdentityPrincipalId = $identity.principalId

if ($identity.tenantId -ne $cacheTenantId) {
    throw "The managed identity must belong to the cache tenant."
}
```

To reuse an existing identity instead, read it with `az identity show` and record its `id`, `principalId`, and `tenantId`. Don't use its `clientId` as the federated credential subject.

## Configure the multitenant application and federation

Create the application registration in the **cache tenant**, not the source tenant. `AzureADMultipleOrgs` permits organizational accounts in other Microsoft Entra tenants.

```powershell
$app = az ad app create --display-name $applicationDisplayName `
    --sign-in-audience AzureADMultipleOrgs --output json | ConvertFrom-Json

$applicationObjectId = $app.id
$federatedApplicationClientId = $app.appId

$federatedCredential = @{
    name = $federatedCredentialName
    issuer = "https://login.microsoftonline.com/$cacheTenantId/v2.0"
    subject = $managedIdentityPrincipalId
    audiences = @("api://AzureADTokenExchange")
}
$federatedCredential | ConvertTo-Json -Depth 4 |
    Set-Content -Path ".\federated-credential.json" -Encoding utf8NoBOM

az ad app federated-credential create --id $applicationObjectId `
    --parameters ".\federated-credential.json"
```

The issuer, subject, and audience must match the managed identity assertion exactly. An incorrect value can be accepted when you create the credential and fail only when Container Registry attempts the token exchange. Don't create a client secret for this configuration.

You can reuse an existing application if it is multitenant, belongs to the cache tenant, and trusts this identity. Record its object ID and client ID separately.

## Grant the application access in the source tenant

Run the following steps in the **source tenant**. If a different administrator performs these steps, share the application client ID and source repository details, not access tokens or credentials. They must return the source registry login server and the role assignment ID for the later configuration and cleanup steps.

```powershell
az login --tenant $sourceTenantId
az account set --subscription $sourceSubscriptionId

$sourceServicePrincipalObjectId = az ad sp create `
    --id $federatedApplicationClientId --query id --output tsv

$sourceRegistry = az acr show --name $sourceRegistryName `
    --resource-group $sourceResourceGroup --output json | ConvertFrom-Json
$sourceRegistryId = $sourceRegistry.id
$sourceLoginServer = $sourceRegistry.loginServer
$sourceRoleAssignmentMode = $sourceRegistry.roleAssignmentMode
```

If the enterprise application already exists, replace `az ad sp create` with `az ad sp show --id $federatedApplicationClientId --query id --output tsv`. Source-tenant application-management and consent policies still apply.

### Assign pull permissions

Choose **one** of the following assignments according to the source registry's role assignment permissions mode. Don't change the registry's mode just to run this example; changing modes affects existing users and workloads.

For **RBAC Registry Permissions** (`LegacyRegistryPermissions`), assign `AcrPull` at the upstream registry scope. This role grants pull access to all repositories in that registry.

```powershell
$sourceRoleAssignmentId = az role assignment create `
    --assignee-object-id $sourceServicePrincipalObjectId `
    --assignee-principal-type ServicePrincipal --role AcrPull `
    --scope $sourceRegistryId --query id --output tsv
```

For **RBAC Registry + ABAC Repository Permissions** (`AbacRepositoryPermissions`), `AcrPull` isn't honored. Assign **Container Registry Repository Reader** with an ABAC condition restricting access to the source repository:

```powershell
$repositoryCondition = @"
(
  (
    !(ActionMatches{'Microsoft.ContainerRegistry/registries/repositories/content/read'})
    AND
    !(ActionMatches{'Microsoft.ContainerRegistry/registries/repositories/metadata/read'})
  )
  OR
  (
    @Request[Microsoft.ContainerRegistry/registries/repositories:name] StringEqualsIgnoreCase '$sourceRepositoryPath'
  )
)
"@

$sourceRoleAssignmentId = az role assignment create `
    --assignee-object-id $sourceServicePrincipalObjectId `
    --assignee-principal-type ServicePrincipal `
    --role "Container Registry Repository Reader" --scope $sourceRegistryId `
    --condition $repositoryCondition --condition-version "2.0" `
    --query id --output tsv
```

The role assignment scope is the **registry resource ID**, even with a repository-specific condition. Don't append `/repositories/<repository>` to it. Without a condition, Repository Reader grants registry-wide repository read access. See [Container Registry repository permissions and ABAC](container-registry-rbac-abac-repository-permissions).

Allow directory, federation, and role assignment changes to propagate before testing.

## Create the cache rule

Return to the cache tenant. Use the preview REST API rather than assuming an Azure CLI cache command or SDK using an older API can express the federation properties. For either REST or Bicep, first read the downstream registry and construct the rule URI:

```powershell
az login --tenant $cacheTenantId
az account set --subscription $cacheSubscriptionId

$cacheRegistry = az acr show --name $cacheRegistryName `
    --resource-group $cacheResourceGroup --output json | ConvertFrom-Json
$cacheRegistryResourceId = $cacheRegistry.id
$cacheLoginServer = $cacheRegistry.loginServer
$ruleUri = "$cacheRegistryResourceId/cacheRules/${cacheRuleName}" +
    "?api-version=$apiVersion"
```

The relative URI lets `az rest` use the Resource Manager endpoint for the selected Azure CLI cloud.

To create the rule with REST, run:

```powershell
$userAssignedIdentities = @{}
$userAssignedIdentities[$managedIdentityResourceId] = @{}

$cacheRule = @{
    identity = @{
        type = "UserAssigned"
        userAssignedIdentities = $userAssignedIdentities
    }
    properties = @{
        sourceRepository = "$sourceLoginServer/$sourceRepositoryPath"
        targetRepository = $targetRepositoryPath
        additionalAuthenticationProperties = @{
            authenticationType = "EntraFederatedIdentityCredential"
            sourceTenantId = $sourceTenantId
            federatedApplicationClientId = $federatedApplicationClientId
        }
    }
}
$cacheRule | ConvertTo-Json -Depth 8 |
    Set-Content -Path ".\cache-rule.json" -Encoding utf8NoBOM

az rest --method put --url $ruleUri --body "@cache-rule.json"
```

Use `authenticationType`, not `type`, inside `additionalAuthenticationProperties`. `sourceTenantId` identifies the upstream tenant. `federatedApplicationClientId` is the multitenant application's client ID, not its object ID or the managed identity's client ID. Omitting active synchronization uses passive caching.

### Bicep alternative

After configuring federation and upstream permissions, you can deploy the same cache rule with Bicep instead of the REST `PUT`. Save the following as `acr-cross-tenant-cache.bicep`. The downstream registry and managed identity already exist; this template doesn't provision Microsoft Entra applications or permissions.

```bicep
param registryName string
param cacheRuleName string
param managedIdentityResourceId string
param sourceLoginServer string
param sourceRepositoryPath string
param targetRepositoryPath string
param sourceTenantId string
param federatedApplicationClientId string

resource registry 'Microsoft.ContainerRegistry/registries@2025-11-01' existing = {
  name: registryName
}

resource cacheRule 'Microsoft.ContainerRegistry/registries/cacheRules@2026-10-15-preview' = {
  parent: registry
  name: cacheRuleName
  identity: {
    type: 'UserAssigned'
    userAssignedIdentities: {
      '${managedIdentityResourceId}': {}
    }
  }
  properties: {
    sourceRepository: '${sourceLoginServer}/${sourceRepositoryPath}'
    targetRepository: targetRepositoryPath
    additionalAuthenticationProperties: {
      authenticationType: 'EntraFederatedIdentityCredential'
      sourceTenantId: sourceTenantId
      federatedApplicationClientId: federatedApplicationClientId
    }
  }
}

output cacheRuleResourceId string = cacheRule.id
```

Deploy it while signed in to the cache tenant and subscription:

```powershell
az deployment group create --resource-group $cacheResourceGroup `
    --template-file ".\acr-cross-tenant-cache.bicep" `
    --parameters registryName=$cacheRegistryName cacheRuleName=$cacheRuleName `
        managedIdentityResourceId=$managedIdentityResourceId `
        sourceLoginServer=$sourceLoginServer sourceRepositoryPath=$sourceRepositoryPath `
        targetRepositoryPath=$targetRepositoryPath sourceTenantId=$sourceTenantId `
        federatedApplicationClientId=$federatedApplicationClientId
```

### Check provisioning

For either deployment method, inspect the rule by using the same preview API:

```powershell
az rest --method get --url $ruleUri `
    --query "{state:properties.provisioningState,identity:identity,authentication:properties.additionalAuthenticationProperties}" `
    --output json
```

Creation can be asynchronous. Continue only when `provisioningState` is `Succeeded`. If it's still `Creating` or `Updating`, wait and check again. If it's `Failed`, inspect the provisioning error before retrying.

## Verify an uncached image pull

Rule creation alone doesn't validate the federation or upstream permissions. Pull an existing upstream tag that isn't already cached in the downstream repository. The client must have its own downstream registry pull permissions.

```powershell
az acr login --name $cacheRegistryName
$cachedImage = "${cacheLoginServer}/${targetRepositoryPath}:${imageTag}"
docker pull $cachedImage
```

The first pull retrieves the image from the upstream registry and caches it in the downstream registry. Subsequent cached reads don't prove that the current federation configuration works. After changing trust or permissions, test a different uncached upstream artifact.

For Podman, set `$env:DOCKER_COMMAND = "podman"` before `az acr login`, and use `podman pull $cachedImage`.

## Update an existing rule

Use `2026-10-15-preview` or a later supported API for federation configuration and verification. Earlier APIs don't expose the authentication property bag.

For a rule already using Entra federation, you can update the source tenant or application client ID with a PATCH. Retain the authentication discriminator:

```powershell
$authenticationUpdate = @{
    properties = @{
        additionalAuthenticationProperties = @{
            authenticationType = "EntraFederatedIdentityCredential"
            sourceTenantId = $sourceTenantId
            federatedApplicationClientId = $federatedApplicationClientId
        }
    }
}
$authenticationUpdate | ConvertTo-Json -Depth 5 |
    Set-Content -Path ".\cache-rule-update.json" -Encoding utf8NoBOM
az rest --method patch --url $ruleUri --body "@cache-rule-update.json"
```

Omitted authentication fields retain their current values on PATCH. Changing an existing additional authentication type to a different type isn't supported.

To migrate a credential-set-backed Container Registry rule, use a PUT replacement with the existing source and target repository paths, one user-assigned identity, and the full Entra authentication properties. Omit `credentialSetResourceId`, as in the creation example. A PATCH that omits that reference or sets it to null retains the existing credential set; an empty string isn't a valid way to clear it. Source and target repositories are immutable.

If you recreate the managed identity, its principal ID changes. Update the application's federated credential subject and the rule identity reference as needed.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| No matching federated credential, including `AADSTS70021` or `AADSTS700213` | Check the credential on the cache-tenant application. Its subject must be the rule identity's principal ID, and its issuer and audience must match exactly. |
| Issuer or audience mismatch, including `AADSTS700211` or `AADSTS700212` | Check for whitespace, a wrong tenant issuer, or another cloud's audience. The identity and application registration must share a tenant. |
| Application not found, including `AADSTS700016` | Check the application client ID, multitenant sign-in audience, and enterprise application provisioning in the source tenant. |
| Tenant not found, including `AADSTS90002` or `AADSTS900023` | Check `sourceTenantId` and the selected Azure cloud. |
| Resource principal not found, including `AADSTS500011` | Ask the source-tenant administrator to verify the Container Registry resource service principal. This isn't the same as the client application's enterprise application; recreating the client doesn't repair a missing resource principal. |
| Application disabled, including `AADSTS7000112` | Ask the source-tenant administrator to check whether the enterprise application is enabled. |
| Upstream access denied | Check pull roles on the application's source-tenant service principal, the registry permissions mode, ABAC conditions, and network access. |
| Cache rule rejected | Confirm preview availability, a Container Registry source, exactly one user-assigned identity, no credential set, passive caching, and correctly formatted GUIDs. |
| Pull succeeds only for previously cached images | Test a new upstream artifact. Cached reads don't exercise the cross-tenant token exchange. |
| Throttling or a generic service error | Follow `Retry-After` where present. Retain the correlation ID and contact support; don't assume every failure indicates an invalid federated credential. |

Use Microsoft Entra sign-in diagnostics and the correlation ID when working with support. Don't share bearer tokens, client assertions, or other credential material.

## Clean up resources

Delete only the resources and assignments you created for this configuration. Don't delete shared applications, identities, or role assignments.

In the cache tenant, delete the rule.

```powershell
az login --tenant $cacheTenantId
az account set --subscription $cacheSubscriptionId
az rest --method delete --url $ruleUri
```

In the source tenant, remove the specific upstream role assignment you recorded earlier.

```powershell
az login --tenant $sourceTenantId
az account set --subscription $sourceSubscriptionId
az role assignment delete --ids $sourceRoleAssignmentId
```

If you created the source enterprise application only for this cache and don't use it elsewhere, the source administrator can also remove it.

```powershell
az ad sp delete --id $sourceServicePrincipalObjectId
```

Return to the cache tenant and remove the federated credential. Delete the application and identity only if you dedicated them to this configuration and no longer use them.

```powershell
az login --tenant $cacheTenantId
az account set --subscription $cacheSubscriptionId

$federatedCredentialId = az ad app federated-credential list --id $applicationObjectId `
    --query "[?name=='$federatedCredentialName'].id | [0]" --output tsv
az ad app federated-credential delete --id $applicationObjectId `
    --federated-credential-id $federatedCredentialId
az ad app delete --id $applicationObjectId
az identity delete --ids $managedIdentityResourceId
```

Deleting a cache rule or revoking upstream permissions doesn't remove already cached images. Manage downstream access and cached artifacts separately according to your retention and offboarding requirements.