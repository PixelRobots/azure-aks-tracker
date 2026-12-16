---
title: Pre-onboarding checks and troubleshooting for Azure Arc-enabled Kubernetes - Azure Arc | Microsoft Learn
description: Verify your tools, access, permissions, and network readiness before onboarding Azure Arc-enabled Kubernetes.
canonicalUrl: https://learn.microsoft.com/en-us/azure/azure-arc/kubernetes/troubleshooting-prerequisites
platformId: dcd54249-1075-7540-44c0-e1c711a87e46
source_path: articles/azure-arc/kubernetes/troubleshooting-prerequisites.md
---

# Pre-onboarding checks and troubleshooting for Azure Arc-enabled Kubernetes - Azure Arc

Use this checklist to verify your environment before connecting a Kubernetes cluster to Azure Arc or when troubleshooting an onboarding attempt. These checks cover your local tools, Azure account and permissions, Kubernetes access and health, and network configuration. They aren't a comprehensive validation. For issues involving customer-managed infrastructure, including Kubernetes clusters and networking, contact your administrator or Kubernetes provider.

## Azure CLI setup

Before onboarding or troubleshooting an onboarding attempt:

- Install the latest supported version of [Azure CLI](/en-us/cli/azure/install-azure-cli).
- Install the latest supported version of the **connectedk8s** extension as described in the [Azure Arc-enabled Kubernetes quickstart](quickstart-connect-cluster#prerequisites).
- [Sign in to Azure CLI](/en-us/cli/azure/authenticate-azure-cli-interactively) and select the subscription you want to use.

Check your Azure CLI version, sign in, and verify your Azure account:

```azurecli
az version
az login
az account show --query "{subscription:id,tenant:tenantId}" --output yaml
```

Confirm that Azure CLI is using the tenant and subscription you want to use before continuing. To upgrade Azure CLI, follow the [Azure CLI upgrade instructions](/en-us/cli/azure/update-azure-cli).

If the **connectedk8s** extension isn't installed, run:

```azurecli
az extension add --name connectedk8s
```

If the extension is already installed, update it:

```azurecli
az extension update --name connectedk8s
```

Verify the extension:

```azurecli
az extension show --name connectedk8s --query "{name:name,version:version}" --output yaml
```

## Kubernetes access

Run kubectl separately from Azure CLI to verify Kubernetes access. By default, kubectl uses the current context in the default kubeconfig. If the **connectedk8s** command uses the same default kubeconfig and context, run:

```console
kubectl config current-context
kubectl get --raw=/version
kubectl get --raw="/readyz?verbose"
kubectl auth can-i "*" "*" --all-namespaces
kubectl get nodes
```

If you run a **connectedk8s** command with `--kube-config` or `--kube-context`, use the corresponding `--kubeconfig` and `--context` values in each kubectl check:

```console
kubectl --kubeconfig "<path>" --context "<context>" config get-contexts "<context>"
kubectl --kubeconfig "<path>" --context "<context>" get --raw=/version
kubectl --kubeconfig "<path>" --context "<context>" get --raw="/readyz?verbose"
kubectl --kubeconfig "<path>" --context "<context>" auth can-i "*" "*" --all-namespaces
kubectl --kubeconfig "<path>" --context "<context>" get nodes
```

Expected results:

- The current or named context identifies the cluster you intend to onboard.
- `/version` returns Kubernetes version data, confirming API-server access.
- `/readyz?verbose` reports that the API server is ready.
- The authorization check returns `yes`, indicating broad Kubernetes resource access. Treat this result as a preliminary check because it doesn't independently verify every namespaced and cluster-scoped permission used by the Arc agent chart. Use the `cluster-admin` role or an approved equivalent as described in Minimum onboarding permissions.
- The node list shows the intended cluster nodes with a `Ready` status.

If a check fails:

- For a missing or unintended context, get the correct kubeconfig from the cluster administrator.
- For a timeout or TLS error, check the network path, proxy, and certificate trust to the API server.
- For an authentication error, refresh the credentials.
- If a readiness, authorization, or node check returns `Forbidden`, use an approved identity that meets the [Azure Arc-enabled Kubernetes cluster registration permissions](/en-us/azure/architecture/hybrid/arc-hybrid-kubernetes#cluster-registration), or contact the cluster administrator.

## Minimum onboarding permissions

Azure and Kubernetes permissions are separate:

- **Azure:** Assign the connecting identity the [Kubernetes Cluster - Azure Arc Onboarding](/en-us/azure/role-based-access-control/built-in-roles/containers#kubernetes-cluster---azure-arc-onboarding) role at the intended resource-group scope. The identity also needs read access to the existing resource group.
- **Kubernetes:** Use an approved onboarding identity with [`cluster-admin`](/en-us/azure/architecture/hybrid/arc-hybrid-kubernetes#cluster-registration), or an organization-defined equivalent that can create the resources in the Arc agent chart. Don't retain `cluster-admin` access after onboarding or troubleshooting.

## Verify resource-provider registration

Verify that the required resource providers are registered in the subscription you want to use:

```azurecli
az provider show --namespace Microsoft.Kubernetes --query registrationState --output tsv
az provider show --namespace Microsoft.KubernetesConfiguration --query registrationState --output tsv
```

Both commands must return `Registered`. If a provider isn't registered, follow the [provider registration steps](quickstart-connect-cluster#register-providers-for-azure-arc-enabled-kubernetes).

## Check network configuration

Apply the [Azure Arc-enabled Kubernetes network requirements](network-requirements). Work with the cluster or network administrator for DNS, firewall, outbound proxy, private routing, and provider-specific connectivity changes.

## Protect diagnostic data

Before you share command output or diagnostic files, review them and remove any kubeconfig contents, tokens, certificates, private keys, or proxy credentials. Share diagnostic files only through an Azure support request.

After these checks pass, continue with the [Azure Arc-enabled Kubernetes connection quickstart](quickstart-connect-cluster). If onboarding fails, follow [Diagnose connection issues](diagnose-connection-issues). For problems after onboarding, use the [Azure Arc platform troubleshooting guidance](troubleshooting).