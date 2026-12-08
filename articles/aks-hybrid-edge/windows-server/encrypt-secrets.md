---
title: Encrypt etcd secrets for Azure Kubernetes Service clusters | Microsoft Learn
description: Learn how to encrypt etcd secrets in AKS on Windows Server.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks-hybrid-edge/windows-server/encrypt-secrets
platformId: 273b670d-8f9f-831c-3e17-0d845466d664
source_path: articles/aks-hybrid-edge/windows-server/encrypt-secrets.md
---

# Encrypt etcd secrets for Azure Kubernetes Service clusters

> 
> Applies to: AKS on Windows Server

This article describes how to monitor and troubleshoot the encryption of etcd secrets for Azure Kubernetes Service (AKS) management clusters and workload clusters in AKS on Windows Server.

A *secret* in Kubernetes is an object that contains a small amount of sensitive data, such as passwords and SSH keys. In the Kubernetes API server, secrets are stored in *etcd*, which is a highly available key values store used as the Kubernetes backing store for all cluster data. AKS comes with encryption of etcd secrets and automates the management and rotation of encryption keys.

## Monitor and troubleshoot

To simplify application deployment on Kubernetes clusters, review the [documentation and scripts](https://github.com/microsoft/AKS-Arc-Apps).

- To set up logging using Elasticsearch, Fluent Bit, and Kibana, follow the steps to [install the tools and set up logging](https://github.com/microsoft/AKS-Arc-Apps/tree/main/Logging).
- To use the monitoring tool Prometheus, follow the steps to [install Prometheus in a Kubernetes cluster](https://github.com/microsoft/AKS-Arc-Apps/tree/main/Monitoring#certs-and-keys-monitoring).

Note

You can find the logs on the control plane node under **/var/log/pods**.