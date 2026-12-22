---
title: Confidential Inferencing on Azure Kubernetes Service (AKS) - Azure Kubernetes Service | Microsoft Learn
description: Confidential inferencing on AKS uses confidential GPUs and a trusted execution environment to help protect models and data in use. Explore support and attestation.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks/confidential-inferencing-overview
platformId: ffcd010e-37ce-7187-135d-1045e46db003
source_path: articles/aks/confidential-inferencing-overview.md
---

# Confidential Inferencing on Azure Kubernetes Service (AKS) - Azure Kubernetes Service

Confidential inferencing helps protect model weights, prompts, and responses while an AI model processes requests. It uses a hardware-backed trusted execution environment (TEE) to help protect data and computations in use. On Azure Kubernetes Service (AKS), you can run confidential inferencing on a node pool that uses the `NCCads_H100_v5` confidential virtual machine (VM) size series and the [NVIDIA GPU Operator](nvidia-gpu-operator).

## Why inferencing needs a TEE

Encryption at rest and in transit doesn't, by itself, protect data while an application processes it. A TEE helps protect data in use within its trust boundary.

Confidential inferencing helps protect two assets:

- **Model IP:** model weights and other model IP, which matter when you run a model you don't want to expose to the infrastructure operator.
- **Prompts and responses:** the data users send to the model and the outputs it returns.

## Supported option on AKS

AKS supports confidential GPUs on node pools that use the [`NCCads_H100_v5` confidential VM size series](/en-us/azure/virtual-machines/sizes/gpu-accelerated/nccadsh100v5-series). The `Standard_NCC40ads_H100_v5` size pairs an AMD SEV-SNP confidential VM with one NVIDIA H100 NVL GPU that has 94 GB of memory and runs in single-GPU confidential computing mode. The NVIDIA GPU Operator provides the signed GPU drivers and manages the NVIDIA software components on those nodes.

This configuration is currently the only supported option for confidential inferencing on AKS.

To create the node pool, see [Use confidential GPUs on AKS](use-confidential-gpus).

## What this option protects and what it doesn't

### Protected

- On the `NCCads_H100_v5` series, the TEE spans the confidential VM on the CPU and the attached GPU, so data, models, and computation can be offloaded to the GPU within the TEE.
- Confidential GPUs help protect sensitive data and computations from unauthorized access, even from privileged cloud host and hypervisor administrators.

### Trust boundary

NVIDIA's [trust and threat model for confidential VMs with NVIDIA GPUs](https://docs.nvidia.com/confidential-computing/virtual-machines/v1.0.0/threat-model) describes which components must behave correctly to protect the workload. These components are inside the trust boundary:

- **CPU TEE:** The CPU hardware and the security module or firmware that isolate private VM memory and CPU state.
- **Guest software:** The guest firmware, kernel, NVIDIA driver, CUDA libraries, workload, and any software or administrators with access to protected assets inside the guest.
- **GPU:** The GPU hardware, its root of trust, and NVIDIA-signed firmware that enforces the selected security mode.
- **Attestation and key services:** The verifier, its reference values and policies, and the services that hold or release secrets, even when they run outside the confidential VM.

The host OS, hypervisor, virtual machine monitor, and other tenants are outside the trust boundary. In single-GPU confidential computing mode, traffic between the CPU and the GPU is encrypted.

Guest software stays trusted even when an attestation flow doesn't measure every component.

On AKS, each node in a confidential GPU node pool is a confidential VM, so the TEE boundary is at the node level, not the pod or container level. The following components and users are inside the guest trust boundary:

- The node OS.
- AKS-managed node components, such as the kubelet and containerd.
- DaemonSets, including the NVIDIA GPU Operator components.
- All pods that run on the same node.
- Anyone with node-level or privileged cluster access, such as access through `kubectl exec`, SSH, node debugging, or privileged pod scheduling.

The AKS control plane runs on Azure-managed infrastructure outside the node TEE. Cluster role-based access control (RBAC) and admission controls remain critical.

### Not protected, or not automatically protected

- The TEE doesn't automatically protect end-user data from the cluster or workload operator (tenant) or from other software that runs on the same node. To help protect prompts from the operator, use additional application and deployment controls. For example, terminate TLS inside the attested workload, have clients verify remote attestation before they send prompts, avoid logging sensitive data, and restrict cluster and node administrator access.
- The TEE doesn't eliminate shared-hardware, physical, and side-channel risks. Physical and invasive hardware attacks are outside the GPU threat model, and CPU side-channel coverage follows the AMD SEV-SNP threat model.
- Data that leaves the TEE isn't automatically protected. This data includes network traffic and data in external storage. Terminate TLS inside the workload, and encrypt model weights at rest.
- The TEE doesn't protect availability. The cloud operator still controls VM power, scheduling, networking, and lifecycle.

## Shared responsibilities

Azure and AKS secure the following parts of the configuration:

- Confidential hardware isolation: an AMD SEV-SNP CPU TEE and an NVIDIA H100 GPU in single-GPU confidential computing mode. This isolation includes whole-GPU assignment and encrypted CPU-GPU traffic, and it keeps the Azure host OS, hypervisor, and other tenants outside the trust boundary.
- The confidential VM-configured AKS node image, including Secure Boot and a dedicated virtual Trusted Platform Module (vTPM).
- The AKS control plane.

You're responsible for the following tasks:

- Install and maintain the NVIDIA GPU Operator and matching GPU driver images. Create the node pool with `--gpu-driver none`, and set the GPU ready state with `nvidia-smi conf-compute -srs 1`.
- Perform both CPU and GPU attestation, and verify the evidence against your policy before you trust the node or release sensitive model assets.
- Secure container images and workload assets on the node. For example, encrypt model weights at rest, terminate TLS inside the confidential workload, disable logging of sensitive prompts and responses, and enforce strict cluster and node RBAC because all pods on a node share the trust boundary.
- Keep node image, kernel, and driver versions compatible. Don't run uncoordinated automatic node image or kernel upgrades on nodes that are running confidential GPU workloads.

## Attestation and key release

Remote attestation provides evidence about the environment. A verifier evaluates that evidence against policy; attestation itself doesn't authorize access to secrets.

Key release connects that decision to action. Verifying the environment and authorizing the release of a key are separate steps. With Azure Key Vault Secure Key Release, the release request must be authorized, and the attestation token's claims must satisfy the key's release policy. This guidance applies generally to Azure. For background, see [Secure Key Release with Azure Key Vault and Azure confidential computing](/en-us/azure/confidential-computing/concept-skr-attestation).

Azure Key Vault Secure Key Release validates Microsoft Azure Attestation tokens. These tokens cover the CPU and confidential VM through the AMD SEV-SNP evidence that the vTPM exposes. They don't cover NVIDIA GPU measurements. You verify GPU attestation separately with NVIDIA attestation tooling. Azure Key Vault doesn't provide a built-in Secure Key Release policy that combines CPU and GPU attestation.

### CPU attestation on AKS

Each `NCCads_H100_v5` AKS node is an AMD SEV-SNP confidential VM. The node exposes CPU attestation evidence through its vTPM. A workload on the node that has vTPM access can collect the vTPM-backed SEV-SNP report and the versioned chip endorsement key (VCEK) certificate chain, and then verify them with Microsoft Azure Attestation. For example, you can use the [Azure Guest Attestation SDK](https://github.com/Azure/azure-guest-attestation-sdk) CLI, and check that the `x-ms-isolation-tee.x-ms-attestation-type` claim is `sevsnpvm` and that the `x-ms-isolation-tee.x-ms-compliance-status` claim is `azure-compliant-cvm`.

AKS doesn't currently provide an AKS-specific CPU attestation pod manifest. For the attestation design, see [Guest attestation for confidential VMs](/en-us/azure/confidential-computing/guest-attestation-confidential-virtual-machines-design). For a verification example, see [SNP guest attestation verification](https://github.com/Azure/az-cgpu-onboarding/blob/main/docs/SNP-Guest-Attestation-Verification.md).

### GPU attestation on AKS

For this configuration, you can verify the confidential GPU by running a GPU attestation job in a pod on the cluster. The job uses a GPU verifier and writes the attestation results to its logs. For the steps, see [GPU attestation](https://github.com/Azure/az-cgpu-onboarding/blob/main/docs/Confidential-GPU-H100-AKS-Onboarding.md#gpu-attestation) in the confidential GPU AKS onboarding guide.

GPU attestation covers the GPU only. A successful GPU attestation doesn't validate the CPU TEE or your workload, and CPU evidence alone doesn't establish the state of the attached GPU. Before you release secrets such as model decryption keys, verify both CPU and GPU evidence.

## Limitations and availability considerations

The `NCCads_H100_v5` VM size series and the NVIDIA GPU Operator configuration on AKS are generally available (GA).

Limits and considerations:

- Ubuntu 24.04 (`Ubuntu2404`) is the supported OS SKU. Ubuntu 22.04 isn't supported.
- Confidential GPUs aren't supported on Windows, Azure Linux, or Azure Container Linux (ACL) nodes.
- You can't use confidential GPUs with node auto-provisioning (NAP).
- Confidential computing mode supports whole-GPU assignment only. Multi-instance GPU (MIG) and Multi-Process Service (MPS) aren't supported.
- The precompiled, signed NVIDIA drivers must match the node's `-azure-fde` kernel version. Avoid automatic node image or kernel upgrades on nodes that are running confidential GPU workloads. Instead, provision new nodes with matching driver images.
- The NVIDIA GPU Operator isn't compatible with multiple OS versions on the same AKS cluster.
- GPU-enabled VMs have higher pricing and region availability constraints. For more information, see [Limits for resources, SKUs, and regions in AKS](quotas-skus-regions). To check `NCCads_H100_v5` availability, see [Products available by region](https://azure.microsoft.com/explore/global-infrastructure/products-by-region/) or run `az vm list-skus --size Standard_NCC40ads_H100_v5`.

Important

Open-source software is mentioned throughout AKS documentation and samples. Software that you deploy is excluded from AKS service-level agreements, limited warranty, and Azure support. As you use open-source technology alongside AKS, consult the support options available from the respective communities and project maintainers to develop a plan.

Microsoft takes responsibility for building the open-source packages that we deploy on AKS. That responsibility includes having complete ownership of the build, scan, sign, validate, and hotfix process, along with control over the binaries in container images. For more information, see [Vulnerability management for AKS](concepts-vulnerability-management#aks-container-images) and [AKS support coverage](support-policies#aks-support-coverage).