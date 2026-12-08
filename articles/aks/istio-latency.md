---
title: Istio service mesh Azure Kubernetes Service add-on latency comparison - Azure Kubernetes Service | Microsoft Learn
description: Istio service mesh Azure Kubernetes Service add-on latency compared across add-on versions
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks/istio-latency
platformId: f98b5a1b-9ee4-2f3b-cf72-0730d9ea6b6f
source_path: articles/aks/istio-latency.md
---

# Istio service mesh Azure Kubernetes Service add-on latency comparison - Azure Kubernetes Service

This document elaborates on the [data plane latency performance](istio-scale#data-plane-performance) across Istio add-on versions and Kubernetes version. The results evaluate the impact of adding sidecar proxies to the data path, showcasing the P90 and P99 latency difference. The comparison measures the difference between traffic routed through the sidecar and traffic sent directly to the pod.

- Traffic going through the sidecar: client --&gt; client-sidecar --&gt; server-sidecar --&gt; server
- Traffic directly going to the pod: client --&gt; server

## Test specifications

- Node SKU: Standard D16 v5 (16 vCPU, 64-GB memory)
- Two proxy workers
- 1-KB payload
- 1,000 Queries per second (QPS) at varying client connections
- `http/1.1` protocol and mutual Transport Layer Security (TLS) enabled

| P99 Latency Difference | P90 Latency Difference |
| --- | --- |
| [![Diagram that compares P99 Latency Difference vs Istio | Kubernetes Version across CNI Plugins.](media/aks-istio-addon/latency-comparison/p99.png)](media/aks-istio-addon/latency-comparison/p99.png#lightbox) | [![Diagram that compares P90 Latency Difference vs Istio | Kubernetes Version across CNI Plugins.](media/aks-istio-addon/latency-comparison/p90.png)](media/aks-istio-addon/latency-comparison/p90.png#lightbox) |