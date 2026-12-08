---
title: Get Started with Azure Linux System Management | Microsoft Learn
description: Get started with the core system management tasks for Azure Linux, including kernel configuration, network setup, storage management, logging and monitoring, and package management.
canonicalUrl: https://learn.microsoft.com/en-us/azure/azure-linux/get-started-system-management
platformId: 365350fe-d41f-e33b-14b6-1be31387d1ce
source_path: articles/azure-linux/get-started-system-management.md
---

# Get Started with Azure Linux System Management

This article provides an overview of the core operational tasks for running and maintaining Azure Linux deployments, including kernel configuration, network setup, package updates, storage management, and system monitoring. It also points to the detailed guidance in each area, which you can use to effectively configure and manage your Azure Linux environment.

## Core system management topics

| Topic | Description |
| --- | --- |
| [Kernel](kernel-management) | Kernel selection, configuration, boot parameters, and LTS/HWE kernel tracks to match your hardware and workload needs |
| [Network configuration](configure-networking) | Managing network interfaces, DHCP, static IPs, and advanced features such as VLANs, bridges, and bonded interfaces with systemd-networkd |
| [Storage and filesystems](storage-file-system-management) | Disk management, partition configuration, filesystem selection, and mount options for Azure Linux deployments |
| [Logging and monitoring](logging-monitoring) | System logging with journald, Azure Monitor integration, and monitoring tools for visibility and troubleshooting |
| [Package management](package-management-overview) | DNF5 package manager, repository configuration, RPM packages, and dependency resolution for keeping your system current and secure |