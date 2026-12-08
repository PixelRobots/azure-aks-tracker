---
title: Istio Service Mesh Add-on CNI Troubleshooting - Azure | Microsoft Learn
description: Troubleshoot Istio CNI add-on issues in Azure Kubernetes Service (AKS) and restore reliable pod networking and sidecar startup. Follow these steps.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/extensions/istio-add-on-cni-troubleshooting
platformId: b424cdba-0a6e-1505-a335-fc739934960c
source_path: support/azure/azure-kubernetes/extensions/istio-add-on-cni-troubleshooting.md
---

# Istio Service Mesh Add-on CNI Troubleshooting - Azure

## Summary

This article helps you troubleshoot [Istio CNI](/en-us/azure/aks/istio-cni) issues in Azure Kubernetes Service (AKS) so you can resolve pod startup and traffic redirection problems quickly.

## Prerequisites

- Install the Azure CLI version 2.86.0 or later. You can run `az --version` to verify the version. To install or upgrade, see [Install Azure CLI](/en-us/cli/azure/install-azure-cli).
- The Kubernetes [kubectl](https://kubernetes.io/docs/reference/kubectl/overview/) CLI, or a similar tool to connect to the cluster

    Alternatively, you can install kubectl using Azure CLI by using the [az aks install-cli](/en-us/cli/azure/aks#az-aks-install-cli) command.
- Make sure that your Istio service mesh uses revision `asm-1-25` or a later version. To check the current revision, run the following command:

    ```azurecli
    az aks show --resource-group <resource-group-name> --name <cluster-name> --query 'serviceMeshProfile.istio.revisions'
    ```
- Make sure that Istio CNI is enabled in your cluster:

    ```azurecli
    az aks show --resource-group <resource-group-name> --name <cluster-name> --query "serviceMeshProfile.istio.components.proxyRedirectionMechanism" -o table
    ```

    The command output should be `CNIChaining`. If the add-on isn't enabled, refer to [this guide to Istio CNI](/en-us/azure/aks/istio-cni).

## Troubleshoot CNI DaemonSet provisioning issues

### Step 1: Verify that the Istio CNI DaemonSet is provisioned and ready

Check that the CNI DaemonSet is deployed and that all pods are running:

```bash
kubectl get daemonset azure-service-mesh-istio-cni-addon-node -n aks-istio-system
kubectl get pods -n aks-istio-system -l k8s-app=azure-service-mesh-istio-cni-addon-node
```

You should see a DaemonSet that has pods that run on each node in your cluster.

### Step 2: Check CNI DaemonSet pod logs

To identify any installation or configuration issues, examine the logs of the CNI DaemonSet pods:

```bash
kubectl logs -n aks-istio-system -l k8s-app=azure-service-mesh-istio-cni-addon-node
```

Look for error messages that are related to the following items:

- CNI plugin installation failures
- Network configuration errors
- Permission or file system issues
- Node-specific issues

### Step 3: Check for node taints and tolerations

Verify that the CNI DaemonSet can be scheduled on all nodes:

```bash
kubectl describe daemonset azure-service-mesh-istio-cni-addon-node -n aks-istio-system
kubectl get nodes -o wide
kubectl describe nodes
```

Look for node taints that might prevent CNI pod scheduling, and make sure that the DaemonSet has appropriate tolerations.

## Troubleshoot init container injection issues

### Step 1: Check whether istio-init containers are still injected

For newly created pods in the mesh, verify that `istio-init` containers are no longer present:

```bash
# Check a sample pod in an injected namespace
kubectl get pods -n $NAMESPACE -o jsonpath='{range .items[*]}{.metadata.name}{"\t"}{.spec.initContainers[*].name}{"\n"}{end}'
```

If `istio-init` containers are still being injected, CNI isn't working correctly.

### Step 2: Inspect pod events for CNI-related errors

Check pod events for any CNI plugin failures during pod startup:

```bash
kubectl describe pod $POD_NAME -n $NAMESPACE
```

Look for events that are related to the following items:

- Network setup failures
- CNI plugin errors
- Container creation issues

### Step 3: Verify istio-proxy sidecar startup

Check whether the `istio-proxy` sidecar container starts successfully without the init container:

```bash
kubectl logs $POD_NAME -n $NAMESPACE -c istio-proxy
```

If CNI is working correctly, the sidecar should start normally even without the `istio-init` container.

## Troubleshoot pod startup failures

If pods don't start, check for `istio-validation` init container errors:

```bash
kubectl logs $POD_NAME -n $NAMESPACE -c istio-validation
```

Look for "connection refused" error messages that indicate failures in traffic redirection setup.

## References

[Open-source Istio's CNI troubleshooting](https://istio.io/latest/docs/ops/diagnostic-tools/cni/)

**Third-party information disclaimer**

The third-party products that this article discusses are manufactured by companies that are independent of Microsoft. Microsoft makes no warranty, implied or otherwise, about the performance or reliability of these products.

**Third-party contact disclaimer**

Microsoft provides third-party contact information to help you find additional information about this topic. This contact information may change without notice. Microsoft does not guarantee the accuracy of third-party contact information.