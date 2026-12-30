---
title: Migrate ACR task scheduleRun permissions - Azure Container Registry | Microsoft Learn
description: Identify affected Azure Container Registry scheduleRun requests using taskName, assign task write permission, validate access, and troubleshoot authorization failures.
canonicalUrl: https://learn.microsoft.com/en-us/azure/container-registry/tasks-schedule-run-permission-migration
platformId: 6fc6d88e-1965-e246-6e01-4bce98b594fe
source_path: articles/container-registry/tasks-schedule-run-permission-migration.md
---

# Migrate ACR task scheduleRun permissions - Azure Container Registry

Starting **April 4, 2027**, Azure Container Registry (ACR) `scheduleRun` API requests that specify `taskName` require the caller to have `Microsoft.ContainerRegistry/registries/tasks/write` permission on the specified task, in addition to `Microsoft.ContainerRegistry/registries/scheduleRun/action` on the registry.

Use this article to identify affected requests, update permissions before enforcement, validate access, and troubleshoot authorization failures. For an overview of ACR Tasks, see [Automate container image builds and maintenance with Azure Container Registry tasks](container-registry-tasks-overview).

Important

No action is required for this change if the caller already has effective `Microsoft.ContainerRegistry/registries/tasks/write` permission on the referenced task, for example through **Container Registry Tasks Contributor**, **Azure AI Administrator**, **Contributor**, or **Owner**. See Built-in roles that already grant task write. Callers without effective task write permission, such as identities using custom roles, need a role update before enforcement; otherwise, affected requests fail authorization with HTTP `403` (`LinkedAuthorizationFailed`).

## Understand which requests are affected

The following table lists the affected API operation and request field to check in each JSON request body.

| Operation | Existing operation permission | Request field to inspect | Required task permission |
| --- | --- | --- | --- |
| Schedule a run (`POST .../registries/{registryName}/scheduleRun`). | `Microsoft.ContainerRegistry/registries/scheduleRun/action` | `taskName` | `Microsoft.ContainerRegistry/registries/tasks/write` |

For each `scheduleRun` request that specifies `taskName`, identify the user, CI/CD service principal, or automation managed identity that submits the management API request. Use this identity when checking or updating `tasks/write` access. The task's runtime managed identity controls access to resources during execution, not management-plane authorization.

This check applies only to `scheduleRun` requests that specify `taskName`. Quick runs (such as `az acr build` and `az acr run`) and current Azure CLI `az acr task run` commands aren't affected by this change. Existing task operation and image access requirements continue to apply to all requests.

### Built-in roles that already grant task write

The following built-in roles in the Azure public cloud grant `Microsoft.ContainerRegistry/registries/tasks/write` through their control plane permissions, either explicitly or through a wildcard, after accounting for `notActions`. If your calling identity has an effective assignment of one of these roles at a scope that covers the referenced task, **no permission update is required for this change**.

| Built-in role | Control plane action granting task write |
| --- | --- |
| Container Registry Tasks Contributor | `Microsoft.ContainerRegistry/registries/tasks/write` |
| Azure AI Administrator | `Microsoft.ContainerRegistry/registries/*` |
| Contributor | `*` |
| Owner | `*` |

Other built-in roles don't grant `Microsoft.ContainerRegistry/registries/tasks/write`. Callers most likely to be affected are identities assigned a **custom role** that grants `Microsoft.ContainerRegistry/registries/scheduleRun/action` without `Microsoft.ContainerRegistry/registries/tasks/write` (or with a `notActions` exclusion for `tasks/write`).

Built-in role definitions can change and can differ between Azure clouds. Review role assignments and custom role definitions directly to confirm effective access before deciding whether an update is needed. See the [Azure built-in roles reference](/en-us/azure/role-based-access-control/built-in-roles/containers) for role details.

## Prerequisites

To inspect and update access, you need:

- The subscription, resource group, registry, and task names.
- The object ID of each calling identity if you need to inspect or assign roles. For a service principal, use its object ID. For a managed identity, use its principal ID.
- Task read access (`Microsoft.ContainerRegistry/registries/tasks/read`) to inventory stored tasks. Role inspection requires role assignment and role definition read permissions. An access administrator can help inspect roles and apply updates.
- For custom role changes, `Microsoft.Authorization/roleDefinitions/write` on all assignable scopes of the role. For role assignments, `Microsoft.Authorization/roleAssignments/write` at the assignment scope. See [Create or update custom roles](/en-us/azure/role-based-access-control/custom-roles-cli) and [Assign Azure roles](/en-us/azure/role-based-access-control/role-assignments-cli).
- Azure CLI in a Bash environment, such as [Azure Cloud Shell](/en-us/azure/cloud-shell/quickstart).

Set the following variables for the registry and task you're checking. You only need `principalObjectId` for role inspection or assignment:

```azurecli
subscriptionId="<subscription-id>"
resourceGroup="<resource-group>"
registryName="<registry-name>"
taskName="<task-name>"
principalObjectId="<caller-object-id>"

az account set --subscription "$subscriptionId"

registryId="/subscriptions/$subscriptionId/resourceGroups/$resourceGroup/providers/Microsoft.ContainerRegistry/registries/$registryName"
taskId="$registryId/tasks/$taskName"
```

Repeat the checks for each subscription, registry, task, and calling identity your workflows use.

## Detect callers that need a permission update

Identify requests that invoke `scheduleRun` with `taskName`, then check each caller's effective permissions on the referenced task.

### Inventory task and request configuration

Review your scripts, CI/CD pipelines, REST API clients, SDKs, and automation templates for `scheduleRun` requests that specify `taskName`.

As an administrator with task read access, list stored tasks in the registry so you can map each referenced task name to its resource ID:

```azurecli
az acr task list \
    --registry "$registryName" \
    --resource-group "$resourceGroup" \
    --query "[].{name:name,status:status,id:id}" \
    --output table
```

For each workflow that calls `scheduleRun` with `taskName`, record the referenced task resource ID (`$taskId`) and calling principal object ID. Include infrequent, deployment-time, and emergency runbooks.

### Check effective permission on each task

Ask an access administrator to inspect the calling identity's role assignments at the task scope (including inherited assignments and group memberships):

```azurecli
az role assignment list \
    --assignee "$principalObjectId" \
    --scope "$taskId" \
    --include-inherited \
    --include-groups \
    --output table
```

Note

If the environment doesn't have Microsoft Graph read access to expand groups, pass `--assignee-object-id "$principalObjectId"` without `--include-groups` and check any group assignments separately. Also check for Azure [deny assignments](/en-us/azure/role-based-access-control/deny-assignments).

Compare each assigned role against the built-in roles table. For any custom role, inspect its `actions` and `notActions` to verify whether `Microsoft.ContainerRegistry/registries/tasks/write` is granted:

```azurecli
az role definition list \
    --subscription "$subscriptionId" \
    --name "<custom-role-name-or-id>" \
    --output json
```

| Inspection result | Next step |
| --- | --- |
| The caller has an effective role granting `Microsoft.ContainerRegistry/registries/tasks/write` covering `$taskId`, with no `notActions` exclusion or deny assignment. | The caller already has the required task write permission. Continue to Validate the migration. |
| The caller only has `Microsoft.ContainerRegistry/registries/scheduleRun/action` (for example, via a custom role) and lacks `Microsoft.ContainerRegistry/registries/tasks/write` on `$taskId`. | Have an authorized administrator update the caller's permissions before April 4, 2027, using Assign task write permission. |

## Assign task write permission

For callers that need a permission update, choose between assigning a built-in role (at task or registry scope) or updating an existing custom role. Keep the caller's existing registry-level `Microsoft.ContainerRegistry/registries/scheduleRun/action` permission, because `scheduleRun` is a registry-level action.

Important

Granting `Microsoft.ContainerRegistry/registries/tasks/write` allows the identity to modify the task definition (including steps, source context, and identity references), not just trigger runs. Scope assignments as narrowly as your workflow allows, and prefer task scope (`$taskId`) when a caller only needs to run specific existing tasks.

### Option 1: Assign a built-in role

Assign the built-in **Container Registry Tasks Contributor** role.

- **Task scope (least privilege for triggering a specific task):** If the caller already has `scheduleRun/action` at registry scope through an existing custom role and only needs to trigger specific tasks, assign **Container Registry Tasks Contributor** at `$taskId`:

```azurecli
az role assignment create \
    --subscription "$subscriptionId" \
    --assignee-object-id "$principalObjectId" \
    --assignee-principal-type ServicePrincipal \
    --role "Container Registry Tasks Contributor" \
    --scope "$taskId"
```

- **Registry scope:** If the caller manages or triggers tasks across the registry, assign **Container Registry Tasks Contributor** at `$registryId`. This role grants `scheduleRun/action`, `tasks/write`, `tasks/read`, `agentpools/read`, and `registries/read`:

```azurecli
az role assignment create \
    --subscription "$subscriptionId" \
    --assignee-object-id "$principalObjectId" \
    --assignee-principal-type ServicePrincipal \
    --role "Container Registry Tasks Contributor" \
    --scope "$registryId"
```

For a user or group, use its object ID and change `--assignee-principal-type` to `User` or `Group`.

### Option 2: Update your existing custom role

If you already manage a custom role for ACR task callers and prefer not to grant broader task management permissions across the registry, add `Microsoft.ContainerRegistry/registries/tasks/write` to that custom role's `actions` array while keeping its assignable scope as narrow as possible.

Export the current role definition:

```azurecli
az role definition list \
    --subscription "$subscriptionId" \
    --name "<custom-role-name-or-id>" \
    --query "[0]" \
    --output json > acr-task-role.json
```

Verify `acr-task-role.json` is the intended custom role, add `"Microsoft.ContainerRegistry/registries/tasks/write"` to `permissions[0].actions`, ensure `notActions` doesn't exclude it, and review which identities currently hold this role before updating:

```azurecli
az role definition update \
    --subscription "$subscriptionId" \
    --role-definition acr-task-role.json
```

Make sure the role assignment covers the target task (`$taskId` or a parent scope such as `$registryId`). For more information, see [Azure Container Registry custom roles](container-registry-rbac-custom-roles).

## Validate the migration

Test by using the identity that submits the `scheduleRun` request. Allow time for Azure RBAC propagation, and then refresh the caller's sign-in or access token before testing. For details, see [Troubleshoot Azure RBAC](/en-us/azure/role-based-access-control/troubleshooting).

1. Confirm `Microsoft.ContainerRegistry/registries/tasks/write` is present in the caller's effective role assignments on `$taskId`.
2. In a test environment, send the `scheduleRun` request using the same calling identity, API version, and `taskName` payload.
3. Confirm the request returns HTTP `200` and queues the run on the expected task.
4. Repeat for each calling identity and task referenced by `scheduleRun`.

Note

Before April 4, 2027, confirm `tasks/write` access through role assignment inspection and retest your workflows. After enforcement begins, repeat the affected requests to verify end-to-end authorization.

Use these expected outcomes when validating after enforcement:

| Scenario | Expected result |
| --- | --- |
| A `scheduleRun` request specifies `taskName`, and the caller has `scheduleRun/action` on the registry but lacks `tasks/write` on the referenced task. | The request fails with HTTP `403` (`LinkedAuthorizationFailed`). Use an isolated test identity for validation and keep production access intact. |
| The caller has both `scheduleRun/action` on the registry and `tasks/write` on the referenced task (via task scope or parent scope). | The `scheduleRun` authorization check passes. Other task and runtime requirements still apply. |
| A `scheduleRun` request omits `taskName` (such as a quick build or quick run). | Existing `scheduleRun/action` and any `agentPoolName` requirements apply, with no task-write check. |

## Troubleshoot authorization failures

After enforcement, affected `scheduleRun` requests that specify `taskName` fail with HTTP `403` (`LinkedAuthorizationFailed`) when the caller lacks `Microsoft.ContainerRegistry/registries/tasks/write` on the referenced task.

If an affected request fails:

1. Record the HTTP status (`403`), error code (`LinkedAuthorizationFailed`), and full error message. Confirm the message references action `Microsoft.ContainerRegistry/registries/tasks/write` and scope `.../registries/<registryName>/tasks/<taskName>`.
2. Verify the object ID and tenant of the calling identity that submitted the `scheduleRun` request, along with the subscription, registry, and task name.
3. Recheck direct, inherited, and group-based assignments on `$taskId`, including `notActions` exclusions and deny assignments.
4. Have an access administrator add or fix the role assignment, wait for RBAC propagation, refresh the caller's token, and retry the request.

### Contact support

If the failure persists, [open an ACR support request](https://aka.ms/acr/support/create-ticket). Include:

- The subscription, registry resource ID, and task resource ID (`$taskId`).
- The calling principal object ID and tenant ID.
- The API operation (`scheduleRun`), API version, UTC failure time, and request or correlation ID from the response.
- The HTTP status, error code, and complete error message.
- A copy of the request body with secrets removed, showing `taskName`, the role definitions and assignment scopes you checked, and the validation steps you ran.

Remove access tokens, client secrets, registry passwords, source credentials, and other sensitive values before sharing this information with support.