---
title: AKS Regulated Cluster for PCI DSS 4.0.1 - Third-party and Supply Chain Security - Azure Kubernetes Service | Microsoft Learn
description: Third-party and supply chain security guidance for AKS clusters for PCI DSS 4.0.1.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks/pci-third-party-supply-chain-security
platformId: 7569ab5a-36b3-3399-5088-7fc29839ca54
source_path: articles/aks/pci-third-party-supply-chain-security.md
---

# AKS Regulated Cluster for PCI DSS 4.0.1 - Third-party and Supply Chain Security - Azure Kubernetes Service

PCI DSS 4.0.1 expands requirements for managing third-party service providers and supply chain risk. This document provides guidance for managing dependencies, images, and providers in AKS.

## AKS feature support

AKS provides several features to help you meet PCI DSS 4.0.1 third-party and supply chain security requirements:

- **Microsoft Defender for Cloud**: Monitors third-party images and dependencies for vulnerabilities and compliance in AKS clusters.
- **Azure Policy**: Enforces approved image registries and controls deployment of third-party components.
- **Azure Container Registry (ACR) Tasks**: Supports automated image scanning and approval workflows for container images.
- **Azure Monitor**: Tracks provider activity and compliance status for third-party integrations.

## Your responsibilities

- Maintain an up-to-date inventory of all third-party components, images, and service providers used in AKS workloads.
- Enforce vulnerability scanning and approval for all dependencies and images before deployment.
- Monitor provider compliance and security posture using Defender for Cloud and Azure Monitor.
- Document contracts, SLAs, and security requirements for all third-party providers with access to the CDE.
- Regularly review and update supply chain security controls as new risks and dependencies emerge.

## Key practices

- Maintain an inventory of all third-party components and images.
- Enforce vulnerability scanning and approval for all dependencies.
- Monitor provider compliance and security posture.
- Document contracts and SLAs with third-party providers.

## Integrated AKS security context

You should implement third-party and supply chain security as part of a broader security strategy that includes:

- [Security policies](pci-policy) for policy and governance.
- [Identity and access management](pci-identity) for identity and access management.
- [Monitoring and logging](pci-monitor) for monitoring and alerting.

For the latest AKS security features, see the [Azure Kubernetes Service (AKS) documentation](/en-us/azure/aks/).