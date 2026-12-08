---
title: AKS Regulated Cluster for PCI DSS 4.0.1 - Requirement Mapping Matrix - Azure Kubernetes Service | Microsoft Learn
description: Requirement mapping matrix guidance for AKS clusters.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks/pci-requirement-mapping-matrix
platformId: ac6b0e68-c91a-16f9-f2f5-2c3e1e658018
source_path: articles/aks/pci-requirement-mapping-matrix.md
---

# AKS Regulated Cluster for PCI DSS 4.0.1 - Requirement Mapping Matrix - Azure Kubernetes Service

This document provides a mapping of AKS controls and documentation to PCI DSS 4.0.1 requirements, including customized approaches where applicable.

## AKS PCI DSS 4.0.1 requirement mapping matrix

| PCI DSS 4.0.1 requirement | AKS control | Customized approach |
| --- | --- | --- |
| MFA for admin access | [Enhanced MFA implementation](pci-enhanced-mfa-implementation) | Yes (if using Azure AD Conditional Access) |
| Continuous monitoring | [Continuous security and monitoring](pci-continuous-security-monitoring) | No |
| Key management | [Cryptography and key management](pci-cryptography-key-management) | No |
| Third-party management | [Third-party and supply chain security](pci-third-party-supply-chain-security) | No |
| Security awareness | [Security awareness and training](pci-security-awareness-training) | No |

## Integrated AKS security context

You should leverage the requirement mapping matrix as part of a broader security strategy that includes:

- [Security policies](pci-policy) for policy and governance.
- [Identity and access management](pci-identity) for identity and access management.
- [Monitoring and logging](pci-monitor) for monitoring and alerting.