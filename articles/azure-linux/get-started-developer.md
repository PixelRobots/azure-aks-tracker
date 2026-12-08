---
title: Developer Guide for Azure Linux | Microsoft Learn
description: This guide covers common developer tasks on Azure Linux, including building and packaging software, customizing images, and managing certificates for development and testing purposes.
canonicalUrl: https://learn.microsoft.com/en-us/azure/azure-linux/get-started-developer
platformId: cba50617-5aa6-209d-8027-b4d24e698cff
source_path: articles/azure-linux/get-started-developer.md
---

# Developer Guide for Azure Linux

This article covers common developer tasks on Azure Linux, from building and packaging software to customizing images for your environment.

## Developer tasks

| Task | Description |
| --- | --- |
| [Build RPM packages](build-rpm-packages) | Package proprietary software, apply patches, or bundle internal tools using `mock` or `azldev`. |
| [Customize images](customize-images) | Modify Azure Linux base images like adding packages, configuring settings and applying partition layouts, without booting a virtual machine (VM). |
| [Manage certificates](certificate-management) | Add custom certificates to regular and distroless container images. |