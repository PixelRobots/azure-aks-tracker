---
title: Security bulletins for Azure Kubernetes Service (AKS) - Azure Kubernetes Service | Microsoft Learn
description: This article provides security/vulnerability related updates and troubleshooting guides for Azure Kubernetes Services (AKS).
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks/security-bulletins/overview
platformId: 1a094c08-aef1-4d08-2c31-72983542dabe
source_path: articles/aks/security-bulletins/overview.md
---

# Security bulletins for Azure Kubernetes Service (AKS) - Azure Kubernetes Service

This page provides up-to-date information on security vulnerabilities affecting Azure Kubernetes Service(AKS) and its components. This information includes details on:

- Critical Security Advisories - High-impact security vulnerabilities, including zero-day vulnerabilities and other critical CVEs requiring immediate attention, along with mitigation guidance.
- Ongoing Security Investigations - Security issues under review, including CVEs where a patch isn't yet available or further assessment is needed.
- False Positives & Non-Exploitable CVEs - Cases where a reported CVE doesn't impact AKS due to specific configurations, mitigations, or lack of exploitability.

These updates cover security information related to the following AKS components:

- Azure Kubernetes Service (AKS)
- Azure Kubernetes Service Node Image (AKS Node Image)
- Azure Kubernetes Service add-ons (AKS add-ons)

## AKS-2026-0010 AKS advisory and mitigation guide for CVE-2026-145930 (Dirty Wrap)

**Published date**: December 17, 2026

### Description

This security bulletin provides an update on a Linux kernel local privilege escalation (LPE) vulnerability in kernel TLS (kTLS), publicly disclosed on December 16, 2026. The vulnerability is tracked as **CVE-2026-145930** and is referred to as **"Dirty Wrap"**.

A local, unprivileged process can use the kernel `tls` module to overwrite the in-memory page cache of a file that it can only read. A public exploit uses this vulnerability to gain root. Because the change exists only in memory, integrity checks of files on disk don't detect it.

- **Severity**: High (Ubuntu priority High; Red Hat preliminary CVSS 7.8)
- **Attack vector**: Local. An attacker must already be able to run code on the node, for example in a compromised or untrusted pod.
- **Affected component**: `tls` kernel module (kernel TLS)
- **Upstream fix**: Linux kernel commit `80a141905909`, included in stable kernels 6.1.195, 6.6.165, 6.12.122, 6.18.68, and 7.3.9

### References

- [CVE-2026-145930](https://www.cve.org/CVERecord?id=CVE-2026-145930)
- [Ubuntu CVE-2026-145930](https://ubuntu.com/security/CVE-2026-145930)
- [Upstream fix](https://git.kernel.org/pub/scm/linux/kernel/git/torvalds/linux.git/commit/?id=80a141905909ae1f46938180e7fb8c7291363c9a)
- [AKS Advisory](https://github.com/Azure/AKS/issues/6171)

### Affected components

# [AKS node image](#tab/aks-node-image)
**Affected versions**

- All Linux nodes are vulnerable: no node image has the kernel fix yet, including 202612.10.0 and earlier.
- AKS tested node image `202612.02.0`. A non-root pod with all capabilities dropped and `allowPrivilegeEscalation: false` was used to check whether the vulnerable kTLS code path can be reached. Findings are as follows:

| OS | Kernel | `tls`loaded in normal operation? | Reachable from an unprivileged pod? |
| --- | --- | --- | --- |
| Ubuntu 22.04, including FIPS | 5.15.0-1127-azure, 5.15.0-1127-azure-fips | Yes | **Yes** |
| Ubuntu 24.04, x86\_64 and ARM64 | 6.8.0-1074-azure | Yes | **Yes** |
| Azure Linux 3.0, ARM64 | 6.6.162.1-1.azl3 | Yes, on nodes with a Mellanox network adapter | **Yes** |
| Azure Linux 3.0, x86\_64 | 6.6.162.1-1.azl3 | No | No, unless another component on the node loads `tls` |

- On Ubuntu, `tls` is loaded even if no workload uses kernel TLS. On nodes with a Mellanox network adapter, the Mellanox driver loads it at boot. On other nodes, a node health check that AKS runs loads it within 30 minutes after boot. A node that doesn't have `tls` loaded shortly after boot is still exposed.
- AKS didn't test the following node images. Based on their kernel version and configuration, and on vendor status, they're affected as follows:
    - Ubuntu 24.04 confidential VM, Ubuntu 26.04 (preview), and Ubuntu 20.04 FIPS and confidential VM run kernels that are vulnerable according to Canonical.
    - On VM sizes with NVIDIA Grace CPUs, Ubuntu 24.04 ARM64 nodes run the `6.14.0-*-azure-nvidia` kernel and are exposed like other Ubuntu nodes. Canonical lists this kernel as end of life. AKS is evaluating how to deliver a fixed kernel for these nodes.
    - On VM sizes with NVIDIA Grace CPUs, Azure Linux 3.0 ARM64 nodes run the 6.18 `kernel-hwe` kernel and are exposed like other Azure Linux 3.0 ARM64 nodes.
    - Azure Container Linux uses the same kernel package as Azure Linux 3.0 and is affected in the same way on the same architecture.
    - On Pod Sandboxing node pools, the host kernel is affected like Azure Linux 3.0 x86\_64. Pods that run in Pod Sandboxing use a guest kernel that's built without kernel TLS, so they aren't affected.
- The default `RuntimeDefault` seccomp profile, dropping capabilities, and running as non-root don't block this code path.
- **Windows** nodes aren't affected.

**Resolutions**

Canonical and Azure Linux are aware of this vulnerability and are working on patched kernels. Once a patched kernel is published, AKS will release fixed node images and list the minimum fixed version for each OS and kernel family in this bulletin and in the [AKS advisory](https://github.com/Azure/AKS/issues/6171).

When the fixed node image is available in your region:

1. [Upgrade the node image](../upgrade-node-image) of every Linux node pool, or let the `NodeImage` or `SecurityPatch`[node OS auto-upgrade channel](../auto-upgrade-node-os-image#available-node-os-upgrade-channels) upgrade it.
2. Verify that every node runs a fixed kernel.

Until then, prioritize safeguarding node pools that run untrusted code, such as CI runners that build external pull requests, customer-supplied code, or mutually untrusted tenants by:

- Moving those workloads to [Pod Sandboxing](../use-pod-sandboxing).
- Or running them with the seccomp profile from the [AKS advisory](https://github.com/Azure/AKS/issues/6171). The profile denies attaching kernel TLS to a socket (`setsockopt` with `TCP_ULP`) and `io_uring`. It doesn't change kernel modules and has no networking impact. Seccomp profiles don't apply to privileged containers. Workloads that run with the profile can't use kernel TLS: OpenSSL-based servers with kTLS enabled, such as NGINX, fall back to user-space TLS, which uses more CPU.

AKS components, Azure Files NFS encryption in transit, and TLS in user-space libraries don't depend on kernel TLS.

If you find evidence that an attacker ran code on a node, start incident response. Reimage the node, and rotate the credentials that were reachable from it. A node image upgrade doesn't revoke credentials that an attacker already took.

Caution

AKS doesn't recommend blocking the `tls` kernel module on nodes for this vulnerability. If you can use neither Pod Sandboxing nor the seccomp profile, the [AKS advisory](https://github.com/Azure/AKS/issues/6171) provides a DaemonSet that blocks the module as an interim, last-resort mitigation. It isn't a fix, and it has significant side effects. Before you deploy it, assess the operational trade-offs for each node pool, and test it on a nonproduction node pool first. Remove it after you upgrade to a fixed node image.

On Ubuntu nodes, and on Azure Linux ARM64 nodes, that have a Mellanox network adapter, the Mellanox driver (`mlx5_core`) depends on `tls`:

- `tls` can't be unloaded while `mlx5_core` is loaded, so a block doesn't protect the node until it's rebooted. Reimaging, node image upgrades, and scale-out create nodes that load `tls` at boot, so each new node needs its own reboot.
- After the reboot, `mlx5_core` can't load, and the node loses Accelerated Networking (higher latency and CPU usage, lower packet rate), and InfiniBand/RDMA on HPC and GPU VM sizes. The node stays ready, so monitoring based on node readiness doesn't detect the loss.
- Privileged containers that load kernel modules themselves, such as network driver containers, aren't bound by the block and can load `tls` again.

A block also disables kernel TLS for every workload on the node, and NFS mounts with `xprtsec=tls` fail. The same side effects apply to the `modprobe.d` rule that Canonical suggests for this vulnerability. A `modprobe.d` deny-list entry alone isn't sufficient, because it doesn't stop other modules from loading `tls` as a dependency.

Note

The Copy Fail mitigation in AKS-2026-0003, and the DirtyFrag and Fragnesia mitigations in the [AKS advisory for those vulnerabilities](https://github.com/Azure/AKS/issues/5753), block different modules and don't mitigate this vulnerability.

---

## AKS-2026-0009 Kubernetes control plane vulnerabilities: kube-apiserver remote code execution and garbage collector token disclosure

**Published date:** December 9, 2026

### Description

This security bulletin provides an update on two recently disclosed Kubernetes vulnerabilities that affect control plane components.

**CVE-2026-124275: kube-apiserver remote code execution via data race (High, CVSS 8.0)**

An authenticated user who can create or update a CustomResourceDefinition (CRD), and read its custom resources, might be able to run arbitrary code as the kube-apiserver process. The vulnerable code path is reached only through a CRD whose `additionalPrinterColumns[].jsonPath` uses the JSONPath `range` keyword. On any build, the same issue can also crash kube-apiserver and cause a denial of service.

**CVE-2026-126533: Crafted owner references can disclose the garbage collector's service account token (High, CVSS 8.8)**

An authenticated user who can create resources, and who controls Services, Pods, or Nodes, might be able to get the service account token used by the kube-controller-manager garbage collector. A crafted owner reference can redirect the garbage collector's owner lookup to a pods, services, or nodes proxy subresource. The garbage collector can read and change any resource in the cluster, including Secrets in every namespace.

### References

- [CVE-2026-124275](https://github.com/kubernetes/kubernetes/issues/144789)
- [CVE-2026-126533](https://github.com/kubernetes/kubernetes/issues/144790)

### Affected components

# [AKS Cluster](#tab/aks-cluster)
**Affected versions**

All supported AKS Kubernetes versions

### Resolutions

A security patch for both CVEs is available as a hotfix for the v20260925 and v20261025 releases. The patch rollout finishes by December 10, 2026. It covers all supported AKS versions, including the following LTS versions:

- AKS v1.31-akslts
- AKS v1.32-akslts
- AKS v1.33-akslts
- AKS v1.34
- AKS v1.35
- AKS v1.36
- AKS v1.37

**No action is required.** The patch is automatically applied to your cluster during your configured or default maintenance window. Customers who need the fix immediately, outside their configured maintenance window, can trigger a cluster reconciliation by running:

```bash
az aks update \
  --resource-group <resource-group> \
  --name <cluster-name>
```

This command triggers an AKS cluster reconciliation without waiting for the next scheduled maintenance window, allowing the cluster to pick up the patched components once the fixes are available in its region.

Note

Reconciliation doesn't bypass regional rollout availability.

---

## AKS-2026-0008 AKS advisory for CVE-2026-111497

**Published date**: November 3, 2026

### Description

CVE-2026-111497 affects the Brotli decoder. Applications that decompress malicious Brotli data can expose memory, crash, or allow remote code execution.

### Affected components

- **AKS node OS:** Node components don't decompress untrusted Brotli data, so the installed library isn't exposed through this path.
- **AKS-managed Istio:** The add-on uses an unaffected Envoy version. No action is needed for this CVE.
- **Customer-managed workloads:** Applications, runtimes, and proxies might be affected if they use a vulnerable Brotli decoder.

### Resolutions

Rebuild affected container images with patched libraries and runtimes. Update affected customer-managed proxies. Redeploy the updated workloads. Updating the node OS doesn't fix packages inside containers.

Node OS update availability:

| Update | Version | Availability |
| --- | --- | --- |
| Azure Linux 3.0 node image (VHD) | `202610.23.0` | Includes the fix. Available in all regions listed in the [Azure Linux release tracker](https://releases.aks.azure.com/AzureLinux). |
| Ubuntu 22.04/24.04 node image (VHD) | `202610.30.1` | Includes the fix. Check the [Ubuntu node image release tracker](https://releases.aks.azure.com/Ubuntu) for regional availability. |
| Ubuntu [`SecurityPatch` channel](../auto-upgrade-node-os-image#available-node-os-upgrade-channels) | `20261028T000000Z` | Check the [Ubuntu security patch rollout](https://releases.aks.azure.com/UbuntuSecurityPatch) for regional availability. |

The Ubuntu [22.04 image packages](https://github.com/Azure/AgentBaker/blob/main/vhdbuilder/release-notes/AKSUbuntu/gen1/2204containerd/202610.30.1.txt) include `libbrotli1` version `1.0.9-2ubuntu0.1`. The [24.04 image packages](https://github.com/Azure/AgentBaker/blob/main/vhdbuilder/release-notes/AKSUbuntu/gen2/2404containerd/202610.30.1.txt) include version `1.1.0-2ubuntu0.1`. Canonical lists both package versions as fixed.

Enable the [`SecurityPatch` node OS upgrade channel](../auto-upgrade-node-os-image#set-the-node-os-autoupgrade-channel-on-an-existing-cluster) to receive Ubuntu security patches. Use `NodeImage` or [upgrade node images manually](../upgrade-node-image) to apply a VHD when available in your region.

### References

- [Brotli vulnerability and Ubuntu fixes](https://ubuntu.com/security/CVE-2026-111497).
- [Upstream Istio advisory](https://istio.io/latest/news/security/istio-security-2026-007/).

## AKS-2026-0007 AKS advisory and mitigation guide for CVE-2026-99999 and CVE-2026-98432

**Published date**: November 2, 2026

### Description

This security bulletin covers two vulnerabilities in the Linux kernel's IPv4 networking subsystem that affect AKS Linux nodes.

CVE-2026-98432 is a use-after-free vulnerability in the code that sets up incoming IPv4 TCP connections. This vulnerability can let an unauthenticated remote attacker run commands as root on Linux servers with a multipath TCP (MPTCP) listener.

CVE-2026-99999 lets a local attacker or untrusted guest virtual machine send packets with malformed checksum metadata. This vulnerability can allow arbitrary code execution on the host, a denial-of-service crash, or disclosure of sensitive memory.

### References

- [CVE-2026-99999](https://ubuntu.com/security/CVE-2026-99999).
- [CVE-2026-98432](https://ubuntu.com/security/CVE-2026-98432).
- [AKS confirmation of patched Ubuntu image `202610.30.1`](https://github.com/Azure/AKS/issues/6057#issuecomment-6683788404).

### Affected components

This advisory applies to AKS node images.

**Affected versions**

- Azure Linux: node images earlier than VHD `202610.23.0`.
- Ubuntu 22.04 and 24.04 with the standard Azure kernel: node images earlier than VHD `202610.30.1`.
- Ubuntu FIPS, NVIDIA ARM64, and Kata Gen2 guest kernels need separate verification. The standard-kernel image minimum doesn't establish their patch status.

**Resolutions**

- **Azure Linux:** The fix is in kernel `6.6.159.1-1`, which ships in VHD `202610.23.0`. This image is available in all regions listed in the [Azure Linux release tracker](https://releases.aks.azure.com/AzureLinux). [Upgrade your node images](../upgrade-node-image) to apply the fix. Consider the [`SecurityPatch` node OS upgrade channel](../auto-upgrade-node-os-image#available-node-os-upgrade-channels) to receive security fixes faster.
- **Ubuntu:** VHD `202610.30.1` includes patched standard Azure kernels for Ubuntu 22.04 and 24.04. Canonical now lists the following packages as fixed for both CVEs:

    | OS and kernel family | Fixed kernel package in VHD`202610.30.1` | Image package list |
    | --- | --- | --- |
    | Ubuntu 22.04, standard Azure kernel | `5.15.0-1126.135` | [Ubuntu 22.04 packages](https://github.com/Azure/AgentBaker/blob/main/vhdbuilder/release-notes/AKSUbuntu/gen1/2204containerd/202610.30.1.txt) |
    | Ubuntu 24.04, standard Azure kernel | `6.8.0-1073.82` | [Ubuntu 24.04 packages](https://github.com/Azure/AgentBaker/blob/main/vhdbuilder/release-notes/AKSUbuntu/gen2/2404containerd/202610.30.1.txt) |

    [Upgrade your node images](../upgrade-node-image) to a current supported image. Use at least the listed minimum within the same OS and kernel family. Check the [Ubuntu node image release tracker](https://releases.aks.azure.com/Ubuntu) for regional availability. Publishing a patched image doesn't update existing nodes.

    Verify the running kernel on every node with `kubectl get nodes -o wide`. Installing a fixed kernel package without booting that kernel doesn't complete remediation.

    **Exceptions and separate kernel families:**

    - **NVIDIA ARM64:** Ubuntu 24.04 ARM64 images can contain both standard Azure and NVIDIA kernels. The [ARM64 package list](https://github.com/Azure/AgentBaker/blob/main/vhdbuilder/release-notes/AKSUbuntu/gen2/2404arm64containerd/202610.30.1.txt) includes `6.8.0-1073.82` and `6.14.0-1007.7`. Don't infer a fix for `6.14.0-1007-azure-nvidia` from the image version. Canonical lists `linux-azure-nvidia-6.14` as ignored because it reached end of life, not as fixed. Check Canonical's status for the running kernel family.
    - **Ubuntu FIPS:** The interim release didn't cover FIPS kernels. Canonical now lists fixed FIPS packages, but the standard-kernel image minimum above doesn't confirm their inclusion in a particular AKS FIPS image. Verify the FIPS image's package list against Canonical's advisory.
    - **Kata Gen2:** Verify the separate guest (UVM) kernel. A patched host kernel doesn't establish that the guest kernel contains the fix.

    Contact Azure support if you can't confirm a fixed kernel for your configuration.

## AKS-2026-0006 OpenSSL end-of-life scanner findings in AKS-managed add-on images

**Published date**: October 21, 2026

### Description

Some vulnerability scanners report OpenSSL 3.3 as end of life (EOL) in AKS-managed add-on container images. This article explains why an upstream EOL warning alone doesn't establish that the Azure Linux package lacks security maintenance.

OpenSSL 3.3 reached [upstream EOL on April 9, 2026](https://openssl-library.org/roadmap/index.html). Azure Linux 3.0 continues to apply security fixes to its OpenSSL package through backports. A backport applies a fix without changing the upstream version number.

The [Azure Linux OpenSSL package changelog](https://github.com/microsoft/azurelinux/blob/59dd31f473b6eca8d05410731653177444d6a416/SPECS/openssl/openssl.spec#L387-L401) documents security fixes after that date:

| Azure Linux package revision | Changelog date | Example security fix |
| --- | --- | --- |
| `3.3.7-4.azl3` | July 16, 2026 | [CVE-2026-45447 patch](https://github.com/microsoft/azurelinux/blob/59dd31f473b6eca8d05410731653177444d6a416/SPECS/openssl/CVE-2026-45447.patch) |
| `3.3.7-6.azl3` | August 26, 2026 | [CVE-2026-54874 patch](https://github.com/microsoft/azurelinux/blob/59dd31f473b6eca8d05410731653177444d6a416/SPECS/openssl/CVE-2026-54874.patch) |

These examples show backporting, not a minimum package version or a claim that every image contains every fix.

Important

This article doesn't classify all OpenSSL findings as false positives. An upstream EOL warning and a missing security patch are different findings. Assess each reported CVE against the exact Azure Linux package revision.

### Why scanners report these findings

The `openssl version` command reports the upstream version, such as `3.3.7`, without the Azure Linux package revision, such as `-4.azl3`. The image's RPM package metadata and software bill of materials (SBOM) contain the complete package version.

A scanner that evaluates only the upstream version can miss Microsoft's backported fixes. The upstream EOL date is correct, but an inference that Microsoft no longer services the Azure Linux package is incorrect.

Some scanners also report CVEs without accounting for distribution-specific fixes. The [Azure Linux 3.0 vulnerability feed](https://github.com/microsoft/AzureLinuxVulnerabilityData/blob/main/azurelinux-3.0-oval.xml) provides Open Vulnerability and Assessment Language (OVAL) definitions for evaluating CVEs against package revisions. Distribution-aware CVE matching doesn't remove an EOL-only warning that has no associated CVE.

The container's base operating system is separate from the node's operating system. An add-on running on an Ubuntu node can use an Azure Linux base image. A node image upgrade doesn't change the packages inside that container image.

### Evidence from a published image

For the `linux/amd64` image `mcr.microsoft.com/oss/v2/kubernetes/coredns:v1.14.3-20`, the [digest-pinned SPDX SBOM](https://mcr.microsoft.com/v2/oss/v2/kubernetes/coredns/blobs/sha256:6f5dde31f4349cfbf4f532dc9b8ab090409047e6beb74c6cf8a5542801d65481) records:

| Package | Complete package version |
| --- | --- |
| `azurelinux-release` | `3.0-49.azl3` |
| `openssl` | `3.3.7-4.azl3` |
| `openssl-libs` | `3.3.7-4.azl3` |

The public [image manifest](https://mcr.microsoft.com/v2/oss/v2/kubernetes/coredns/manifests/sha256:6903c44b9016c274048ffc4b1b3691fb6ac6ccd82f2d2e19032142f80cea9339) and [attestation manifest](https://mcr.microsoft.com/v2/oss/v2/kubernetes/coredns/manifests/sha256:1f52d1dfa4fab42f5a7ab597ebb38782a85f7977193a7e6a15fcb5b53f307d2e) link that image to this SBOM. These links use immutable digests rather than a moving tag.

This historical image illustrates package identification, not a recommendation to deploy it or a statement that it has no vulnerabilities. Check your deployed digest separately.

### References

- [OpenSSL release roadmap and upstream support dates](https://openssl-library.org/roadmap/index.html).
- [Azure Linux OpenSSL package and backport changelog](https://github.com/microsoft/azurelinux/blob/59dd31f473b6eca8d05410731653177444d6a416/SPECS/openssl/openssl.spec#L387-L401).
- [Azure Linux 3.0 vulnerability data and OVAL definitions](https://github.com/microsoft/AzureLinuxVulnerabilityData/blob/main/azurelinux-3.0-oval.xml).
- [Vulnerability management for AKS](../concepts-vulnerability-management).

### Affected components

# [AKS add-ons](#tab/aks-addons)
**Affected versions**

- AKS-managed add-on images based on Azure Linux 3.0 that contain OpenSSL 3.3 packages can trigger these findings.
- Examples include CoreDNS, metrics-server, and Azure Disk and Azure Files CSI components. The finding depends on the exact image and the scanner's detection rules, not a single Kubernetes version.
- This bulletin doesn't cover OpenSSL packages in node images or customer-managed containers.

**Resolutions**

No manual OpenSSL replacement is needed for a verified EOL-only finding in the scope of this bulletin. AKS manages updates to its add-on images. A newer add-on image can contain security fixes and still report the same upstream OpenSSL version.

- **Verify the package.** Record the image repository, tag, and digest from the scanner report. Confirm Azure Linux 3.0 and the complete `openssl` or `openssl-libs` package revision from that image's SBOM or RPM metadata. Don't use `openssl version` alone to assess the package's patch status.
- **Separate EOL warnings from CVEs.** For a specific CVE, compare the installed package revision with Azure Linux's published fix information. Ask your scanner vendor to use distribution-aware matching and current vulnerability data.
- **Handle verified EOL-only findings through your security policy.** Consider a time-bound exception for the exact image digest and EOL finding. Attach the package version, the published backport evidence, and a review date. Don't extend the exception to unresolved CVEs.
- **Keep managed components intact.** Don't replace or modify AKS-managed add-on images to change the reported OpenSSL version. Continue normal cluster and node image updates for other security fixes.
- **Escalate findings outside this scope.** Contact Azure support if your report identifies a missing security patch or differs from this bulletin's scope. Include the image digest, full package version, finding identifier, and scanner output.

---

## AKS-2026-0005 Increased Ubuntu 22.04 Linux kernel CVE findings from Canonical reclassifications

**Published Date**: July 7, 2026

### Description

This bulletin primarily affects AKS node pools running **Ubuntu 22.04**.

This bulletin addresses a recent, broad increase in the number of Linux kernel CVEs that vulnerability scanners report against AKS Ubuntu 22.04 node images. This increase reflects an **ecosystem-wide change in how Ubuntu/Canonical classifies kernel vulnerabilities**, rather than AKS-specific patch lag. AKS is actively investigating and has engaged Canonical directly.

Key points:

- **Historical CVEs recently reclassified.** Many of the newly reported CVEs are old, but Canonical has recently updated its assessments and moved a large number of Ubuntu kernel CVEs from a **Needs evaluation** status to a **Vulnerable** status (which also includes **Vulnerable, work in progress** and **Vulnerable, fix deferred**). This has resulted in a rise in scanner findings against Ubuntu node images. For definitions of each status, see [Canonical's CVE status reference](https://ubuntu.com/security/cves/about#statuses).
- **We have found a large number of vulnerabilities in the Ubuntu Linux kernel.** The elevated findings are overwhelmingly concentrated in the Ubuntu kernel package rather than spread across the broader Ubuntu package ecosystem, and are seen primarily on Ubuntu 22.04.
- **Many findings have no upstream fix yet.** A substantial portion of these CVEs are *unfixed* or still *in-progress* upstream, and some may prove to be false positives under ongoing Canonical evaluation. AKS consumes Linux kernel packages directly from Canonical and **cannot independently remediate vulnerabilities that Canonical has not yet patched**. AKS continuously incorporates Ubuntu fixes into its node image (VHD) release pipeline as soon as they become available upstream.
- **Upgrading alone may not clear these findings.** Because these CVEs stem from Canonical's classifications rather than AKS package lag, they can remain visible across Ubuntu releases. Upgrading Kubernetes version or node image (VHD) version alone does not necessarily remove them until an upstream fix is published by Canonical.

### How to identify these findings

AKS nodes run the Azure-optimized Ubuntu kernel, whose package is named **`linux-azure`**. However, most vulnerability scanners report these CVEs against the **generic `linux` package name** rather than `linux-azure`. To identify whether a reported finding belongs to this class:

- Look for kernel CVEs whose affected package is reported as **`linux`** (the generic Ubuntu kernel), even though the installed package on AKS nodes is **`linux-azure`**.
- For accurate manual verification, don't rely on the generic `linux` mapping. Instead, take the **exact `linux-azure` package version** installed on your node (for example, from `dpkg -l linux-image-*-azure` or `apt list --installed | grep linux-azure`) and check that CVE's status for the `linux-azure` source package directly in the [Ubuntu CVE Tracker](https://ubuntu.com/security/cves). This tells you whether your specific kernel version is **Fixed**, **Vulnerable**, **Vulnerable, work in progress**, or **Vulnerable, fix deferred**.

Note

Other kernel variants used by different platforms (for example, other cloud-specific flavors) may be affected by the same underlying CVEs. Those variants may **not** appear in scanner results if the scanner doesn't map their kernel name to the generic `linux` package, or if the scanner's vulnerability database isn't enriched with that specific variant. This means a finding surfacing on AKS's `linux`-mapped kernel doesn't necessarily indicate a difference in patch level versus another platform. To confirm actual exposure, check the status of your exact installed `linux-azure` kernel version in the [Ubuntu CVE Tracker](https://ubuntu.com/security/cves).

This is an ongoing investigation. AKS has engaged Canonical to obtain assessment status and remediation timelines for the recently reclassified kernel CVEs, and will update this bulletin as upstream fixes and guidance become available.

### References

- [Ubuntu CVE Tracker](https://ubuntu.com/security/cves)
- [Canonical livepatch and kernel security updates](https://ubuntu.com/security/livepatch)
- [Vulnerability management for AKS](../concepts-vulnerability-management)
- [AKS release notes](https://github.com/Azure/AKS/releases)

### Affected Components

# [AKS Node Image](#tab/aks-node-image)
**Affected Versions**

- AKS Ubuntu 22.04 Linux node images (which run the Azure-optimized `linux-azure` kernel) are affected and may surface additional Linux kernel CVE findings due to recent Canonical reclassifications. Many of these CVEs currently have no upstream fix available.

**Resolutions**

Recommended actions to reduce exposure:

- **Consider migrating to Ubuntu 24.04 or Azure Linux node pools.** Migrating is a strong way to improve your overall security posture. Before migrating, review the [supported OS versions and their Kubernetes version compatibility](../upgrade-os-version#supported-os-versions). See also [Azure Linux for AKS](../use-azure-linux).
- **Keep node images current.** Continue upgrading to the latest AKS Linux node image versions from the [AKS release notes](https://github.com/Azure/AKS/releases). AKS automatically incorporates Canonical kernel fixes into new node images as soon as they're published upstream, so staying current ensures you receive each fix at the earliest opportunity.

Understanding the remaining findings:

- **Some findings will persist until Canonical publishes a fix.** For CVEs that Canonical has reclassified as vulnerable but not yet patched, no node image upgrade or version migration will clear the finding until an upstream fix is released. These aren't caused by AKS-specific patch lag, and AKS can't remediate them ahead of Canonical.
- **Verify exposure by exact kernel version.** These CVEs are typically reported against the generic Ubuntu `linux` package even though AKS nodes run `linux-azure`. To confirm whether your nodes are actually affected, check the status of the exact installed `linux-azure` kernel version in the [Ubuntu CVE Tracker](https://ubuntu.com/security/cves).
- **AKS is tracking upstream remediation.** AKS has engaged Canonical for assessment status and remediation timelines and will update this bulletin as fixes become available.

---

## AKS-2026-0004 Azure Monitor Container Insights add-on uses nodes/proxy permission in Kubernetes versions &lt; 1.33

**Published Date**: May 11, 2026

### Description

This bulletin provides an update regarding the [Azure Monitor Container Insights](/en-us/azure/azure-monitor/containers/container-insights-overview) add-on (`ama-logs`) and its use of the Kubernetes `nodes/proxy` permission.

A [public disclosure](https://grahamhelton.com/blog/nodes-proxy-rce) on January 26, 2026 detailed how the `nodes/proxy``GET` permission can be abused to execute commands in any pod on a reachable node by connecting directly to the Kubelet API on port 10250 over WebSockets. The Kubelet authorizes the WebSocket handshake based on the initial HTTP `GET` and does not perform a secondary authorization check for the `CREATE` verb expected for `/exec`, `/run`, `/attach`, and `/portforward` operations. The Kubernetes Security Team determined that this behavior is working as intended and won't assign a CVE. The recommended long-term fix is the Kubelet authorization model that [KEP-2862](https://github.com/kubernetes/enhancements/blob/master/keps/sig-node/2862-fine-grained-kubelet-authz/README.md) defines, which graduates to GA in Kubernetes v1.33.

Important

**RCE risk on AKS versions earlier than v1.33 with Container Insights enabled.** Because the fine-grained `nodes/pods` subresource is only available on Kubernetes v1.33 and later, the Container Insights add-on continues to require `nodes/proxy``GET` on AKS clusters running versions earlier than v1.33. To mitigate the risk, upgrade your AKS cluster to v1.33 or later, if using Azure Monitor Container Insights.

### References

- [Kubernetes Remote Code Execution Via Nodes/Proxy GET Permission](https://grahamhelton.com/blog/nodes-proxy-rce)
- [KEP-2862: Fine-Grained Kubelet API Authorization](https://github.com/kubernetes/enhancements/blob/master/keps/sig-node/2862-fine-grained-kubelet-authz/README.md)
- [Kubelet authentication/authorization](https://kubernetes.io/docs/reference/access-authn-authz/kubelet-authn-authz/#fine-grained-authorization)
- [Azure/AKS#5752: Azure Monitor Container Insights add-on removes use of nodes/proxy permission](https://github.com/Azure/AKS/issues/5752)

### Affected Components

# [AKS add-ons](#tab/aks-addons)
**Affected Versions**

- AKS clusters running Kubernetes versions earlier than v1.33 with the Azure Monitor Container Insights add-on enabled.

**Resolutions**

- This issue is fixed on AKS v1.33 and later. On AKS v1.33+, the Container Insights add-on uses the narrower `nodes/pods` subresource enabled by KEP-2862 instead of `nodes/proxy`.
- **Recommended action:** If you have Container Insights enabled on an AKS cluster running Kubernetes earlier than v1.33, upgrade your cluster to AKS v1.33 or later to remove this RCE risk. As additional defense in depth, restrict pod network access to the Kubelet API (port 10250).
- On AKS v1.33 or later, **no customer action is required.** The updated RBAC is applied automatically.

---

## AKS-2026-0003 AKS Advisory & Mitigation Guide for CVE-2026-31431 (Copy Fail)

**Published Date**: May 1, 2026

### Description

This bulletin provides an update on a local privilege escalation (LPE) vulnerability that was publicly disclosed on April 29, 2026 affecting the Linux kernel's `algif_aead` module. This vulnerability has been assigned **CVE-2026-31431** and is referred to as **"Copy Fail"**.

- **CVSS Score**: 7.8 HIGH (`CVSS:3.1/AV:L/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:H`)
- **Attack Vector**: Local — requires code execution on the node (e.g., from a container)
- **Affected Component**: `algif_aead` kernel module (hardware-accelerated cryptographic functions)
- **Canonical Advisory**: https://ubuntu.com/blog/copy-fail-vulnerability-fixes-available

### References

- [CVE-2026-31431](https://nvd.nist.gov/vuln/detail/CVE-2026-31431)
- [AKS Advisory](https://github.com/Azure/AKS/issues/5753)

### Affected Components

# [AKS Node Image](#tab/aks-node-image)
**Affected Versions**

- Nodes running vulnerable kernels without effective mitigation are affected. Fixed images are available as described under **Resolutions**.
- Although `algif_aead` is **not loaded by default** on AKS nodes, the Linux kernel's module auto-loading mechanism (`request_module`) will **automatically load it on demand** when any process — **including unprivileged containers** — creates an AF\_ALG socket with AEAD type. This means:
- **An attacker with code execution in a pod (even non-root) can escalate to root on a node running an unmitigated vulnerable kernel.**
- No special pod privileges, capabilities, or host access are required
- The exploit has been [confirmed working on AKS nodes](https://github.com/Azure/AKS/issues/5753#issuecomment-435955016) from a non-root pod (UID 1000)

The following historical kernels show affected configurations without mitigation. This table doesn't describe current patched images.

| OS | Kernel | Module auto-loads? | Exploitable? |
| --- | --- | --- | --- |
| Ubuntu 20.04 FIPS | 5.4.0-1160-azure-fips | ✅ Yes | ⚠️ **Yes** |
| Ubuntu 22.04 | 5.15.0-1102-azure | ✅ Yes | ⚠️ **Yes** |
| Ubuntu 24.04 | 6.8.0-1052-azure | ✅ Yes | ⚠️ **Yes** |
| AzureLinux 3.0 | 6.6.130.1-3.azl3 | ✅ Yes | ⚠️ **Yes** |

- **AzureLinux 2.0 (Mariner)** and **Windows** nodes are **not affected**.

**Resolutions**

Fixed kernels are available in the following node images, as documented in the [updated AKS advisory](https://github.com/Azure/AKS/issues/5753).

| OS and kernel family | Minimum fixed VHD | Kernel package in that VHD |
| --- | --- | --- |
| Ubuntu 22.04, standard Azure kernel | `202606.08.1` | `5.15.0-1114.123` |
| Ubuntu 22.04 FIPS | `202606.08.1` | `5.15.0-1114.123+fips1` |
| Ubuntu 24.04, standard Azure kernel | `202606.08.1` | `6.8.0-1059.65` |
| Ubuntu 20.04 FIPS | `202606.08.1` | `5.4.0-1164.170+fips1` |
| Ubuntu 24.04 confidential VM, Azure FDE kernel | `202606.08.1` | `6.8.0-1058.65` |
| Azure Linux 3.0, standard host kernel | `202605.27.0` | `6.6.139.1-1.azl3` |

[Upgrade existing node pools](../upgrade-node-image) to a current supported image. Use at least the applicable minimum in the table. These historical minimums don't extend OS support. Verify the running kernel on every node after the upgrade.

The minimum applies only within the listed OS and kernel family. It doesn't establish remediation for NVIDIA ARM64 kernels, Azure Linux OSGuard (`kernel-ipe`), Kata guest kernels, or unlisted confidential VM kernels.

Temporary mitigation blocks `algif_aead` from loading through `modprobe` configuration (`install algif_aead /bin/false`). A rule that blocks future loads doesn't protect a node where the vulnerable module is already loaded.

Important

Keep applicable mitigation until every node it protects runs a confirmed fixed kernel. Kernel fixes and removal of temporary module restrictions are separate milestones. Follow the [AKS advisory](https://github.com/Azure/AKS/issues/5753) for configuration-specific mitigation and cleanup guidance.

---

## AKS-2026-0002 gRPC-Go Authorization Bypass via Missing Leading Slash in :path

**Published Date**: March 20, 2026

### Description

This bulletin provides an update regarding a recently disclosed vulnerability ([CVE-2026-33186](https://nvd.nist.gov/vuln/detail/CVE-2026-33186)) in gRPC-Go (`google.golang.org/grpc`). The gRPC-Go server accepted HTTP/2 requests where the `:path` pseudo-header omitted the mandatory leading slash (for example, `Service/Method` instead of `/Service/Method`). While the server routed these requests to the correct handler, authorization interceptors - including the official `grpc/authz` package - evaluated the raw, noncanonical path string. As a result, deny rules defined using canonical paths (starting with `/`) failed to match, allowing requests to bypass the policy if a fallback allow rule was present.

AKS is aware of the vulnerability. However, the specific exploit conditions - path-based role-based access control (RBAC) interceptors with deny rules and an allow-by-default fallback - are **not present** in AKS managed components. AKS doesn't use the `grpc/authz` package, and custom interceptors in AKS services use JWT-based authentication that doesn't rely on path-matching deny rules. AKS control plane gRPC services also aren't directly exposed to untrusted clients. As a defense-in-depth measure, AKS is upgrading all internal gRPC-Go dependencies to v1.79.3 or later.

### References

- [CVE-2026-33186](https://nvd.nist.gov/vuln/detail/CVE-2026-33186)
- [GHSA-p77j-4mvh-x3m3](https://github.com/advisories/GHSA-p77j-4mvh-x3m3)

### Affected Components

# [AKS Cluster](#tab/aks-cluster)
**Affected Versions**

- None

**Resolutions**

- AKS doesn't use path-based gRPC authorization interceptors susceptible to this bypass. AKS clusters aren't vulnerable to this issue.
- Although AKS isn't affected, gRPC-Go dependencies across all AKS services are being upgraded to v1.79.3 or later as a preventive measure.
- **No customer action is required.** Customers running their own gRPC-Go services on AKS should review whether they use path-based authorization interceptors (for example, `grpc/authz`) and upgrade to gRPC-Go v1.79.3 or later if affected.

---

## AKS-2026-0001 TLS 1.2 Handshake Enforcement with Extended Master Secret (EMS) in AKS v1.34

**Published Date**: March 5, 2026

### Description

This bulletin provides an update regarding [a change](https://github.com/golang/go/commit/eed2208f152d1172993a3193374625683e244100) in [Go 1.25](https://go.dev/doc/go1.25) to reject TLS 1.2 handshake without extended master secret (EMS) when FIPS mode is enabled. Starting [AKS v1.34](https://github.com/Azure/AKS/releases/tag/2026-01-04), Kubernetes control plane components are built with Go 1.25 and FIPS‑validated cryptographic modules, which enforce EMS for TLS 1.2 connections on FIPS nodes. When FIPS mode is active, TLS 1.2 handshakes that don't include the EMS extension are rejected. This enforcement applies to both TLS clients and servers implemented using the Go standard library. Before Go 1.21, Go TLS clients didn't send the EMS extension by default for TLS 1.2 connections. As a result, applications built with older Go versions (Go &lt;1.21) might fail to establish TLS connections to FIPS‑enabled AKS components after upgrading to AKS v1.34. This behavior can affect:

- Client applications communicating with the Kubernetes API server
- Admission webhooks and other webhook servers registered with the kube‑apiserver

### References

- [EMS Enforcement for TLS 1.2 in Go 1.25](https://github.com/golang/go/commit/eed2208f152d1172993a3193374625683e244100)

### Affected Components

# [AKS Cluster](#tab/aks-cluster)
**Affected Versions**

- AKS v1.34 if your applications are built with Go &lt; 1.21

**Resolutions**

- Rebuild applications using Go 1.21 or later
- Microsoft strongly recommends upgrading to a currently [supported Go version](https://go.dev/doc/devel/release)

---

## AKS-2025-0013 Portworx Half-Blind SSRF in kube-controller-manager

**Published Date**: December 1, 2025

### Description

This bulletin provides an update regarding a recent vulnerability in the Kubernetes kube-controller-manager when using the in-tree Portworx StorageClass. This issue allows authorized users to leak arbitrary information from unprotected endpoints in the control plane’s host network (including link-local or loopback services).

The in-tree Portworx StorageClass is disabled by default starting in Kubernetes v1.31 via the CSIMigrationPortworx feature gate. As a result, currently supported versions ≥ v1.32 aren't impacted unless the CSIMigrationPortworx feature gate is manually disabled.

### References

- [CVE-2025-13281](https://github.com/kubernetes/kubernetes/issues/135525)

### Affected Components

# [AKS Cluster](#tab/aks-cluster)
**Affected Versions**

- AKS v1.28-akslts
- AKS v1.29-akslts
- AKS v1.30-akslts

**Resolutions**

- A security patch is rolled out for the impacted lts versions.
- **No action is required**. The patch is automatically applied to your cluster during your configured or default [maintenance window](../planned-maintenance).

---

## AKS-2025-0012 Runc CVEs - CVE-2025-31133, CVE-2025-52565, CVE-2025-52881

**Published Date**: November 7, 2025

### Description

The bulletin provides an update regarding the recent vulnerabilities (CVE-2025-31133, CVE-2025-52565, CVE-2025-52881) disclosed from runc.

### References

- [CVE-2025-31133](https://github.com/advisories/GHSA-9493-h29p-rfm2)
- [CVE-2025-52565](https://github.com/advisories/GHSA-qw9x-cqr3-wc7r)
- [CVE-2025-52881](https://github.com/advisories/GHSA-cgrx-mc8f-2prm)

### Affected Components

# [AKS Node Image](#tab/aks-node-image)
**Affected Versions**

- Linux node image versions before 202511.07.0

**Resolutions**

- Newer node image versions are available. Upgrade Linux node image version to
    - 202511.07.0
    - or later. You can check the latest node image versions from [AKS release notes](https://github.com/Azure/AKS/releases).

---

## AKS-2025-0011 Malicious NPM Packages used in Supply Chain Attacks

**Published Date**: October 1, 2025

### Description

This bulletin provides an update on Node Package Manager (NPM) packages being compromised. A recent series of NPM supply chain attacks resulted in packages being used to perform malicious activity such as delivering malware or stealing credentials. The vulnerability **does not** impact Azure Kubernetes Service (AKS), as Node.js is **not used** in any AKS core or managed components.

### References

- [NPM Security Advisories](https://github.com/advisories?query=npm)
- [Ongoing Supply Chain Attack Targets CrowdStrike NPM Packages](https://socket.dev/blog/ongoing-supply-chain-attack-targets-crowdstrike-npm-packages#Compromised-Packages-and-Versions)

### Affected Components

# [AKS Cluster](#tab/aks-cluster)
**Affected Versions**

- None

**Resolutions**

- These attacks don't affect AKS, because AKS doesn't use Node.js in any core or managed components. **No customer action is required.**

---

## AKS-2025-0010 Nodes can delete themselves by adding an OwnerReference

**Published Date**: August 15, 2025

### Description

A security issue exists in the Kubernetes NodeRestriction admission controller that could allow node users to delete their own node object by patching it with an OwnerReference to a cluster-scoped resource. If the referenced resource or the node object is deleted, Kubernetes garbage collection may remove the node object. This issue arises because node users are authorized to perform create and patch operations, but not delete. A compromised node could exploit this issue to recreate its node object with modified taints or labels, potentially influencing pod scheduling and gaining control over workloads

### References

- [CVE-2025-5187](https://github.com/kubernetes/kubernetes/issues/133471)

### Affected Components

# [AKS Cluster](#tab/aks-cluster)
**Affected Versions**

- [All supported Kubernetes versions](../supported-kubernetes-versions)

**Resolutions**

- A security patch is rolled out in 20250720 and 20250808 release. You can check the release status from [AKS release tracker](https://releases.aks.azure.com/).
- **No action is required**. The patch is automatically applied to your cluster during your configured or default [maintenance window](../planned-maintenance).

---

## AKS-2025-009 Important Security Update for Calico Users

**Published Date**: July 21, 2025

### Description

This bulletin provides an update on the security patching model for Calico in Azure Kubernetes Service (AKS). AKS-managed Calico and Tigera Operator are now fully aligned with upstream [Calico releases](https://github.com/projectcalico/calico/releases) and [Tigera Operator releases](https://github.com/tigera/operator/releases). This alignment means that AKS no longer independently patches Calico and Tigera operator images and instead mirrors upstream builds directly.

As a result, CVEs affecting Calico and Tigera Operator remain unpatched in AKS until a fix is available upstream. This change ensures consistency with upstream behavior and improves transparency in patch timelines.

### References

- [Calico Release](https://github.com/projectcalico/calico/releases)
- [Tigera Operator Release](https://github.com/tigera/operator/releases)

### Affected Components

# [AKS Cluster](#tab/aks-cluster)
**Affected Versions**

- All AKS supported versions using AKS managed Calico

**Resolutions**

- No immediate action is required. Customers are encouraged to monitor upstream Calico releases and the [AKS CVE Status Tracker](https://releases.aks.azure.com/webpage/index.html) for updates.
- If this change creates an unreasonable security burden, you may [remove calico](/en-us/azure/aks/use-network-policies#uninstall-azure-network-policy-manager-or-calico) by setting network-policy to none.

---

## AKS-2025-008 Nodes can bypass dynamic resource allocation authorization checks

**Published Date**: June 19, 2025

### Description

A security issue exists in Kubernetes related to the DynamicResourceAllocation feature. When enabled, this feature may allow users with pod creation privileges to escalate privileges or access unauthorized resources on the node.

This vulnerability only affects clusters where the DynamicResourceAllocation feature is explicitly enabled.

### References

- [CVE-2025-4563](https://github.com/kubernetes/kubernetes/issues/132151)

### Affected Components

# [AKS Cluster](#tab/aks-cluster)
**Affected Versions**

- None

**Resolutions**

- AKS doesn't support or enable the `DynamicResourceAllocation` feature in any supported version. AKS clusters aren't vulnerable to this issue.
- Although AKS isn't affected, the upstream fix is included in the following AKS cluster versions:
    - AKS 1.32.6
    - AKS 1.33.2
- No customer action is required unless you're preparing for future use of this feature. Customers are encouraged to upgrade to the fixed versions once available.

---

## AKS-2025-007 Important Security Update for Kubernetes Nginx Ingress Controller

**Published Date**: March 24, 2025

### Description

Several security vulnerabilities affecting the Kubernetes nginx ingress controller were disclosed on March 24, 2025: CVE-2025-1098 (High), CVE-2025-1974 (Critical), CVE-2025-1097 (High), CVE-2025-24514 (High), and CVE-2025-24513 (Medium). The CVEs impact ingress-nginx. (If ingress-nginx isn't installed on your cluster, you aren't affected.) You can check for ingress-nginx by running `kubectl get pods --all-namespaces --selector app.kubernetes.io/name=ingress-nginx` .

### References

- [CVE-2025-1098](https://github.com/kubernetes/kubernetes/issues/131008)
- [CVE-2025-1974](https://github.com/kubernetes/kubernetes/issues/131009)
- [CVE-2025-1097](https://github.com/kubernetes/kubernetes/issues/131007)
- [CVE-2025-24514](https://github.com/kubernetes/kubernetes/issues/131006)
- [CVE-2025-24513](https://github.com/kubernetes/kubernetes/issues/131005)

### Affected Components

# [AKS add-ons](#tab/aks-addons)
**Affected Versions**

- &lt; v1.11.0
- v1.11.0 - 1.11.4
- v1.12.0

**Resolutions**

- If you're using the [Managed NGINX ingress with the application routing add-on](../app-routing) on AKS, the patches are getting rolled out to all regions with the AKS v2050316 release. **No action is required**. You can check the release status from [AKS release tracker](https://releases.aks.azure.com/).
- If you're running your own Kubernetes NGINX Ingress Controller, review the CVEs and mitigate by updating to the latest patch versions (v1.11.5 and v1.12.1).

---

## AKS-2025-006 GitRepo Volume Inadvertent Local Repository Access

**Published Date**: March 13, 2025

### Description

A security vulnerability was discovered in Kubernetes that could allow a user with create pod permission to exploit gitRepo volumes to access local git repositories belonging to other pods on the same node. This CVE only affects Kubernetes clusters that utilize the in-tree gitRepo volume to clone git repositories from other pods within the same node. Because the in-tree gitRepo volume feature is deprecated and doesn't receive security updates from Kubernetes upstream, any cluster still using this feature remains vulnerable.

### References

- [CVE-2025-1767](https://github.com/kubernetes/kubernetes/issues/130786)

### Affected Components

# [AKS Cluster](#tab/aks-cluster)
**Affected Versions**

- All AKS cluster versions

**Resolutions**

- Because the in-tree gitRepo volume feature is deprecated, there's no fix available for the CVE.
- To ensure only allowed volume types are allowed, assign Azure built-in policy definition- [Kubernetes cluster pods should only use allowed volume types](https://portal.azure.com/#view/Microsoft_Azure_Policy/PolicyDetail.ReactView/id/%2Fproviders%2FMicrosoft.Authorization%2FpolicyDefinitions%2F16697877-1118-4fb1-9b65-9898ec2509ec/version/5.2.0/scopes/%5B%22%22%5D) in enforce mode to your AKS clusters that blocks deployments with gitRepo volume usage. You may view the allowed volume types [here](https://github.com/Azure/azure-policy/blob/8c4af2801d999ef960fe9a10a1f04375954c10a7/built-in-policies/policySetDefinitions/Kubernetes/PSPRestrictedStandard.json#L191). For detailed steps on how to enable Azure Policy on your AKS cluster, review [Secure your Azure Kubernetes Service (AKS) clusters with Azure Policy](../use-azure-policy).

---

## AKS-2025-005 Important Security Update for Calico v3.26 Users

**Published Date**: March 24, 2025

### Description

Multiple security issues exist in Calico version 3.26, which is now end of life and no longer receives security fixes. If you're using Calico version 3.26 on AKS Cluster version 1.29.x or earlier, you no longer receive security patches for Calico.

### References

- [Calico End of Life](https://endoflife.date/calico)

### Affected Components

# [AKS Cluster](#tab/aks-cluster)
**Affected Versions**

- AKS version 1.29 and earlier

**Resolutions**

Upgrade AKS cluster version to 1.30 or later that uses Calico version 3.28

---

## AKS-2025-004 Issue in ancillary function driver for WinSock in Windows

**Published Date**: February 11, 2025

### Description

A security issue was discovered in the ancillary function driver for WinSock in Windows. This vulnerability allows attackers to exploit network communication flaws, potentially leading to elevation of privilege.

### References

- [CVE-2025-21418](https://nvd.nist.gov/vuln/detail/CVE-2025-21418)

### Affected Components

# [AKS Node Image](#tab/aks-node-image)
**Affected Versions**

- Windows version 17763.6775.250117
- Windows version 20348.3091.250117
- Windows version 25398.1369.250117

**Resolutions**

Upgrade Windows node image version to:

- Windows version 17763.6775.250214
- Windows version 20348.3091.250214
- Windows version 25398.1369.250214
- or later

---

## AKS-2025-003 Elevation of Privilege in Windows Storage

**Published Date**: February 11, 2025

### Description

A security issue was discovered in Windows Storage that allows attackers with low-level access to exploit system flaws and gain higher privileges. This vulnerability can potentially lead to the execution of arbitrary code or access to sensitive data.

### References

- [CVE-2025-21391](https://nvd.nist.gov/vuln/detail/CVE-2025-21391)

### Affected Components

# [AKS Node Image](#tab/aks-node-image)
**Affected Versions**

- Windows version 17763.6775.250117
- Windows version 20348.3091.250117
- Windows version 25398.1369.250117

**Resolutions**

Upgrade Windows node image version to:

- Windows version 17763.6775.250214
- Windows version 20348.3091.250214
- Windows version 25398.1369.250214
- or later

---

## AKS-2025-002 NTLM Hash Disclosure Spoofing

**Published Date**: February 11, 2025

### Description

A security issue was discovered that exposes Windows users' NTLM hashes. This type of vulnerability can lead to pass-the-hash attacks, where a remote attacker captures and later uses a hash to impersonate a user without needing the plain-text password.

### References

- [CVE-2025-21377](https://nvd.nist.gov/vuln/detail/CVE-2025-21377)

### Affected Components

# [AKS Node Image](#tab/aks-node-image)
**Affected Versions**

- Windows version 17763.6775.250117
- Windows version 20348.3091.250117
- Windows version 25398.1369.250117

**Resolutions**

Upgrade Windows node image version to:

- Windows version 17763.6775.250214
- Windows version 20348.3091.250214
- Windows version 25398.1369.250214
- or later

---

## AKS-2025-001 ServerConfig.PublicKeyCallback Issue in golang/crypto

**Published Date**: December 11, 2024

### Description

A security issue was discovered in the ServerConfig.PublicKeyCallback callback, which may be susceptible to an authorization bypass. This vulnerability arises when applications and libraries misuse the connection.serverAuthenticate method. Specifically, the SSH protocol allows clients to inquire about whether a public key is acceptable before proving control of the corresponding private key. This issue can lead to incorrect authorization decisions based on keys that the attacker doesn't actually control

AKS is aware of the vulnerability. However, this CVE isn't exploitable for kubernetes. The vulnerability only affects those users who are using the PublicKeyCallback API. Since golang doesn't use this API in the Kubernetes setup, and the only use of the entire package is within a test suite golang.org/x/crypto isn't vulnerable. The vulnerability is patched in the upcoming Kubernetes release 1.33.

### References

- [CVE-2024-45337](https://nvd.nist.gov/vuln/detail/CVE-2024-45337)

### Affected Components

# [AKS Cluster](#tab/aks-cluster)
**Affected Versions**

- AKS version 1.32 and earlier

**Resolutions**

Fix **will be available** in AKS cluster version 1.33

---