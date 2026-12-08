---
title: Observability Overview of Azure Kubernetes Application Network (Preview) | Microsoft Learn
description: Learn about the observability features available for Azure Kubernetes Application Network, including supported metrics, logs, and tracing capabilities, as well as workspace options for monitoring.
canonicalUrl: https://learn.microsoft.com/en-us/azure/application-network/observability
platformId: 4a580a28-48ea-4cae-48f7-df8d18e41234
source_path: articles/application-network/observability.md
---

# Observability Overview of Azure Kubernetes Application Network (Preview)

Important

AKS preview features are available on a self-service, opt-in basis. Previews are provided "as is" and "as available," and they're excluded from the service-level agreements and limited warranty. AKS previews are partially covered by customer support on a best-effort basis. As such, these features aren't meant for production use. For more information, see the following support articles:

- [AKS support policies](/en-us/azure/aks/support-policies)
- [Azure support FAQ](/en-us/azure/aks/faq)

Azure Kubernetes Application Network uses [Azure Monitor](/en-us/azure/azure-monitor/fundamentals/overview) to provide comprehensive observability for member clusters. This article gives an overview of the observability features available for Azure Kubernetes Application Network, including supported metrics, logs, and tracing capabilities.

## Observability features

Azure Kubernetes Application Network member observability infrastructure includes the following features:

| Feature | Workspace type | Description |
| --- | --- | --- |
| [**Managed Prometheus**](/en-us/azure/azure-monitor/metrics/prometheus-metrics-overview) | [Azure Monitor workspace](/en-us/azure/azure-monitor/metrics/azure-monitor-workspace-overview) | Stores Prometheus metrics scraped from your cluster. |
| [**Data plane logs**](logs#enable-data-plane-logs) | [Log Analytics workspace](/en-us/azure/azure-monitor/logs/log-analytics-workspace-overview) | Stores application and in-cluster component logs collected through Container Insights. |
| [**Control plane logs**](logs#enable-control-plane-logs) | [Log Analytics workspace](/en-us/azure/azure-monitor/logs/log-analytics-workspace-overview) | Stores Istiod logs collected through a diagnostic setting on the Application Network member resource. |
| [**Dashboards with Grafana**](/en-us/azure/azure-monitor/visualize/visualize-grafana-overview) | [Azure Monitor workspace](/en-us/azure/azure-monitor/metrics/azure-monitor-workspace-overview) | Links to your Azure Monitor workspace to visualize Prometheus metrics in Grafana dashboards. |

## Workspace options for Azure Kubernetes Application Network observability

You can create new workspaces or use existing ones. Configure the Azure Monitor workspace when you enable [metrics collection](metrics), and configure the Log Analytics workspace when you enable Container Insights or create a member diagnostic setting for [logs](logs). For more information about workspace options, see [Create workspaces](/en-us/azure/azure-monitor/containers/kubernetes-monitoring-enable?tabs=cli#create-workspaces).

Configure metrics collection, data plane log collection, and control plane diagnostic logs separately. A workspace alone doesn't enable collection. Envoy access logs also require a Telemetry configuration and traffic through the relevant proxy.

## Observability limitations

Azure Kubernetes Application Network currently doesn't support tracing or control plane metrics.