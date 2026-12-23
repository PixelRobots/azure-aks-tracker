---
title: Use Taints on Member Clusters and Tolerations on Resource Placements in Azure Kubernetes Fleet Manager | Microsoft Learn
description: Learn how to use taints on MemberCluster resources and tolerations on ClusterResourcePlacement and ResourcePlacement resources in Azure Kubernetes Fleet Manager.
canonicalUrl: https://learn.microsoft.com/en-us/azure/kubernetes-fleet/use-taints-tolerations
platformId: 79fa5bd6-f995-d502-1378-6953183673d4
source_path: articles/kubernetes-fleet/use-taints-tolerations.md
---

# Use Taints on Member Clusters and Tolerations on Resource Placements in Azure Kubernetes Fleet Manager

**Applies to:** ✔️ Fleet Manager with hub cluster

This article explains how to add or remove taints on `MemberCluster` resources and use tolerations with resource placements in Azure Kubernetes Fleet Manager.

Taints and tolerations work together to ensure that member clusters receive only specified resources during resource distribution. Apply taints to `MemberCluster` resources to prevent the fleet scheduler from distributing placed resources to the member cluster. Apply tolerations to `ClusterResourcePlacement` or `ResourcePlacement` to allow resources to be distributed to the member cluster, even if the member cluster has a taint.

## Before you begin

- If you don't have an Azure account, create a [free account](https://azure.microsoft.com/pricing/purchase-options/azure-account?cid=msft_learn) before you begin.
- Read the conceptual overviews for [taints](concepts-fleet#taints) and [tolerations](concepts-resource-placement#using-tolerations).
- You must have a Fleet Manager with a hub cluster and member clusters. If you don't have this resource, follow [Quickstart: Create an Azure Kubernetes Fleet Manager resource and join member clusters](quickstart-create-fleet-and-members).
- You must have access to the Kubernetes API of the Fleet Manager hub cluster by following the steps in [Access the Kubernetes API for an Azure Kubernetes Fleet Manager hub cluster](access-fleet-hub-cluster-kubernetes-api).

## Add a taint to a member cluster

In this example, you add a taint to a `MemberCluster` resource `test-cluster-01`. Then you try to distribute resources to the member cluster by using a resource placement with a `PickAll` placement policy. The resources aren't distributed to the member cluster because of the taint.

1. After connecting to the Fleet Manager hub cluster, check if the `MemberCluster` has existing taints.

    ```bash
    kubectl get membercluster test-cluster-01 -o jsonpath='{.spec.taints}'
    ```

    If the query returns no results, the `MemberCluster` has no existing taints.
2. Apply a taint to the `MemberCluster`.

    For member clusters with no existing taints, use this one-line `patch` command.

    ```bash
    kubectl patch membercluster test-cluster-01 --type=merge -p \
      '{"spec":{"taints":[{"key":"test-key1","value":"test-value1","effect":"NoSchedule"}]}}'
    ```

    If the member cluster has existing taints you want to keep, append to the taints list. Save the following to a file named `member-taint.json`.

    ```json
    [
      {
        "op": "add",
        "path": "/spec/taints/-",
        "value": { "key": "test-key1", "value": "test-value1", "effect": "NoSchedule" }
      }
    ]
    ```

    Apply the patch to the cluster.

    ```bash
    kubectl patch membercluster test-cluster-01 --type=json --patch-file=member-taint.json
    ```
3. Validate the taint was applied to the `MemberCluster`.

    ```bash
    kubectl get membercluster test-cluster-01 -o jsonpath='{.spec.taints}'
    ```

    The output includes the taints present on the `MemberCluster`.

    ```output
    [{"effect":"NoSchedule","key":"test-key1","value":"test-value1"}]
    ```
4. Create a namespace on the Fleet Manager hub cluster.

    ```bash
    kubectl create ns test-ns
    ```

### Test resources aren't placed on tainted member cluster

::: zone pivot="cluster-scope"

1. Create a `ClusterResourcePlacement` to place the namespace on all members. Save the following to a file named `test-ns-crp-pick-all.yml`.

    ```yml
    apiVersion: placement.kubernetes-fleet.io/v1
    kind: ClusterResourcePlacement
    metadata:
      name: place-test-ns
    spec:
      resourceSelectors:
        - group: ""
          kind: Namespace
          version: v1          
          name: test-ns
      policy:
        placementType: PickAll
    ```
2. Apply the `ClusterResourcePlacement` by using the `kubectl apply` command.

    ```bash
    kubectl apply -f test-ns-crp-pick-all.yml
    ```
3. Verify that the namespace wasn't distributed to the member cluster by checking the scheduling policy.

    ```bash
    kubectl get crp place-test-ns -o \
      jsonpath='{.status.placementStatuses[?(@.clusterName=="test-cluster-01")].clusterName}'
    ```

    Your query returns no results, which means the cluster didn't receive the scheduled resource.

    Use the following command to view the entire placement resource.

    ```bash
    kubectl describe clusterresourceplacement place-test-ns
    ```

    View the `status.conditions` and `status.placementStatuses` arrays for details about where the resource was distributed.

::: zone-end

::: zone pivot="namespace-scope"

1. Create a ConfigMap in a namespace to distribute to the member cluster.

    ```bash
    kubectl create configmap app-config -n test-ns --from-literal=env=production
    ```
2. Create a `ResourcePlacement` to place the ConfigMap `app-config` into the pre-existing `test-ns` namespace on all members. Save the following to a file named `config-map-rp-pick-all.yml`.

    ```yml
    apiVersion: placement.kubernetes-fleet.io/v1
    kind: ResourcePlacement
    metadata:
      name: app-config-placement
      namespace: test-ns
    spec:
      resourceSelectors:
        - group: ""
          kind: ConfigMap
          version: v1          
          name: app-config
      policy:
        placementType: PickAll
    ```
3. Apply the `ResourcePlacement` by using the `kubectl apply` command.

    ```bash
    kubectl apply -f config-map-rp-pick-all.yml
    ```
4. Verify that the ConfigMap wasn't distributed to the member cluster by checking the scheduling policy.

    ```bash
    kubectl get rp app-config-placement -o \
      jsonpath='{.status.placementStatuses[?(@.clusterName=="test-cluster-01")].clusterName}'
    ```

    Your query returns no results, meaning the cluster didn't receive the scheduled resource.

    Use the following command to view the entire placement resource.

    ```bash
    kubectl describe resourceplacement app-config-placement
    ```

    View the `status.conditions` and `status.placementStatuses` arrays for details of where the resource was distributed.

::: zone-end

## Remove a taint from a member cluster

Next, remove the taint from the member cluster. This action triggers Fleet Manager to distribute the resources to the previously tainted member cluster.

1. Remove a taint from the `MemberCluster`.

    To remove all taints, use this one-line `patch` command.

    ```bash
    kubectl patch membercluster test-cluster-01 --type=merge -p='{"spec":{"taints":null}}'
    ```

    If you want to remove only a specific taint from the member cluster, use the following command to determine the index of the taint.

    ```bash
    kubectl get membercluster test-cluster-01 -o json | jq '.spec.taints | map(.key) | index("test-key1")'
    ```

    Take the index returned, and create a file similar to the following `member-taint-remove.json`. This format performs a check as a first step, so if the taint isn't in the expected position, it returns an error rather than removing the wrong taint.

    ```json
    [
      { "op": "test",   "path": "/spec/taints/0/key", "value": "test-key1" },
      { "op": "remove", "path": "/spec/taints/0" }
    ]
    ```

    Apply the patch to the cluster.

    ```bash
    kubectl patch membercluster test-cluster-01 --type=json --patch-file=member-taint-remove.json
    ```

::: zone pivot="cluster-scope"

1. Verify that the namespace was distributed to the member cluster once the taint was removed by checking the scheduling policy.

    ```bash
    kubectl get crp place-test-ns -o \
        jsonpath='{.status.placementStatuses[?(@.clusterName=="test-cluster-01")].clusterName}'
    ```

    Your query returns `test-cluster-01`, which means the cluster received the scheduled resource.

    Use the following command to view the entire placement resource:

    ```bash
    kubectl describe clusterresourceplacement place-test-ns
    ```

    View the `status.conditions` and `status.placementStatuses` arrays for details about where the resource was distributed.

::: zone-end

::: zone pivot="namespace-scope"

1. Verify that the ConfigMap was distributed to the member cluster once the taint was removed by checking the scheduling policy.

    ```bash
    kubectl get rp app-config-placement -o \
      jsonpath='{.status.placementStatuses[?(@.clusterName=="test-cluster-01")].clusterName}'
    ```

    Your query returns `test-cluster-01`, which means the cluster received the scheduled resource.

    Use the following command to view the entire placement resource.

    ```bash
    kubectl describe resourceplacement app-config-placement
    ```

    View the `status.conditions` and `status.placementStatuses` arrays for details of where the resource was distributed.

::: zone-end

## Add a toleration to a resource placement

In this example, you add a toleration to a resource placement so the placement can distribute resources to a member cluster that has a taint.

1. Apply a taint on a member cluster as shown in Add a taint to a member cluster.
2. If necessary, create a new namespace `test-ns-01` on the hub cluster.

::: zone pivot="cluster-scope"

1. Create a `ClusterResourcePlacement` with a toleration to distribute the namespace on all members. Save the following to a file named `test-ns-crp-pick-all-01.yml`.

    ```yml
    apiVersion: placement.kubernetes-fleet.io/v1
    kind: ClusterResourcePlacement
    metadata:
      name: place-test-ns-01
    spec:
      resourceSelectors:
        - group: ""
          kind: Namespace
          version: v1          
          name: test-ns-01
      policy:
        placementType: PickAll
        tolerations:
          - key: test-key1
            operator: Exists
    ```
2. Apply the `ClusterResourcePlacement` by using the `kubectl apply` command.

    ```bash
    kubectl apply -f test-ns-crp-pick-all-01.yml
    ```
3. Verify that the namespace was distributed to the member cluster by checking the scheduling policy.

    ```bash
    kubectl get crp place-test-ns-01 -o \
      jsonpath='{.status.placementStatuses[?(@.clusterName=="test-cluster-01")].clusterName}'
    ```

    Your query returns `test-cluster-01`, which means the cluster received the scheduled resource.

    Use the following command to view the entire placement resource:

    ```bash
    kubectl describe clusterresourceplacement place-test-ns-01
    ```

    View the `status.conditions` and `status.placementStatuses` arrays for details about where the resource was distributed.

::: zone-end

::: zone pivot="namespace-scope"

1. If necessary, create a new ConfigMap `app-config` in the `test-ns-01` namespace on the hub cluster.
2. Create a `ResourcePlacement` with a toleration to distribute the ConfigMap on all members. Save the following to a file named `test-ns-crp-pick-all-01.yml`.

    ```yml
    apiVersion: placement.kubernetes-fleet.io/v1
    kind: ResourcePlacement
    metadata:
      name: app-config-placement-01
      namespace: test-ns-01
    spec:
      policy:
        placementType: PickAll
        tolerations:
          - key: test-key1
            operator: Exists
      resourceSelectors:
        - group: ""
          kind: ConfigMap
          name: app-config
          version: v1
      revisionHistoryLimit: 10
      strategy:
        type: RollingUpdate
    ```
3. Apply the `ResourcePlacement` by using the `kubectl apply` command.

    ```bash
    kubectl apply -f config-map-rp-pick-all-01.yml
    ```
4. Verify that the ConfigMap was distributed to the member cluster by checking the scheduling policy.

    ```bash
    kubectl get rp app-config-placement-01 -o \
      jsonpath='{.status.placementStatuses[?(@.clusterName=="test-cluster-01")].clusterName}'
    ```

    Your query returns `test-cluster-01`, which means the cluster received the scheduled resource.

    Use the following command to view the entire placement resource.

    ```bash
    kubectl describe resourceplacement app-config-placement-01
    ```

    View the `status.conditions` and `status.placementStatuses` arrays for details of where the resource was distributed.

::: zone-end

This article showed how to add and remove taints on member clusters and how taints affect resource propagation for both cluster-scoped and namespace-scoped placements. It also demonstrated that removing a taint allows scheduled resources to propagate and that adding a matching toleration to a placement allows resources to reach a tainted member cluster.