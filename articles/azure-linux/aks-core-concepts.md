---
title: Azure Linux Container Host for Azure Kubernetes Service (AKS) Core Concepts | Microsoft Learn
description: Learn about the core concepts of the Azure Linux Container Host when used with Azure Kubernetes Service (AKS), including CVE infrastructure, feature additions, upgrades, and testing.
canonicalUrl: https://learn.microsoft.com/en-us/azure/azure-linux/aks-core-concepts
platformId: 0e419b64-1951-b991-e78a-9ca818abda81
source_path: articles/azure-linux/aks-core-concepts.md
---

# Azure Linux Container Host for Azure Kubernetes Service (AKS) Core Concepts

Microsoft Azure Linux is an open-source project maintained by Microsoft, which means that Microsoft is responsible for the entire Azure Linux Container Host stack, from the Linux kernel to the Common Vulnerabilities and Exposures (CVE) infrastructure, support, and end-to-end validation.

This article explains the core concepts of the Azure Linux Container Host for AKS, including how Microsoft manages CVEs, implements feature requests, performs upgrades, and validates images through testing.

## CVE infrastructure

The Azure Linux team manages vulnerabilities in packages shipped with the Azure Linux Container Host through a process coordinated with the [Microsoft Security Response Center (MSRC)](https://www.microsoft.com/msrc). Twice-daily scans against the [National Vulnerability Database (NVD)](https://nvd.nist.gov/) are one input to this process; the team works with MSRC to evaluate, patch, and publish fixes. High and critical CVEs might be released out-of-band as a package update ahead of the next node image; medium and low CVEs are rolled into the next image release.

For the full CVE pipeline, published advisories, SLAs, and delivery models across all Azure Linux and Azure Container Linux deployment options, see [Manage CVEs on Azure Linux and Azure Container Linux](manage-common-vulnerabilities-exposures).

## Feature additions and upgrades

Given that Microsoft owns the entire Azure Linux Container Host stack, including the CVE infrastructure and other support streams, the process of submitting a feature request is streamlined. You can communicate directly with the Microsoft team that owns the Azure Linux Container Host, which ensures an accelerated process for submitting and implementing feature requests. If you have a feature request, please file an issue on the [AKS GitHub repository](https://github.com/Azure/AKS/issues).

## Testing

Before an Azure Linux node image is released for testing, it undergoes a series of Azure Linux and AKS specific tests to ensure that the image meets AKS requirements. This approach to quality testing helps catch and mitigate issues before they're deployed to your production nodes. Part of these tests are performance related, testing CPU, network, storage, memory, and cluster metrics such as cluster creation and upgrade times. This ensures that the performance of the Azure Linux Container Host doesn't regress as we upgrade the image.

We run Azure Linux node images and packages published to [packages.microsoft.com](https://packages.microsoft.com/azurelinux/) through a suite of tests that simulate an Azure environment, including Build Verification Tests (BVTs) that validate [AKS extensions and add-ons](/en-us/azure/aks/integrations) are supported on each release of the Azure Linux Container Host. We also test patches against the current Azure Linux node image before their release to ensure there are no regressions.