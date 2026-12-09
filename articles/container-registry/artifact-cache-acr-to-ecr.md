---
title: Cache private Amazon ECR images in Azure Container Registry (preview) - Azure Container Registry | Microsoft Learn
description: Configure the preview support for private Amazon ECR images in Azure Container Registry artifact cache using user-assigned managed identity federation.
canonicalUrl: https://learn.microsoft.com/en-us/azure/container-registry/artifact-cache-acr-to-ecr
platformId: 53380e39-2e39-02c7-8a4c-7dda877cb710
source_path: articles/container-registry/artifact-cache-acr-to-ecr.md
---

# Cache private Amazon ECR images in Azure Container Registry (preview) - Azure Container Registry

Important

Support for private Amazon ECR upstream repositories through managed identity federation is in preview. To enable this feature on your Azure container registry, create an [Azure support request](/en-us/azure/azure-portal/supportability/how-to-create-azure-support-request) and request enablement of private ECR managed identity federation for artifact cache. Include your Azure registry resource ID in the request. Wait for confirmation that the feature is enabled before creating a cache rule.

Azure Container Registry (ACR) artifact cache, also known as pull-through cache, lets you pull container images from a private Amazon Elastic Container Registry (ECR) repository through your Azure registry. Your applications use the ACR login server and target repository instead of the ECR endpoint.

For private ECR, artifact cache authenticates through Microsoft Entra workload identity federation. A cache rule uses a user-assigned managed identity to assume an AWS Identity and Access Management (IAM) role. ACR exchanges the identity's Microsoft Entra token for temporary AWS credentials, then obtains an ECR authorization token to pull the image. You don't need to store AWS access keys or ECR passwords in an ACR credential set or Azure Key Vault.

This article uses Azure CLI and AWS CLI in PowerShell 7. The cache rule is configured through Azure Resource Manager API version `2026-10-15-preview` by using `az rest`.

## Prerequisites

- An Azure container registry enabled for private ECR managed identity federation. Request preview enablement through an Azure support ticket before running the configuration steps.
- An Azure subscription and permissions to create a user-assigned managed identity, assign it to a cache rule, and create or update cache rules in the registry.
- A private ECR repository in a commercial AWS region, containing an image and tag to pull.
- AWS permissions to create an IAM OpenID Connect (OIDC) provider and role and configure the role's trust and permissions policies.
- [Azure CLI](/en-us/cli/azure/install-azure-cli), [AWS CLI](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html), PowerShell 7, and Docker installed locally. Sign in to Azure and configure AWS CLI credentials for the AWS account where you create the IAM role.
- A new target repository path in ACR that doesn't overlap another cache rule.
- Permission for the client to pull from the target ACR repository and network access to the ACR endpoint. AWS permissions on the upstream role don't grant clients access to ACR.

Important

If your Azure registry uses private endpoints or public IP access rules, enable **Allow trusted Microsoft services to access this container registry** so artifact cache can populate it. See [Allow trusted services to access a network-restricted registry](allow-access-trusted-services).

## Supported configurations

Private ECR federation supports upstream endpoints in this format:

```text
<ecr-account-id>.dkr.ecr.<aws-region>.amazonaws.com/<repository>
```

The cache rule must use exactly one user-assigned managed identity. System-assigned identities, multiple user-assigned identities, and a credential set on the same rule aren't supported for this authentication method.

Only commercial AWS regions are supported. AWS GovCloud, China, and Secret or Top Secret partitions aren't supported. Private ECR federation uses passive, pull-triggered caching; active synchronization from ECR isn't supported.

ECR Public Gallery (`public.ecr.aws`) is a separate upstream source that supports unauthenticated pulls. Don't use the private ECR federation configuration for ECR Public Gallery. See [Artifact cache upstream support](artifact-cache-overview#upstream-support).

## Set your configuration values

The examples use the same AWS account for the IAM role and ECR repository. Replace the values with your environment's settings. Use a dedicated IAM role for this cache rule.

```powershell
$resourceGroup = "myResourceGroup"
$registryName = "myRegistry"
$identityName = "acr-ecr-cache-identity"
$cacheRuleName = "ecr-app"

$awsAccountId = "111122223333"
$awsRegion = "us-west-2"
$ecrRepository = "team/app"
$imageTag = "v1"
$targetRepository = "cached-ecr/team/app"
$roleName = "AcrEcrPullRole"
$rolePath = "/acr/"

$tenantId = az account show --query tenantId --output tsv
```

The AWS account number is a 12-digit string. Specify the role name separately from its IAM path. For example, these values identify the role `arn:aws:iam::111122223333:role/acr/AcrEcrPullRole`.

## Create the user-assigned managed identity

Create an identity in the registry's resource group, or use an existing user-assigned identity.

```powershell
az identity create --resource-group $resourceGroup --name $identityName

$identityId = az identity show --resource-group $resourceGroup --name $identityName --query id --output tsv
$identityPrincipalId = az identity show --resource-group $resourceGroup --name $identityName --query principalId --output tsv
```

Use `$identityId`, the Azure resource ID, to assign the identity to the cache rule. Use `$identityPrincipalId`, the identity's principal/object ID, in the AWS trust policy. Don't substitute the identity's client ID for its principal ID.

## Register Microsoft Entra ID as an AWS OIDC provider

In the AWS account that owns the IAM role, register an OIDC provider for the managed identity's Microsoft Entra tenant:

| Setting | Value |
| --- | --- |
| Provider URL | `https://sts.windows.net/<tenant-id>/` |
| Audience | `https://containerregistry.azure.net` |

The audience is the token audience, not the token-request scope. Don't append `/.default` to the audience in the AWS provider or trust policy.

```powershell
$oidcProviderUrl = "https://sts.windows.net/$tenantId/"
$oidcProviderHostPath = "sts.windows.net/$tenantId/"
$audience = "https://containerregistry.azure.net"
$oidcProviderArn = "arn:aws:iam::${awsAccountId}:oidc-provider/$oidcProviderHostPath"

aws iam create-open-id-connect-provider --url $oidcProviderUrl --client-id-list $audience
```

If a provider for this tenant already exists, reuse it instead of running the create command. Inspect its audiences:

```powershell
aws iam get-open-id-connect-provider --open-id-connect-provider-arn $oidcProviderArn
```

If its `ClientIDList` doesn't include the ACR audience, add it without removing existing audiences:

```powershell
aws iam add-client-id-to-open-id-connect-provider --open-id-connect-provider-arn $oidcProviderArn --client-id $audience
```

For provider requirements, see [Create an OIDC identity provider in IAM](https://docs.aws.amazon.com/IAM/latest/UserGuide/id_roles_providers_create_oidc.html).

## Create an IAM role that trusts the managed identity

Create a trust policy that allows only the specified managed identity and audience to assume the role through the tenant's OIDC provider:

```powershell
@"
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Federated": "$oidcProviderArn"
      },
      "Action": "sts:AssumeRoleWithWebIdentity",
      "Condition": {
        "StringEquals": {
          "${oidcProviderHostPath}:aud": "$audience",
          "${oidcProviderHostPath}:sub": "$identityPrincipalId"
        }
      }
    }
  ]
}
"@ | Set-Content -Path ".\trust-policy.json" -Encoding utf8NoBOM

aws iam create-role --role-name $roleName --path $rolePath --assume-role-policy-document file://trust-policy.json
```

If you use an existing role, merge the required trust statement through your normal IAM policy management process. Don't replace a shared role's trust policy with this example.

## Grant the role permission to pull from ECR

Grant `ecr:GetAuthorizationToken` on `*` and scope the repository pull actions to the ECR repository you want to cache. The authorization-token action doesn't support repository-scoped permissions.

```powershell
$ecrRepositoryArn = "arn:aws:ecr:${awsRegion}:${awsAccountId}:repository/$ecrRepository"

@"
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "EcrAuthorizationToken",
      "Effect": "Allow",
      "Action": "ecr:GetAuthorizationToken",
      "Resource": "*"
    },
    {
      "Sid": "EcrRepositoryPull",
      "Effect": "Allow",
      "Action": [
        "ecr:BatchCheckLayerAvailability",
        "ecr:BatchGetImage",
        "ecr:GetDownloadUrlForLayer"
      ],
      "Resource": "$ecrRepositoryArn"
    }
  ]
}
"@ | Set-Content -Path ".\ecr-pull-policy.json" -Encoding utf8NoBOM

aws iam put-role-policy --role-name $roleName --policy-name AcrEcrRepositoryPull --policy-document file://ecr-pull-policy.json
```

For AWS permissions guidance, see [Amazon ECR identity-based policies](https://docs.aws.amazon.com/AmazonECR/latest/userguide/security_iam_id-based-policy-examples.html).

### Cross-account access

The IAM role can belong to a different AWS account from the ECR repository. In that case:

- Set `accountNumber` in the cache rule to the account that owns the IAM role.
- Use the repository owner's account number in `sourceRepository` and the repository ARN.
- Register the OIDC provider and configure the role in the role-owning account.
- Grant the role access to the repository through both its IAM permissions and the ECR repository's cross-account policy.

The configured `region` must match the region in the ECR source endpoint. See [Amazon ECR repository policies](https://docs.aws.amazon.com/AmazonECR/latest/userguide/repository-policies.html).

## Create the cache rule

Create a cache rule with the user-assigned identity and ECR authentication properties. Don't include `credentialSetResourceId`.

```powershell
$sourceRepository = "${awsAccountId}.dkr.ecr.${awsRegion}.amazonaws.com/$ecrRepository"
$registryId = az acr show --resource-group $resourceGroup --name $registryName --query id --output tsv
$apiVersion = "2026-10-15-preview"
$cacheRuleUrl = "https://management.azure.com${registryId}/cacheRules/${cacheRuleName}?api-version=$apiVersion"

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
      "authenticationType": "AwsElasticContainerRegistry",
      "accountNumber": "$awsAccountId",
      "region": "$awsRegion",
      "roleName": "$roleName",
      "rolePath": "$rolePath"
    }
  }
}
"@ | Set-Content -Path ".\cache-rule.json" -Encoding utf8NoBOM

az rest --method put --url $cacheRuleUrl --body "@cache-rule.json"
az rest --method get --url $cacheRuleUrl
```

Check that the returned rule has the expected source, target, identity, authentication settings, and a successful provisioning state before pulling an image.

### Create the cache rule with Bicep

Alternatively, deploy the cache rule with Bicep. Complete the preceding identity and AWS configuration steps first. This template references an existing Azure registry and assigns the existing user-assigned managed identity to the rule. It doesn't create AWS resources or enable private ECR federation on the registry.

Save the following template as `ecr-cache.bicep`:

```bicep
targetScope = 'resourceGroup'

@description('Name of the existing Azure container registry in this resource group.')
param registryName string

@description('Name of the cache rule.')
param cacheRuleName string

@description('Resource ID of the user-assigned managed identity trusted by the AWS IAM role.')
param identityResourceId string

@description('Private ECR endpoint and repository path, without a scheme or image tag.')
param sourceRepository string

@description('Target repository path in Azure Container Registry.')
param targetRepository string

@description('AWS account number that owns the IAM role.')
@minLength(12)
@maxLength(12)
param awsAccountNumber string

@description('Commercial AWS region matching the ECR source endpoint.')
param awsRegion string

@description('IAM role name, without the ARN or path.')
param roleName string

@description('Canonical IAM role path, including leading and trailing slashes.')
param rolePath string = '/'

resource registry 'Microsoft.ContainerRegistry/registries@2025-11-01' existing = {
  name: registryName
}

resource cacheRule 'Microsoft.ContainerRegistry/registries/cacheRules@2026-10-15-preview' = {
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
      authenticationType: 'AwsElasticContainerRegistry'
      accountNumber: awsAccountNumber
      region: awsRegion
      roleName: roleName
      rolePath: rolePath
    }
  }
}

output cacheRuleResourceId string = cacheRule.id
```

Note

If your Bicep version doesn't include type definitions for these API versions, it can emit warning `BCP081`. The template can still compile, but resource-property validation occurs during deployment. Use API version `2026-10-15-preview` for the ECR cache rule.

Deploy to the resource group containing your Azure registry, using the variables from the preceding steps. Choose either the REST example or this Bicep deployment to create the rule.

```powershell
$sourceRepository = "${awsAccountId}.dkr.ecr.${awsRegion}.amazonaws.com/$ecrRepository"

az deployment group create `
    --resource-group $resourceGroup `
    --template-file .\ecr-cache.bicep `
    --parameters registryName=$registryName cacheRuleName=$cacheRuleName `
        identityResourceId=$identityId sourceRepository=$sourceRepository `
        targetRepository=$targetRepository awsAccountNumber=$awsAccountId `
        awsRegion=$awsRegion roleName=$roleName rolePath=$rolePath
```

For cross-account ECR access, set `sourceRepository` to the repository owner's endpoint and keep `awsAccountNumber` set to the IAM role owner's account number. Use the same cache-rule name as the REST example if you want to use its verification, update, and cleanup commands.

### ECR authentication properties

These properties belong under `properties.additionalAuthenticationProperties`.

| Property | Required | Description |
| --- | --- | --- |
| `authenticationType` | Yes | Must be `AwsElasticContainerRegistry`. |
| `accountNumber` | Yes | The 12-digit AWS account number that owns the IAM role. |
| `region` | Yes | A commercial AWS region matching the region in `sourceRepository`. |
| `roleName` | Yes | IAM role name only, not its ARN or path. Maximum 64 characters; allowed characters are letters, digits, and `_+=,.@-`. |
| `rolePath` | No | IAM path, such as `/` or `/acr/`. Maximum 512 characters. Non-root paths must have leading and trailing slashes with printable non-space ASCII characters between them. The API doesn't normalize this value. |

When you first configure authentication, an omitted `rolePath` defaults to `/`. In a partial update, an omitted `rolePath` retains the existing path.

## Pull an image through ACR

Sign in to your Azure registry and pull the image by using the target repository path:

```powershell
$loginServer = az acr show --resource-group $resourceGroup --name $registryName --query loginServer --output tsv

az acr login --name $registryName
docker pull "${loginServer}/${targetRepository}:${imageTag}"
```

For this example, the target is `myRegistry`'s login server followed by `cached-ecr/team/app:v1`, not the ECR source repository path. Use the login server returned by ACR rather than constructing it from the registry name.

The first pull of an uncached image retrieves it from ECR and populates ACR. Creating the rule alone doesn't download images. A new upstream tag must be pulled through ACR before it is cached; the rule doesn't automatically discover and pull new tags.

## Update authentication settings

You can update ECR authentication fields with a partial `PATCH` request. Always include the existing `authenticationType`; omitted fields retain their current values.

For example, after configuring a replacement IAM role with the required trust and permissions:

```powershell
@"
{
  "properties": {
    "additionalAuthenticationProperties": {
      "authenticationType": "AwsElasticContainerRegistry",
      "roleName": "AcrEcrReplacementRole"
    }
  }
}
"@ | Set-Content -Path ".\cache-rule-update.json" -Encoding utf8NoBOM

az rest --method patch --url $cacheRuleUrl --body "@cache-rule-update.json"
az rest --method get --url $cacheRuleUrl
```

This example retains the existing IAM path. If the replacement role is in a different path, include its `rolePath` explicitly, using `/` for a root-path role. Changing an already configured `authenticationType` isn't supported.

## Troubleshoot configuration and pulls

| Problem | What to check |
| --- | --- |
| The API rejects the configuration | Confirm the registry is enabled, the API version is correct, exactly one user-assigned identity is assigned, no credential set is supplied, and the source endpoint is private commercial ECR. |
| The API rejects the role path or region | Use a canonical path such as `/acr/`, not `acr`. Check that the AWS region matches the source endpoint. |
| AWS role assumption fails | Check the OIDC provider, its audience, the role ARN, and the trust policy's tenant and identity principal ID. The trust policy must match the identity's token claims. |
| The upstream pull is denied | Check the role's ECR authorization-token and repository permissions. For cross-account access, also check the ECR repository policy. |
| The client can't pull from ACR | Check the client's Azure repository pull permissions, ACR sign-in, and network access. For network-restricted registries, check trusted-services access. |
| The requested image isn't found | Verify that the repository and tag exist in ECR and that the Docker command uses the ACR target repository path. |

## Clean up

Delete the cache rule when you no longer need it.

```powershell
az rest --method delete --url $cacheRuleUrl
```

Deleting an ACR cache rule doesn't remove customer-owned AWS resources. Remove the dedicated role's trust and permissions, or delete the role, when no other workload needs it. Remove an OIDC provider or audience only after confirming that no other roles or identities use it. Delete the user-assigned managed identity only if no other Azure resource depends on it.

Review cached images in ACR separately. Removing AWS trust doesn't revoke clients' access to content already stored in ACR. Manage that content and its Azure permissions as needed.