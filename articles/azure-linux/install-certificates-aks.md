---
title: Install Certificates on Azure Linux Container Host for Azure Kubernetes Service (AKS) | Microsoft Learn
description: Learn how to add root certificates to the Azure Linux Container Host for AKS to trust additional certificate authorities beyond the minimal Microsoft set.
canonicalUrl: https://learn.microsoft.com/en-us/azure/azure-linux/install-certificates-aks
platformId: c2c22c25-c1d1-a34d-f368-810ec7590acc
source_path: articles/azure-linux/install-certificates-aks.md
---

# Install Certificates on Azure Linux Container Host for Azure Kubernetes Service (AKS)

This article explains how to add root certificates to the Azure Linux Container Host for Azure Kubernetes Service (AKS) so that the container host can trust additional certificate authorities beyond the minimal set of Microsoft-owned certificate authorities (CAs) included in the base image.

For more information on the Azure Linux Container Host for AKS image certifications, see the [GitHub documentation](https://github.com/microsoft/azurelinux/blob/3.0/toolkit/docs/security/ca-certificates.md).

## Default certificates and trust

By default, the Azure Linux Container Host for AKS image has a minimal set of root certs to trust certain Microsoft resources, such as `packages.microsoft.com`. All Microsoft certificates aren't automatically included in our image, which is consistent with the least-privilege principle and gives you the flexibility to opt in to just the root certificates you need and to customize your image.

The `ca-certificates-base` is preinstalled in the container host image and contains certificates from a small set of Microsoft-owned CAs. It consists of certificates from Microsoft's root and intermediate CAs. This package allows your container host to trust a minimal set of servers, all of which were verified and had their certificates issued by Microsoft.

The `ca-certificates` cover the root CAs trust by Microsoft through the [Microsoft Trusted Root Program](/en-us/security/trusted-root/participants-list).

The directory `/etc/pki/ca-trust/source/` contains the CA certificates and trust settings in the PEM file format. The trust settings found here are interpreted with a high priority (higher than the ones found in `/usr/share/pki/ca-trust-source/`).

## Add a certificate in the PEM or DER file format

You can add individual or multiple certificates to your Azure Linux Container Host for AKS image. To add a certificate in the simple PEM or DER file format to the list of CAs trusted on the system, follow these steps:

1. Save your certificate under `etc/pki/ca-trust/source/anchors/`.
2. Run `update-ca-trust` to consolidate CA certificates and associated trust.

## Add a certificate in the extended BEGIN TRUSTED file format

If your certificate is in the extended BEGIN TRUSTED file format (which might contain distrust trust flags or trust flags for usages other than TLS), then follow these steps:

1. Save your certificate under `etc/pki/ca-trust/source/`.
2. Run `update-ca-trust` to consolidate CA certificates and associated trust.