---
title: About the Agentic CLI for Azure Kubernetes Service (AKS) (preview) - Azure Kubernetes Service | Microsoft Learn
description: Learn about the agentic CLI for Azure Kubernetes Service (AKS) and its features, best practices, security considerations, how to get started, and more.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks/agentic-cli-for-aks-overview
platformId: afcb2c5f-6703-8140-53fa-a62167eaebf9
source_path: articles/aks/agentic-cli-for-aks-overview.md
---

# About the Agentic CLI for Azure Kubernetes Service (AKS) (preview) - Azure Kubernetes Service

This article provides an overview of the agentic CLI for Azure Kubernetes Service (AKS), an AI-powered troubleshooting and insights tool that brings advanced diagnostics directly to your terminal. This feature is designed to help AKS administrators or developers quickly diagnose, understand, and resolve complex issues without needing deep Kubernetes expertise or memorizing command syntax.

## Agentic CLI for AKS overview

The agentic CLI for AKS provides the `az aks agent` command group. You can use it to ask natural language questions about your cluster's health, configuration, and issues.

### Get cluster information, configurations, and insights

You can use the agentic CLI for AKS to quickly gather detailed information about your AKS clusters, including:

- Comprehensive cluster status and configuration details.
- Real-time cluster metrics and health information.
- Intelligent analysis of cluster state and potential issues.
- Proactive recommendations based on cluster configuration and workload patterns.

### Troubleshoot advanced AKS, Kubernetes, and health issues

The agentic CLI for AKS uses AI to help you troubleshoot complex issues by providing:

- AI-powered diagnostics that analyze complex cluster problems.
- Intelligent issue detection across the AKS control plane, node pools, and workloads.
- Automated root cause analysis for networking, storage, and security issues.
- Guided troubleshooting workflows with step-by-step remediation suggestions.
- Integration with Microsoft's extensive Kubernetes troubleshooting knowledge base.

## Deployment modes

The agentic CLI for AKS supports two deployment modes to accommodate different operational requirements and security models: **client mode** and **cluster mode**.

The following table summarizes ideal use cases and characteristics of each deployment mode to help you choose the best option for your environment:

| Mode | Description | Use cases | Key characteristics |
| --- | --- | --- | --- |
| **Client mode** | Runs the agentic CLI locally on your machine using Docker containers. | • Development and testing environments  • Individual developer workflows  • Environments with strict cluster security policies | • Uses your local Azure CLI credentials and kubectl configuration  • Requires Docker to be installed and running locally  • Provides the same diagnostic capabilities as cluster mode |
| **Cluster mode** | Deploys the agentic CLI as a pod within your AKS cluster using Kubernetes service accounts and workload identity. | • Production environments  • Shared team environments  • Automated workflows  • Enhanced security scenarios with workload identity and Azure RBAC integration | • Uses Kubernetes service accounts with workload identity for secure authentication  • Runs directly within the AKS cluster for optimal performance and network access  • Supports optional Azure RBAC integration for enhanced security |

## Best practices

Keep the following best practices in mind when you use the agentic CLI for AKS:

- **Start with broad diagnostic queries**: Begin with general questions, like "What's wrong with my cluster?" Let the AI guide you to specific issues.
- **Use descriptive problem statements**: Provide context about symptoms that you observe for better AI analysis.
- **Review AI recommendations carefully**: Understand the suggested solutions before you implement them.
- **Use historical analysis**: Ask about patterns and trends in cluster behavior over time.
- **Provide feedback**: Help improve the AI by providing feedback on the accuracy and usefulness of diagnostic responses.
- **Use alongside traditional monitoring**: Complement AI insights with Azure Monitor and other observability tools.

## Security considerations

Keep the following security considerations in mind when you use the agentic CLI for AKS:

### General security practices

- Follow the principle of least privilege when configuring access permissions.
- Review AI recommendations carefully before implementing suggested solutions.
- Audit command usage through Azure activity logs and cluster audit logs.
- Ensure your LLM API keys are stored securely and rotated regularly.

### Client mode security

- Ensure your local Azure CLI credentials are properly secured and up to date.
- Use secure Docker configurations and keep Docker images updated.
- Be mindful of local credential storage and access permissions.

### Cluster mode security

- Configure proper Kubernetes RBAC permissions for the service account.
- Enable workload identity for secure Azure resource access.
- Consider implementing Azure RBAC integration for enhanced security controls.
- Use network policies to control agent pod communication if necessary.
- Regular review and rotation of workload identity credentials.