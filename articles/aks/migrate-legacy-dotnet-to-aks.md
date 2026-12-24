---
title: Migrate a .NET Framework App to AKS - Azure Kubernetes Service | Microsoft Learn
description: Move an ASP.NET app from IIS to a Windows Server 2025 container, push the image to Azure Container Registry, and run the app on Azure Kubernetes Service.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks/migrate-legacy-dotnet-to-aks
platformId: 079d99f4-bab5-5e88-af16-4335472ce307
source_path: articles/aks/migrate-legacy-dotnet-to-aks.md
---

# Migrate a .NET Framework App to AKS - Azure Kubernetes Service

Move an ASP.NET application that runs on Internet Information Services (IIS) to a Windows container on Azure Kubernetes Service (AKS). In this guide, you copy the app's files from the IIS server, build and test a container image, create the Azure resources, push the image to Azure Container Registry, and verify the app in the cluster.

Note

This guide moves an app off a Windows server and onto an AKS Windows node pool without changing the app's code. If you have the source code, build the image from source instead, so a pipeline can rebuild the app and its dependencies. The [ASP.NET Docker sample](https://github.com/microsoft/dotnet-framework-docker/tree/main/samples/aspnetapp) shows a Dockerfile that builds from source. To decide whether to port the app to modern .NET instead, see Choose a migration path.

This guide uses Kubernetes 1.36 with a Windows Server 2025 node pool. Windows Server 2022 node pools aren't supported in Kubernetes 1.37 and later, so starting on Windows Server 2025 avoids a second OS migration when you upgrade the cluster. For support dates, see [Supported Kubernetes versions in AKS](supported-kubernetes-versions) and [Windows OS versions on AKS](windows-best-practices#windows-os-version).

## Prerequisites

- An ASP.NET app that runs on IIS, and administrator access to the IIS server or a release package that contains the app's published files.
- If you don't have an Azure account, create a [free account](https://azure.microsoft.com/pricing/purchase-options/azure-account?cid=msft_learn) before you begin.
- Permission to create resources and role assignments in the subscription, such as the Owner role. The cluster uses a role assignment to pull images from your registry.
- A Windows build host running Windows Server 2025, or Windows 11 version 24H2 or later. A Windows Server 2022 machine can't run Windows Server 2025 container images. For details, see [Windows container version compatibility](/en-us/virtualization/windowscontainers/deploy-containers/version-compatibility).
- Docker on the build host, set to run Windows containers. To install it, see [Prep Windows for containers](/en-us/virtualization/windowscontainers/quick-start/set-up-environment).
- The [Azure CLI](/en-us/cli/azure/install-azure-cli-windows) version 2.87.0 or later on the build host. To install `kubectl`, run the [`az aks install-cli`](/en-us/cli/azure/aks#az-aks-install-cli) command.

Run the commands in this guide in PowerShell.

## Choose a migration path

You can move an ASP.NET app to AKS in two ways. This guide covers the first one.

| Path | Choose it when | Trade-offs |
| --- | --- | --- |
| **Run the app in a Windows container (this guide)** | The app depends on IIS features, COM or native components, or Windows authentication, or you need to move it without changing code. | The app keeps its .NET Framework and Windows dependencies, and it runs on Windows nodes, where [some Kubernetes features work differently](windows-vs-linux-containers). |
| **Port the app to modern .NET and run it in Linux containers** | Most of the app is managed code, and you can spend time porting and testing it. | You replace IIS-specific features and Windows-only dependencies. Start with the [.NET Framework porting guide](/en-us/dotnet/core/porting/framework-overview) or [GitHub Copilot modernization in Copilot CLI](/en-us/dotnet/azure/migration/appmod/copilot-cli-support). |

Consider re-architecting the app instead of containerizing it if the app needs heavy changes to run in a container, such as removing machine-level registry writes or local file storage, or if you want to split it into smaller services.

## Assess the application

This guide covers ASP.NET apps that run on .NET Framework 4.x. The Windows Server 2025 ASP.NET image includes .NET Framework 4.8.1, which [runs apps built for any .NET Framework 4 version](https://github.com/microsoft/dotnet-framework-docker/blob/main/README.aspnet.md#version-compatibility). The configuration builders that this guide uses to load secrets at runtime are [available in .NET Framework 4.7.1 and later](/en-us/aspnet/config-builder). They're part of the .NET Framework runtime, so they should also work for apps that target an earlier 4.x version when the apps run on .NET Framework 4.8.1. If your app targets a version earlier than 4.7.1, test the secrets steps in this guide with your app before you migrate. To check which version your app targets, open its `web.config` and find the `targetFramework` attribute on the `httpRuntime` element. If the attribute is missing, ASP.NET runs the app with [.NET Framework 4.0 behavior](https://devblogs.microsoft.com/dotnet/all-about-httpruntime-targetframework/).

This guide doesn't cover apps that run on .NET Framework 3.5 or earlier, because the [supported ASP.NET image tags](https://github.com/microsoft/dotnet-framework-docker/blob/main/README.aspnet.md#full-tag-listing) don't include those versions. For those apps, [retarget to .NET Framework 4.8.1](/en-us/dotnet/framework/migration-guide/) or [port to modern .NET](/en-us/dotnet/core/porting/framework-overview), which can run in Linux containers.

Review the running application or its release documentation before you build an image. Published files don't capture every setting on an IIS server. Use the [Windows container migration checklist](/en-us/virtualization/windowscontainers/quick-start/lift-shift-to-containers) alongside these checks:

| Area | What to check |
| --- | --- |
| **Runtime and IIS** | Record the .NET Framework version, application pool settings and bitness, site bindings, virtual directories, IIS modules, ISAPI filters, and rewrite rules. Identify which settings your container needs to reproduce. |
| **Authentication and dependencies** | Record the identity the application runs as, how users sign in, the systems it connects to, and any native DLLs or COM components it needs, including whether they're 32-bit. If the application uses Windows Integrated Authentication (Kerberos or NTLM) or other Active Directory resources, assess [group Managed Service Accounts on AKS](use-group-managed-service-accounts) before you migrate, or consider moving sign-in to Microsoft Entra ID. |
| **Machine state and Windows services** | Check whether the app writes machine-level registry keys or depends on scheduled tasks, Windows services, performance counters, or the print spooler. A replaced container starts again from the image, so move machine state into configuration or external storage. Decide where background work runs, such as a separate container or a Kubernetes [CronJob](https://kubernetes.io/docs/concepts/workloads/controllers/cron-jobs/). |
| **Configuration and data** | Identify configuration values, credentials, writable directories, file uploads, and session state. Decide what to supply at deployment time and where to keep data that must outlast a container. For example, use Azure Cache for Redis or SQL Server for session state, and Azure Files or Azure Blob Storage for files. |
| **Networking** | Record the ports the app listens on and the endpoints it connects to. Check whether it uses UDP, random ephemeral ports, or expects a fixed IP address. Pods get new IP addresses when they're replaced, so plan to reach the app through Kubernetes services and DNS names. If the cluster restricts outbound traffic, plan the [outbound rules](outbound-rules-control-egress) the app's dependencies need. |
| **Licensing** | Check whether licenses for the app or its components are tied to a machine name, hardware, or IP address. Containers get new names and addresses when they're replaced, so you might need a different license model from the vendor. |
| **Health and behavior** | Identify an HTTP path that can report readiness without requiring a sign-in. Record the user journeys you use to verify the app, including a request that exercises a backend dependency. |
| **FIPS policy** | Check whether the IIS server enforces FIPS mode. If it does, the `Enabled` value under `HKLM\SYSTEM\CurrentControlSet\Control\Lsa\FipsAlgorithmPolicy` is `1`. [Windows Server 2025 node pools have FIPS enabled](enable-fips-nodes#supported-os-versions), but the container doesn't use the node's setting. If the IIS server enforces FIPS mode, set it in the container image, as shown in Build and test the container image. |

If you're using an AI agent to help with the migration, give it this inventory and the target environment you approved. Have it stop and ask when it can't confirm an input, such as the target version, port, readiness path, or node OS version. Don't share secret values with the agent. Set them in Key Vault yourself. Review the files the agent creates, such as the `Dockerfile`, the `web.config` changes, and the manifest, before it pushes an image or changes the cluster. Keep any decision to expose an endpoint, switch traffic, or delete resources separate from the test deployment.

## Prepare the application files

1. In an elevated PowerShell session on the IIS server, list the sites. Note the name and physical path of the site you're migrating.

    ```powershell
    Get-IISSite
    ```
2. Check the settings of the site's application pool. Replace `<site-name>` with the name of your site. The base image in this guide runs apps in an application pool that uses .NET CLR version 4.0, integrated pipeline mode, and 64-bit processes. If your application pool uses different settings, add steps to the Dockerfile that configure the container's application pool to match.

    ```powershell
    $poolName = (Get-IISSite -Name '<site-name>').Applications['/'].ApplicationPoolName
    Get-IISAppPool -Name $poolName |
      Select-Object Name, ManagedRuntimeVersion, ManagedPipelineMode, Enable32BitAppOnWin64
    ```
3. On the build host, create a build folder with a `site` subfolder. The `site` folder holds the files that IIS serves in the container. This guide uses `legacy-aspnet` as an example name for the build folder, the container image, and the Kubernetes resources. Use a name that identifies your app.

    ```powershell
    New-Item -ItemType Directory -Path legacy-aspnet\site -Force | Out-Null
    Set-Location legacy-aspnet
    ```
4. Copy the site's files into the `site` folder, including its `bin` folder. If the build host is also the IIS server, replace `<physical-path>` with the path you noted and run the following command. Otherwise, copy the files by using your approved file transfer method or extract them from your release package.

    ```powershell
    Copy-Item -Path '<physical-path>\*' -Destination .\site -Recurse
    ```
5. Check that the site's contents are at the root of `site`, not in a second nested folder. If the site has virtual directories that point outside its physical path, copy those files too and plan how the container will serve them.
6. Remove credentials, private keys, and environment-specific connection strings from the staged files, including `web.config`. In `web.config`, keep each entry and replace its value with a placeholder, such as `set-at-runtime`. In the next section, you configure the app to read the real values at runtime. Confirm that the staged files and any custom build steps don't put secrets in the image.

## Configure the app to read secrets at runtime

If you removed secrets from `web.config`, the app still needs them, but they shouldn't go back into the image. A secret built into an image is exposed to anyone who can pull the image, and you can't rotate it without rebuilding and redeploying the image. The [AKS pod security best practices](developer-best-practices-pod-security#limit-credential-exposure) recommend keeping credentials out of code and container images, and storing them in a vault such as Azure Key Vault. Key Vault controls who can read each secret, and you can [turn on logging](/en-us/azure/key-vault/general/overview#monitor-access-and-use) to see when secrets are accessed. Because the values come from outside the image, you can also run the same image in each environment, such as test and production, with that environment's secrets.

Kubernetes doesn't support [mounting a single file into a Windows container](https://kubernetes.io/docs/concepts/storage/windows-storage/), so you can't use a volume to replace `web.config` in the pod. Instead, keep `web.config` in the image and have it read the secret values when the app starts.

[Configuration builders](/en-us/aspnet/config-builder), available in .NET Framework 4.7.1 and later, replace values in `web.config` from an external source. In this guide, you store each secret in Azure Key Vault. The [Secrets Store CSI Driver](csi-secrets-store-driver) syncs the secrets into a Kubernetes Secret, and the pod passes them to the container as environment variables. ServiceMonitor, the entry point of the ASP.NET container image, passes the container's environment variables to the IIS `DefaultAppPool`. The `EnvironmentConfigBuilder` then replaces each value in `web.config` with the environment variable of the same name. You add two assemblies to the app's `bin` folder and edit `web.config`. You don't need to recompile the app.

The app reads secrets from environment variables because Windows containers [can't map volume permissions to identities inside the container](https://kubernetes.io/docs/concepts/storage/windows-storage/), so the IIS app pool identity might not be able to read secret files mounted into the pod.

If your app doesn't use any secrets, skip this section and Store secrets in Azure Key Vault.

1. Download the configuration builder packages from NuGet and copy their assemblies into the app's `bin` folder.

    ```powershell
    New-Item -ItemType Directory -Path .\site\bin -Force | Out-Null
    foreach ($package in 'Microsoft.Configuration.ConfigurationBuilders.Base',
                         'Microsoft.Configuration.ConfigurationBuilders.Environment') {
      $id = $package.ToLower()
      Invoke-WebRequest -OutFile "$package.zip" `
        -Uri "https://api.nuget.org/v3-flatcontainer/$id/3.0.0/$id.3.0.0.nupkg"
      Expand-Archive -Path "$package.zip" -DestinationPath "packages\$package" -Force
      Copy-Item -Path "packages\$package\lib\Net471\*.dll" -Destination .\site\bin
    }
    ```
2. Edit `site\web.config` to add the configuration builder. The following sample shows only the elements to add or change. It declares the `configBuilders` section, defines a builder that reads environment variables, and sets the `OrdersDb` connection string to a placeholder value. When the app runs in the pod, the builder replaces the placeholder with the value of the `OrdersDb` environment variable. Merge these elements into your existing `web.config` rather than replacing the file. `configSections` must be the first element inside `configuration`. If your `web.config` already has a `configSections` element, add the `section` element to it.

    ```xml
    <configuration>
      <configSections>
        <section name="configBuilders"
          type="System.Configuration.ConfigurationBuildersSection, System.Configuration, Version=4.0.0.0, Culture=neutral, PublicKeyToken=b03f5f7f11d50a3a"
          restartOnExternalChanges="false" requirePermission="false" />
      </configSections>
      <configBuilders>
        <builders>
          <add name="Environment"
            type="Microsoft.Configuration.ConfigurationBuilders.EnvironmentConfigBuilder, Microsoft.Configuration.ConfigurationBuilders.Environment" />
        </builders>
      </configBuilders>
      <connectionStrings configBuilders="Environment">
        <add name="OrdersDb" connectionString="set-at-runtime" providerName="System.Data.SqlClient" />
      </connectionStrings>
    </configuration>
    ```

    At startup, the builder replaces the value of each `connectionStrings` entry whose name matches an environment variable. If no variable matches, the placeholder stays. To do the same for `appSettings`, add `configBuilders="Environment"` to the `appSettings` element. ServiceMonitor passes environment variables only to the `DefaultAppPool`, which runs the default site in the base image, as described in [EnvironmentConfigBuilder](/en-us/aspnet/config-builder#environmentconfigbuilder).

## Build and test the container image

1. In the `legacy-aspnet` folder, create a file named `Dockerfile` with no file extension and add the following content. The base image includes IIS, ASP.NET, and .NET Framework 4.8.1 on Windows Server 2025. If your app needs extra IIS modules or machine-level settings, add the steps to install or configure them.

    ```dockerfile
    FROM mcr.microsoft.com/dotnet/framework/aspnet:4.8.1-windowsservercore-ltsc2025
    WORKDIR C:/inetpub/wwwroot
    COPY site/ ./
    ```

    If the IIS server enforces FIPS mode, add the following line after the `FROM` line. With this setting, .NET Framework blocks cryptography classes that aren't FIPS validated, as it did on the IIS server.

    ```dockerfile
    RUN reg add "HKLM\SYSTEM\CurrentControlSet\Control\Lsa\FipsAlgorithmPolicy" /v Enabled /t REG_DWORD /d 1 /f
    ```
2. Build the image. The first build downloads the base image, which can take several minutes.

    ```powershell
    docker build --pull -t legacy-aspnet:local .
    ```
3. Start the container in the background.

    ```powershell
    docker run -d --rm --name legacy-aspnet-local -p 8080:80 legacy-aspnet:local
    ```
4. Send a request to the app. The response should have status code `200` and include your app's home page. If the request fails right after the container starts, wait a few seconds and try again. Also check the readiness path and a representative request. Locally, the app uses the placeholder values in `web.config`, so pages that need a secret, such as a database connection, can fail. To test with a value, add `-e OrdersDb=<test-value>` to the `docker run` command. Use a test value, not a production secret.

    ```powershell
    Invoke-WebRequest -Uri http://localhost:8080/ -UseBasicParsing |
      Select-Object StatusCode, Content
    ```
5. Stop the container. Because it started with `--rm`, Docker also removes it.

    ```powershell
    docker stop legacy-aspnet-local
    ```

## Create the Azure resources

If you already have an AKS cluster running Kubernetes 1.36 or later with a Windows Server 2025 node pool, you can use it. Set the variables in step 2 to your existing names, and skip steps 3 through 6. Ensure the cluster can [pull images from your registry](cluster-container-registry-integration). If the cluster doesn't have the [Azure Key Vault provider for Secrets Store CSI Driver](csi-secrets-store-driver#update-an-existing-aks-cluster) add-on, enable it with autorotation after you set the variables:

```powershell
az aks enable-addons --addons azure-keyvault-secrets-provider `
  --name $clusterName --resource-group $resourceGroup --enable-secret-rotation
```

1. [Sign in to Azure](/en-us/cli/azure/authenticate-azure-cli). If you have more than one subscription, select the one to use.

    ```powershell
    az login
    ```

    ```powershell
    az account set --subscription '<subscription-id>'
    ```
2. Set the names for your resources. These values are examples for this walkthrough. For your migration, use names that identify your app and follow your organization's naming conventions. Registry and key vault names must be globally unique, so the following examples add a random number.

    ```powershell
    $location = 'eastus2'
    $resourceGroup = 'rg-legacy-aspnet'
    $clusterName = 'aks-legacy-aspnet'
    $registryName = "legacyaspnet$(Get-Random -Minimum 10000 -Maximum 99999)"
    $keyVaultName = "kv-legacy-aspnet-$(Get-Random -Minimum 10000 -Maximum 99999)"
    $namespace = 'legacy-aspnet'
    $imageTag = 'v1'
    ```
3. Create a resource group.

    ```powershell
    az group create --name $resourceGroup --location $location
    ```
4. Create a container registry.

    ```powershell
    az acr create --resource-group $resourceGroup --name $registryName --sku Basic
    ```
5. Create an AKS cluster that runs Kubernetes 1.36 and can pull images from the registry. Windows node pools require the Azure Container Networking Interface (CNI) network plugin. The `azure-keyvault-secrets-provider` add-on installs the Secrets Store CSI Driver, which syncs Key Vault secrets into the cluster, and `--enable-secret-rotation` keeps the synced values current when secrets change in Key Vault. Creating the cluster can take several minutes.

    ```powershell
    az aks create `
      --resource-group $resourceGroup `
      --name $clusterName `
      --kubernetes-version 1.36 `
      --node-count 2 `
      --network-plugin azure `
      --attach-acr $registryName `
      --enable-addons azure-keyvault-secrets-provider `
      --enable-secret-rotation `
      --generate-ssh-keys
    ```
6. Add a Windows Server 2025 node pool. [Windows Server 2025 node pools require a FIPS-enabled image](enable-fips-nodes#supported-os-versions), so the command includes `--enable-fips-image`.

    ```powershell
    az aks nodepool add `
      --resource-group $resourceGroup `
      --cluster-name $clusterName `
      --name npwin `
      --os-type Windows `
      --os-sku Windows2025 `
      --enable-fips-image `
      --node-count 1
    ```
7. Get the cluster credentials. The command sets your current `kubectl` context to the cluster.

    ```powershell
    az aks get-credentials --resource-group $resourceGroup --name $clusterName
    ```
8. Check that the Windows node is `Ready` and shows `Windows2025` in the `OS-SKU` column.

    ```powershell
    kubectl get nodes -L kubernetes.azure.com/os-sku
    ```
9. Create a namespace for the app. If you're using an existing namespace, skip this step.

    ```powershell
    kubectl create namespace $namespace
    ```

## Store secrets in Azure Key Vault

In this section, you create a key vault, add the secrets that you removed from `web.config`, and let the cluster read them. The cluster uses the managed identity that the `azure-keyvault-secrets-provider` add-on creates. To give each app its own identity instead, see [Access with a Microsoft Entra Workload ID](csi-secrets-store-identity-access#access-with-a-microsoft-entra-workload-id).

1. Create a key vault. New key vaults use Azure role-based access control (Azure RBAC) by default.

    ```powershell
    az keyvault create --resource-group $resourceGroup --name $keyVaultName --location $location
    ```
2. Give your account permission to create secrets in the key vault.

    ```powershell
    $keyVaultId = az keyvault show --name $keyVaultName --query id -o tsv
    $myObjectId = az ad signed-in-user show --query id -o tsv
    az role assignment create --role "Key Vault Secrets Officer" `
      --assignee-object-id $myObjectId --assignee-principal-type User --scope $keyVaultId
    ```
3. Create a secret for each value that you replaced with a placeholder. Name each secret after its key in `web.config`, such as `OrdersDb`. Secret names can contain only [letters, numbers, and hyphens](/en-us/azure/azure-resource-manager/management/resource-name-rules#microsoftkeyvault). If the command fails with a permissions error, wait a few minutes for the role assignment to take effect, and then try again.

    ```powershell
    az keyvault secret set --vault-name $keyVaultName --name OrdersDb --value '<connection-string>'
    ```
4. Get the add-on's managed identity and your tenant ID. You use these values in the deployment manifest.

    ```powershell
    $identityObjectId = az aks show --resource-group $resourceGroup --name $clusterName `
      --query addonProfiles.azureKeyvaultSecretsProvider.identity.objectId -o tsv
    $identityClientId = az aks show --resource-group $resourceGroup --name $clusterName `
      --query addonProfiles.azureKeyvaultSecretsProvider.identity.clientId -o tsv
    $tenantId = az keyvault show --name $keyVaultName --query properties.tenantId -o tsv
    ```
5. Give the add-on's managed identity permission to read secrets in the key vault.

    ```powershell
    az role assignment create --role "Key Vault Secrets User" `
      --assignee-object-id $identityObjectId --assignee-principal-type ServicePrincipal `
      --scope $keyVaultId
    ```

## Push the image to Azure Container Registry

Pushing from the build host is the quickest way to get the image into your registry for this walkthrough. For ongoing deployments, build and push the image in a pipeline instead, so that every change is built, tested, and deployed the same way. To set up a pipeline, see [Build, test, and deploy containers to AKS using GitHub Actions](kubernetes-action) or [Deploy to AKS with Azure Pipelines](devops-pipeline). The pipeline's build agent must be able to run Windows Server 2025 containers, like the build host in this guide.

1. Sign in to the registry.

    ```powershell
    az acr login --name $registryName
    ```
2. Get the registry login server and construct the image reference.

    ```powershell
    $loginServer = az acr show --name $registryName --query loginServer -o tsv
    $image = "$loginServer/legacy-aspnet:$imageTag"
    ```
3. Tag the local image and push it to the registry. The first push uploads the Windows base layers, which can take several minutes.

    ```powershell
    docker tag legacy-aspnet:local $image
    ```

    ```powershell
    docker push $image
    ```

## Deploy the application to AKS

1. Decide whether you need the secrets parts of the manifest. If your app doesn't use secrets from Key Vault, remove the `SecretProviderClass` and the `env`, `volumes`, and `volumeMounts` sections from the manifest in the next step. If the app writes data that must persist across pod replacements, see [Storage options for AKS](concepts-storage), and check that the storage driver you choose supports Windows nodes.
2. In the `legacy-aspnet` folder, save the following manifest as `manifest.yaml`. The `SecretProviderClass` tells the Secrets Store CSI Driver which Key Vault secrets to fetch, and its `secretObjects` section [syncs them into a Kubernetes Secret](csi-secrets-store-configuration-options#sync-mounted-content-with-a-kubernetes-secret) named `legacy-aspnet-secrets`. The deployment sets the `OrdersDb` environment variable from that Kubernetes Secret. It also mounts the CSI volume, because the sync only happens while a pod mounts it, but the app doesn't read the mounted files. The node selector schedules the pod on Windows Server 2025 nodes, and the `ClusterIP` service doesn't create a public endpoint.

    ```yaml
    apiVersion: secrets-store.csi.x-k8s.io/v1
    kind: SecretProviderClass
    metadata:
      name: legacy-aspnet-keyvault
    spec:
      provider: azure
      secretObjects:
        - secretName: legacy-aspnet-secrets
          type: Opaque
          data:
            - objectName: OrdersDb
              key: OrdersDb
      parameters:
        usePodIdentity: "false"
        useVMManagedIdentity: "true"
        userAssignedIdentityID: "<identity-client-id>"
        keyvaultName: "<key-vault-name>"
        tenantId: "<tenant-id>"
        objects: |
          array:
            - |
              objectName: OrdersDb
              objectType: secret
    ---
    apiVersion: apps/v1
    kind: Deployment
    metadata:
      name: legacy-aspnet
    spec:
      replicas: 1
      selector:
        matchLabels:
          app: legacy-aspnet
      template:
        metadata:
          labels:
            app: legacy-aspnet
        spec:
          nodeSelector:
            kubernetes.io/os: windows
            kubernetes.azure.com/os-sku: Windows2025
          containers:
            - name: app
              image: "<image-reference>"
              ports:
                - containerPort: 80
              env:
                - name: OrdersDb
                  valueFrom:
                    secretKeyRef:
                      name: legacy-aspnet-secrets
                      key: OrdersDb
              startupProbe:
                httpGet:
                  path: /
                  port: 80
                periodSeconds: 10
                failureThreshold: 30
              readinessProbe:
                httpGet:
                  path: /
                  port: 80
              livenessProbe:
                httpGet:
                  path: /
                  port: 80
                periodSeconds: 20
                failureThreshold: 3
              volumeMounts:
                - name: keyvault
                  mountPath: 'C:\keyvault'
                  readOnly: true
          volumes:
            - name: keyvault
              csi:
                driver: secrets-store.csi.k8s.io
                readOnly: true
                volumeAttributes:
                  secretProviderClass: legacy-aspnet-keyvault
    ---
    apiVersion: v1
    kind: Service
    metadata:
      name: legacy-aspnet
    spec:
      type: ClusterIP
      selector:
        app: legacy-aspnet
      ports:
        - port: 80
          targetPort: 80
    ```

    The [startup probe](https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/) gives IIS up to five minutes to start, and Kubernetes doesn't run the other probes until it passes. The readiness probe keeps traffic away from the pod until the home page responds, and the liveness probe restarts the container if the app stops responding. If your home page requires sign-in, point the probes at a page that doesn't. For the liveness probe, use a page that doesn't call a database or other backend, so an outage elsewhere doesn't restart the container.

    For each secret you created, add an entry under `array`, a matching entry under `secretObjects``data`, and an environment variable. The environment variable name must match the key in `web.config`.
3. Replace the placeholders with your values.

    ```powershell
    (Get-Content manifest.yaml) `
      -replace '<image-reference>', $image `
      -replace '<identity-client-id>', $identityClientId `
      -replace '<key-vault-name>', $keyVaultName `
      -replace '<tenant-id>', $tenantId |
      Set-Content manifest.yaml
    ```
4. Apply the manifest.

    ```powershell
    kubectl apply --namespace $namespace -f manifest.yaml
    ```

## Validate the migration

1. Wait for the deployment to become ready. The first image pull on a Windows node can take several minutes.

    ```powershell
    kubectl rollout status deployment/legacy-aspnet --namespace $namespace --timeout=15m
    ```
2. Check that the pod is running on a Windows node. The `NODE` column shows a node from the Windows pool, such as `aksnpwin000000`.

    ```powershell
    kubectl get pods --namespace $namespace -l app=legacy-aspnet -o wide
    ```
3. Check that the CSI driver synced the Key Vault secrets into the Kubernetes Secret. The `DATA` column shows the number of keys, such as `1` for `OrdersDb`. The command doesn't show secret values.

    ```powershell
    kubectl get secret legacy-aspnet-secrets --namespace $namespace
    ```
4. [Forward a local port](https://kubernetes.io/docs/reference/kubectl/generated/kubectl_port-forward/) to the service. Leave the command running.

    ```powershell
    kubectl port-forward --namespace $namespace service/legacy-aspnet 8080:80
    ```
5. In a second PowerShell window, send a request to the app. The response should have status code `200` and include your app's home page. Repeat the checks you ran against the local container, and also test sign-in, backend connectivity, and any file or session behavior the app relies on. When you're done, return to the first window and stop port forwarding with Ctrl+C.

    ```powershell
    Invoke-WebRequest -Uri http://localhost:8080/ -UseBasicParsing |
      Select-Object StatusCode, Content
    ```
6. If the app doesn't become ready, inspect pod events and container output.

    ```powershell
    kubectl describe pods --namespace $namespace -l app=legacy-aspnet
    ```

    ```powershell
    kubectl logs --namespace $namespace deployment/legacy-aspnet --container app
    ```

    Use the events and logs to match the problem to a likely cause:

    | Problem | What to check |
    | --- | --- |
    | **Image pull error** | The image reference and [cluster pull access](cluster-container-registry-integration). |
    | **Image pull or Key Vault mount times out** | On a cluster that restricts outbound traffic, the cluster's [outbound rules](outbound-rules-control-egress). |
    | **Pod is pending** | Whether the Windows node is ready and matches the node selector. |
    | **Pod stays in `ContainerCreating` with a mount error** | The values in the `SecretProviderClass` and the managed identity's role assignment on the key vault. |
    | **Pod shows `CreateContainerConfigError`** | Whether the `secretObjects` section creates the Kubernetes Secret and the key that the environment variable references. |
    | **Container fails to start** | Whether the base image matches the node's Windows Server version. |
    | **Readiness probe fails** | The probe path, the port, and any dependencies the app needs. |
    | **App runs but uses the placeholder values** | Whether each environment variable name exactly matches a key in `web.config`. |

## Move production traffic to AKS

The test deployment uses a `ClusterIP` service, so it isn't reachable from outside the cluster. For TLS and routing, run an ingress controller or gateway on the cluster's [Linux node pool](windows-best-practices#create-an-aks-cluster-with-linux-and-windows-node-pools) in front of the Windows pods. For routing options, see [Networking concepts for AKS](concepts-network).

Test the app through that routing and TLS configuration, and then move traffic gradually, for example with a blue-green or canary approach. Before you start, confirm how to send traffic back to the original IIS server and how to handle data written after cutover. Keep the IIS server running until you finish validating the migration.

## Monitor and update the application

To collect metrics and logs, see [Monitor AKS with Azure Monitor](monitor-aks). Check which of the app's logs reach the container's output, because `kubectl logs` shows only that output. If you need IIS logs or Windows Event Logs there, see [Windows container logging in Kubernetes](https://kubernetes.io/docs/concepts/windows/user-guide/#capturing-logs-from-workloads).

To update the app, build and test a new image, push it with a new tag, update `image` in the manifest, and repeat the deployment and validation steps. If an update fails, restore the previous image reference in the manifest and apply it again. Rolling back the workload doesn't reverse database or data changes, so verify those separately.

The app reads secret values when it starts. When you change a secret in Key Vault, the CSI driver updates the synced Kubernetes Secret at a later [rotation poll](csi-secrets-store-configuration-options#autorotation-and-secret-sync-overview). The poll interval is two minutes by default, and the update can take longer. Environment variables don't change in a running container, so restart the deployment only after the Kubernetes Secret updates. If you restart too early, the new pods get the old value. If you're using an existing cluster, [enable autorotation](csi-secrets-store-configuration-options#enable-autorotation-on-an-existing-aks-cluster) first.

1. Before you change the secret in Key Vault, note the Kubernetes Secret's resource version. The command doesn't show secret values.

    ```powershell
    kubectl get secret legacy-aspnet-secrets --namespace $namespace -o jsonpath='{.metadata.resourceVersion}'
    ```
2. Change the secret in Key Vault, and then run the previous command again until the resource version changes.
3. Restart the deployment.

    ```powershell
    kubectl rollout restart deployment/legacy-aspnet --namespace $namespace
    ```

## Clean up resources

When you finish testing, delete the test deployment, service, and `SecretProviderClass`. The CSI driver deletes the synced Kubernetes Secret when no pods use it.

```powershell
kubectl delete --namespace $namespace -f manifest.yaml
```

If you created the cluster, registry, and key vault only to try this guide, delete the resource group instead. Deleting the resource group deletes the cluster, the registry and its images, and the key vault. Key Vault keeps deleted vaults in a soft-deleted state for a retention period. For details, see [Key Vault soft-delete overview](/en-us/azure/key-vault/general/soft-delete-overview).

```powershell
az group delete --name $resourceGroup --yes --no-wait
```