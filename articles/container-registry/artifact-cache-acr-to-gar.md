---
title: Cache private Google Artifact Registry images in Azure Container Registry (preview) - Azure Container Registry | Microsoft Learn
description: Configure the preview support for private Google Artifact Registry images in Azure Container Registry artifact cache using user-assigned managed identity federation.
canonicalUrl: https://learn.microsoft.com/en-us/azure/container-registry/artifact-cache-acr-to-gar
platformId: 4a601a95-5d06-decc-30f2-5da8d9edc72c
source_path: articles/container-registry/artifact-cache-acr-to-gar.md
---

# Cache private Google Artifact Registry images in Azure Container Registry (preview) - Azure Container Registry

Important

Support for Google Artifact Registry upstream repositories through managed identity federation is in preview. You must enable it on your Azure container registry before you configure it. Contact [Azure support](/en-us/azure/azure-portal/supportability/how-to-create-azure-support-request) to confirm availability and onboarding for your registry. Include your Azure registry resource ID, and wait for confirmation before creating a cache rule.

Azure Container Registry (ACR) artifact cache, also known as pull-through cache, lets you pull container images from a private Google Artifact Registry (GAR) repository through your Azure registry. Your applications use the ACR login server and target repository instead of the GAR endpoint.

For this authentication method, a cache rule uses a user-assigned managed identity. ACR obtains a Microsoft Entra access token for that identity and exchanges it with Google Cloud Security Token Service through Workload Identity Federation. The resulting short-lived Google access token authorizes the upstream image pull. You don't need to create a Google service account key, store it in Azure Key Vault, or configure an ACR credential set.

This article uses Azure CLI and Google Cloud CLI in PowerShell 7. The cache rule is configured through Azure Resource Manager API version `2026-03-01-preview` by using `az rest`. GAR managed identity federation is supported in API version `2026-03-01-preview` and later API versions, including later preview versions. The examples in this article use `2026-03-01-preview`.

## Prerequisites

- An Azure container registry enabled for the GAR managed identity federation preview.
- An Azure subscription and permissions to create a user-assigned managed identity, assign it to a cache rule, and create or update cache rules in the registry.
- A Google Cloud project and a Docker-format GAR repository containing an image and tag to pull.
- Google Cloud permissions to enable the required APIs, create a workload identity pool and OIDC provider, and grant repository-level IAM access.
- [Azure CLI](/en-us/cli/azure/install-azure-cli), [Google Cloud CLI](https://docs.cloud.google.com/sdk/docs/install), PowerShell 7, and Docker installed locally.
- A new target repository path in ACR that doesn't overlap another cache rule.
- Permission for the client to pull from the target ACR repository and network access to the ACR endpoint. Google Cloud permissions on the federated identity don't grant clients access to ACR.

Important

If your Azure registry uses private endpoints or public IP access rules, enable **Allow trusted Microsoft services to access this container registry** so artifact cache can populate it. See [Allow trusted services to access a network-restricted registry](allow-access-trusted-services).

## Supported configurations

Use a GAR Docker endpoint and the full image repository path:

```text
<location>-docker.pkg.dev/<google-project-id>/<gar-repository>/<image>
```

For example, `us-west1-docker.pkg.dev/my-gcp-project/my-gar-repo/team/app` identifies the `team/app` image in the `my-gar-repo` GAR repository. Don't include a URL scheme, tag, or digest in the cache rule's source path.

The cache rule must use exactly one user-assigned managed identity together with the GAR authentication properties. System-assigned identities, multiple user-assigned identities, and a credential set on the same rule aren't supported for this authentication method.

GAR federation uses passive, pull-triggered caching. Active synchronization isn't supported for GAR rules that use managed identity federation. Creating a rule doesn't download images or automatically discover new tags.

This configuration is for GAR Docker repositories, not legacy Google Container Registry endpoints such as `gcr.io`. Existing credential-set authentication remains a separate option; see [Authentication method for Google Artifact Registry](artifact-cache-overview#authentication-method-for-google-artifact-registry).

## Set your configuration values

Sign in to both clouds, and select the Azure subscription that contains your registry:

```powershell
az login
az account set --subscription "<azure-subscription-id>"
gcloud auth login
```

Replace the following values with your environment's settings. The example uses the same Google Cloud project for the workload identity pool and GAR repository. Use a dedicated pool and provider for this configuration.

```powershell
$resourceGroup = "myResourceGroup"
$registryName = "myRegistry"
$identityName = "acr-gar-cache-identity"
$cacheRuleName = "gar-app"

$poolProjectId = "my-gcp-project"
$garProjectId = $poolProjectId
$poolId = "acr-gar-pool"
$providerId = "acr-gar-provider"
$garLocation = "us-west1"
$garRepository = "my-gar-repo"
$garImage = "team/app"
$imageTag = "v1"
$targetRepository = "cached-gar/team/app"

$tenantId = az account show --query tenantId --output tsv
$projectNumber = gcloud projects describe $poolProjectId --format="value(projectNumber)"
```

The project **ID** is the human-readable value in the GAR source path and Google Cloud CLI commands. The project **number** is the numeric value used in the federation principal, token-exchange audience, and cache rule's `projectNumber` property. Don't interchange them.

## Create the user-assigned managed identity

Create an identity in the registry's resource group, or use an existing user-assigned identity in the same Microsoft Entra tenant:

```powershell
az identity create --resource-group $resourceGroup --name $identityName

$identityId = az identity show --resource-group $resourceGroup --name $identityName --query id --output tsv
$identityPrincipalId = az identity show --resource-group $resourceGroup --name $identityName --query principalId --output tsv
```

Use `$identityId`, the Azure resource ID, to assign the identity to the cache rule. Use `$identityPrincipalId`, the identity's principal/object ID, as the federated subject in Google Cloud. Don't substitute the identity's client ID for its principal ID.

## Create the Google Cloud workload identity pool

Enable the APIs used for federation in the pool's project and Artifact Registry in the repository's project:

```powershell
gcloud services enable iam.googleapis.com sts.googleapis.com --project=$poolProjectId
gcloud services enable artifactregistry.googleapis.com --project=$garProjectId

gcloud iam workload-identity-pools create $poolId `
    --project=$poolProjectId `
    --location=global `
    --display-name="ACR GAR cache"
```

The workload identity pool uses location `global`, even when the GAR repository uses a regional or multiregional location. Pool and provider IDs aren't their display names.

If you reuse an existing pool, inspect its providers and IAM grants before making changes. Other providers in the same pool can map identities to the same subject; use a dedicated pool to keep this trust boundary separate from other workloads.

## Configure the OIDC provider

Create an OIDC provider that accepts Microsoft Entra tokens from your tenant and maps the token's subject to the Google Cloud identity. Restrict token exchange to this managed identity:

```powershell
$issuerUri = "https://sts.windows.net/$tenantId/"
$entraAudience = "https://containerregistry.azure.net"
$attributeCondition = "assertion.tid == '$tenantId' && assertion.sub == '$identityPrincipalId'"

gcloud iam workload-identity-pools providers create-oidc $providerId `
    --project=$poolProjectId `
    --location=global `
    --workload-identity-pool=$poolId `
    --display-name="ACR managed identity" `
    --issuer-uri=$issuerUri `
    --allowed-audiences=$entraAudience `
    --attribute-mapping="google.subject=assertion.sub,attribute.tid=assertion.tid" `
    --attribute-condition=$attributeCondition
```

The provider configuration must match the token's issuer, audience, and subject:

| Setting | Value |
| --- | --- |
| Microsoft Entra issuer | `https://sts.windows.net/<tenant-id>/`, including the trailing slash. |
| Allowed Microsoft Entra token audience | `https://containerregistry.azure.net`. |
| Subject mapping | `google.subject=assertion.sub`. |
| Accepted subject | The user-assigned managed identity's principal/object ID. |

The allowed audience isn't a token-request scope. Don't append `/.default` or replace it with the Google provider resource name.

ACR separately constructs the Google Security Token Service request's audience from the cache rule's authentication properties:

```text
//iam.googleapis.com/projects/<project-number>/locations/global/workloadIdentityPools/<pool-id>/providers/<provider-id>
```

This audience identifies the Google provider; it isn't the Microsoft Entra token's `aud` claim. You don't need to register a new Microsoft Entra application or configure a federated identity credential on the Azure managed identity for this flow.

Inspect the provider before continuing:

```powershell
gcloud iam workload-identity-pools providers describe $providerId `
    --project=$poolProjectId `
    --location=global `
    --workload-identity-pool=$poolId
```

For Google Cloud provider requirements, see [Configure Workload Identity Federation with other providers](https://docs.cloud.google.com/iam/docs/workload-identity-federation-with-other-providers).

## Grant repository pull access

Grant the federated identity the **Artifact Registry Reader** role on the GAR repository. This step uses direct resource access, not Google service account impersonation:

```powershell
$federatedPrincipal = "principal://iam.googleapis.com/projects/$projectNumber/locations/global/workloadIdentityPools/$poolId/subject/$identityPrincipalId"

gcloud artifacts repositories add-iam-policy-binding $garRepository `
    --project=$garProjectId `
    --location=$garLocation `
    --member=$federatedPrincipal `
    --role=roles/artifactregistry.reader

gcloud artifacts repositories get-iam-policy $garRepository `
    --project=$garProjectId `
    --location=$garLocation
```

Scope the grant to the repository you want to cache rather than every repository in the project. The IAM principal includes the **pool's project number** and subject, but doesn't include `/providers/<provider-id>`. Don't grant access to every identity in the pool.

For IAM role guidance, see [Artifact Registry access control](https://docs.cloud.google.com/artifact-registry/docs/access-control).

### Access a repository in another project

The workload identity pool can belong to a different Google Cloud project from the GAR repository. Set `$poolProjectId` to the pool's project and `$garProjectId` to the repository's project before running the steps:

- Obtain `$projectNumber` from the pool's project.
- Create the pool and provider in the pool's project.
- Grant the federated principal access on the repository in the repository's project.
- Use the repository's project ID in `sourceRepository`, and the pool's project number in `additionalAuthenticationProperties.projectNumber`.

You need the relevant permissions in both projects.

## Create the cache rule

Set the source path and ARM resource URL. The Bicep deployment and the verification and cleanup commands also use these values. For a REST deployment, create a cache rule with the user-assigned identity and GAR authentication properties. Don't include `credentialSetResourceId`.

```powershell
$sourceRepository = "${garLocation}-docker.pkg.dev/$garProjectId/$garRepository/$garImage"
$registryId = az acr show --resource-group $resourceGroup --name $registryName --query id --output tsv
$apiVersion = "2026-03-01-preview"
$cacheRuleUrl = "https://management.azure.com${registryId}/cacheRules/${cacheRuleName}?api-version=$apiVersion"
```

Check that the returned rule has the expected source, target, identity, and authentication properties, and a successful provisioning state. Successful rule creation doesn't validate the Google Cloud trust or repository permissions. Verify them with an image pull.

```powershell
@"
{
  "identity": {
    "type": "UserAssigned",
    "userAssignedIdentities": {
      "$identityId": {}
    }
  },
  "properties": {
    "sourceRepository": "$sourceRepository",
    "targetRepository": "$targetRepository",
    "additionalAuthenticationProperties": {
      "authenticationType": "GoogleArtifactRegistry",
      "projectNumber": "$projectNumber",
      "workloadIdentityPool": "$poolId",
      "workloadIdentityProvider": "$providerId"
    }
  }
}
"@ | Set-Content -Path ".\cache-rule.json" -Encoding utf8NoBOM

az rest --method put --url $cacheRuleUrl --body "@cache-rule.json"
az rest --method get --url $cacheRuleUrl
```

Check that the returned rule has the expected source, target, identity, authentication properties, and a successful provisioning state. Successful rule creation doesn't validate the Google Cloud trust or repository permissions; verify them with an image pull.

### Create the cache rule with Bicep

Alternatively, deploy the cache rule with Bicep after completing the identity and Google Cloud configuration steps. This template references an existing registry and assigns the existing identity to the rule. It doesn't create Google Cloud resources or enable the preview.

Save the following template as `gar-cache.bicep`:

```bicep
targetScope = 'resourceGroup'

@description('Name of the existing Azure container registry in this resource group.')
param registryName string

@description('Name of the cache rule.')
param cacheRuleName string

@description('Resource ID of the user-assigned managed identity trusted by the Google provider.')
param identityResourceId string

@description('GAR Docker endpoint and full image repository path, without a scheme or tag.')
param sourceRepository string

@description('Target repository path in Azure Container Registry.')
param targetRepository string

@description('Numeric Google Cloud project number of the workload identity pool.')
@minLength(5)
@maxLength(30)
param projectNumber string

@description('Workload identity pool ID, not its display name or full resource name.')
@minLength(4)
@maxLength(32)
param workloadIdentityPool string

@description('Workload identity provider ID, not its display name or full resource name.')
@minLength(4)
@maxLength(32)
param workloadIdentityProvider string

resource registry 'Microsoft.ContainerRegistry/registries@2025-11-01' existing = {
  name: registryName
}

resource cacheRule 'Microsoft.ContainerRegistry/registries/cacheRules@2026-03-01-preview' = {
  parent: registry
  name: cacheRuleName
  identity: {
    type: 'UserAssigned'
    userAssignedIdentities: {
      '${identityResourceId}': {}
    }
  }
  properties: {
    sourceRepository: sourceRepository
    targetRepository: targetRepository
    additionalAuthenticationProperties: {
      authenticationType: 'GoogleArtifactRegistry'
      projectNumber: projectNumber
      workloadIdentityPool: workloadIdentityPool
      workloadIdentityProvider: workloadIdentityProvider
    }
  }
}

output cacheRuleResourceId string = cacheRule.id
```

Note

If your Bicep version doesn't include type definitions for these API versions, it can emit warning `BCP081`. The template can still compile, but resource-property validation occurs during deployment. Use API version `2026-03-01-preview` for the GAR cache rule.

Deploy to the resource group containing your Azure registry, using the variables from the preceding steps. Choose either the REST example or this Bicep deployment to create the rule.

```powershell
az deployment group create `
    --resource-group $resourceGroup `
    --template-file .\gar-cache.bicep `
    --parameters registryName=$registryName cacheRuleName=$cacheRuleName `
        identityResourceId=$identityId sourceRepository=$sourceRepository `
        targetRepository=$targetRepository projectNumber=$projectNumber `
        workloadIdentityPool=$poolId workloadIdentityProvider=$providerId
```

Use the same cache-rule name as the REST example to use its verification and cleanup commands.

### GAR authentication properties

These properties belong under `properties.additionalAuthenticationProperties`.

| Property | Required | Description |
| --- | --- | --- |
| `authenticationType` | Yes | Must be `GoogleArtifactRegistry`. Use `authenticationType`, not `type`, in this object. |
| `projectNumber` | Yes | Numeric project number of the project containing the workload identity pool. A string of 5-30 digits with no leading zero. |
| `workloadIdentityPool` | Yes | Pool ID. Use 4-32 lowercase letters, digits, or hyphens; start with a letter, end with a letter or digit, and don't use the reserved `gcp-` prefix. |
| `workloadIdentityProvider` | Yes | Provider ID, with the same format requirements as the pool ID. |

The pool and provider must exist in Google Cloud, and their IDs must match the configuration used for the repository's IAM grant.

## Pull an image through ACR

Sign in to your Azure registry and pull the image by using the target repository path:

```powershell
$loginServer = az acr show --resource-group $resourceGroup --name $registryName --query loginServer --output tsv

az acr login --name $registryName
docker pull "${loginServer}/${targetRepository}:${imageTag}"
```

For this example, the target is your ACR login server followed by `cached-gar/team/app:v1`, not the GAR source path. Use the login server returned by ACR rather than constructing it from the registry name.

The first pull of an uncached image retrieves it from GAR and populates ACR. Each new upstream tag must be pulled through ACR before it is cached. You don't need to sign the Docker client in to GAR; ACR performs the upstream authentication.

## Troubleshoot configuration and pulls

| Problem | What to check |
| --- | --- |
| The API rejects the configuration | Confirm preview enablement, API version `2026-03-01-preview`, exactly one user-assigned identity, no credential set, and all four GAR authentication properties. |
| The API rejects the pool, provider, or project value | Use IDs rather than display names, and the pool project's numeric project number rather than its project ID. Check the format requirements in the preceding table. |
| Google token exchange fails | Check the provider's issuer, allowed audience, subject mapping, and attribute condition against the managed identity's token claims. Confirm the configured pool and provider exist and are enabled. |
| The upstream pull is denied | Check the repository-level `roles/artifactregistry.reader` grant for the exact federated principal. The principal uses the pool project's number and the identity's principal ID, without a provider segment. |
| The client can't pull from ACR | Check the client's Azure repository pull permissions, ACR sign-in, and network access. For network-restricted registries, check trusted-services access. |
| The requested image isn't found | Verify the GAR location, repository project ID, repository, image path, and tag. The Docker command must use the ACR target path. |
| Rule creation succeeds but an image pull fails | A provisioned rule isn't proof that federation or upstream permissions work. Verify Google Cloud trust and IAM settings, and allow time for IAM changes to propagate before retrying. |

Don't include access tokens or credentials in support requests.

## Clean up

Delete the cache rule when you no longer need it:

```powershell
az rest --method delete --url $cacheRuleUrl
```

Deleting an ACR cache rule doesn't remove Google Cloud resources or IAM grants. If no other workload needs this repository grant, remove it:

```powershell
gcloud artifacts repositories remove-iam-policy-binding $garRepository `
    --project=$garProjectId `
    --location=$garLocation `
    --member=$federatedPrincipal `
    --role=roles/artifactregistry.reader
```

Delete a dedicated pool or provider only after confirming that no other workloads depend on it. Delete the user-assigned managed identity only if no other Azure resource uses it.

Review cached images in ACR separately. Removing Google Cloud trust or permissions doesn't revoke clients' access to content already stored in ACR. Manage that content and its Azure permissions as needed.