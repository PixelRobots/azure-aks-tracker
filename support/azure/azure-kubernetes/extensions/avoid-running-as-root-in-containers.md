---
title: Avoid running as root in containers in AKS - Azure | Microsoft Learn
description: Learn how to avoid running as root in containers on Azure Kubernetes Service by configuring securityContext settings to improve pod security. Start now.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/extensions/avoid-running-as-root-in-containers
platformId: 43e2235a-979a-45f7-353e-19b8fc6b089b
source_path: support/azure/azure-kubernetes/extensions/avoid-running-as-root-in-containers.md
---

# Avoid running as root in containers in AKS - Azure

## Summary

This article explains how to avoid running as root in containers in Azure Kubernetes Service (AKS) and improve security by configuring the appropriate security context settings.

To improve security, don't run as a root user inside containers that are hosted on AKS. To run the container as a nonroot user, specify the following `securityContext` settings in the YAML file when you deploy a pod or other Azure Kubernetes resources.

### securityContext settings

Use the following `securityContext` settings to ensure that containers run as nonroot users:

- Resources:
    - **Pod**, **Deployment**, **DaemonSet**, **StatefulSet**, **ReplicaSet**, **ReplicationController**, **Job**, or **CronJob**
- Arguments:
    - **runAsNonRoot (Optional)** - If it's true, the container operates without root privileges. The default is **False**.
    - **runAsUser (Optional)** - If user number is anything other than **0** (root), the container runs by using that user ID (not the root user).

By default, the `securityContext` field is `empty ({})`. To implement these fields in the YAML file, see [Configure a security context for a pod or container](https://kubernetes.io/docs/tasks/configure-pod-container/security-context/). After you add these configurations, redeploy the pods to enforce the updates. If you omit the `securityContext` field, the pod runs as root.