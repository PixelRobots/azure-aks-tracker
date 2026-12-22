---
title: Use Confidential GPUs on Azure Kubernetes Service (AKS) - Azure Kubernetes Service | Microsoft Learn
description: Learn how to use Confidential GPUs on Azure Kubernetes Service (AKS) to run secure and isolated workloads.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks/use-confidential-gpus
platformId: cb322d3b-0306-da58-46ea-bc74d1dc22ee
source_path: articles/aks/use-confidential-gpus.md
---

# Use Confidential GPUs on Azure Kubernetes Service (AKS) - Azure Kubernetes Service

Confidential GPUs provide hardware-based security and isolation for workloads running on Azure Kubernetes Service (AKS). They help protect sensitive data and computations from unauthorized access, even from privileged cloud host administrators. To create a node pool with Confidential GPUs, you need to skip the automatic GPU driver installation and install the NVIDIA GPU Operator to provide the signed drivers.

This article shows you how to create an AKS node pool with a [NCCads_H100_v5 sizes series](/en-us/azure/virtual-machines/sizes/gpu-accelerated/nccadsh100v5-series) VM size. A node pool that uses this VM size series with the NVIDIA GPU Operator is currently the only supported option for confidential inferencing on AKS. For more information, see [Confidential inferencing on AKS](confidential-inferencing-overview).

By enabling confidential computing on GPUs, you have more options and flexibility to run your workloads securely and efficiently on the cloud. These virtual machines (VMs) are ideal for inferencing, fine-tuning, or training small-to-medium sized models. You can also use them for applied AI workloads, such as:

- GPU-accelerated analytics and databases
- Batch inferencing with heavy pre-processing and post-processing
- Machine learning (ML) development
- Video processing
- AI/ML web services

## Limitations

- Use Ubuntu 24.04 (`Ubuntu2404`) for confidential GPU nodes. AKS doesn't support Ubuntu 22.04 or Windows for these nodes.
- You can't use Confidential GPUs with [node auto-provisioning (NAP)](use-node-auto-provisioning).

## Prerequisites

- This article assumes you have an existing AKS cluster. If you don't have a cluster, create one using the [Azure CLI](learn/quick-kubernetes-deploy-cli), [Azure PowerShell](learn/quick-kubernetes-deploy-powershell), or the [Azure portal](learn/quick-kubernetes-deploy-portal).
- Use a Kubernetes version that [supports Ubuntu 24.04 for confidential VMs](use-cvm#supported-os-versions).
- Install the latest [Azure CLI](/en-us/cli/azure/install-azure-cli). The `--gpu-driver` option requires version 2.72.2 or later. You don't need the `aks-preview` extension or the `Ubuntu2404Preview` feature flag for Ubuntu 24.04.
- Install [Helm](https://helm.sh/docs/intro/install/) and `kubectl` to run the following examples in Bash.

Note

GPU-enabled VMs contain specialized hardware subject to higher pricing and region availability. For more information, see the [pricing](free-standard-pricing-tiers) tool and [region availability](quotas-skus-regions).

## Get the credentials for your cluster

Get the credentials for your AKS cluster by using the [`az aks get-credentials`](/en-us/cli/azure/aks#az-aks-get-credentials) command. The following example gets the credentials for the cluster *myAKSCluster* in the *myResourceGroup* resource group:

```azurecli
az aks get-credentials --resource-group myResourceGroup --name myAKSCluster
```

Note

The NVIDIA GPU Operator isn't compatible with multiple OS versions on the same AKS cluster.

## Create a node pool with Confidential GPUs

The NVIDIA GPU Operator automates the management and deployment of all NVIDIA software components needed to provision a GPU, including driver installation, the [NVIDIA device plugin for Kubernetes](https://github.com/NVIDIA/k8s-device-plugin), the NVIDIA container runtime, and more. Because the NVIDIA GPU Operator handles these components, you don't need to separately install the NVIDIA device plugin on your AKS cluster. This setup also means you should skip automatic GPU driver installation to use the NVIDIA GPU Operator on AKS.

Important

Open-source software is mentioned throughout AKS documentation and samples. Software that you deploy is excluded from AKS service-level agreements, limited warranty, and Azure support. As you use open-source technology alongside AKS, consult the support options available from the respective communities and project maintainers to develop a plan.

Microsoft takes responsibility for building the open-source packages that we deploy on AKS. That responsibility includes having complete ownership of the build, scan, sign, validate, and hotfix process, along with control over the binaries in container images. For more information, see [Vulnerability management for AKS](concepts-vulnerability-management#aks-container-images) and [AKS support coverage](support-policies#aks-support-coverage).

The following example shows how to create an AKS node pool with Confidential GPUs by using the [Azure NCCads_H100_v5](/en-us/azure/virtual-machines/sizes/gpu-accelerated/nccadsh100v5-series?tabs=sizebasic#sizes-in-series) VM size.

1. Create a node pool with the [`az aks nodepool add`](/en-us/cli/azure/aks#az-aks-nodepool-add) command. Set `--os-sku Ubuntu2404` to use Ubuntu 24.04 and `--gpu-driver none` to [skip automatic GPU driver installation](use-nvidia-gpu#skip-gpu-driver-installation). The NVIDIA GPU Operator installs the signed driver instead.

    ```azurecli
    az aks nodepool add \
    --resource-group myResourceGroup \
    --cluster-name myAKSCluster \
    --name gpunp \
    --node-count 1 \
    --node-vm-size Standard_NCC40ads_H100_v5 \
    --os-sku Ubuntu2404 \
    --node-taints sku=gpu:NoSchedule \
    --gpu-driver none
    ```
2. Get the node name and kernel version for the single node in the `gpunp` pool:

    ```bash
    GPU_NODE=$(kubectl get nodes -l agentpool=gpunp -o jsonpath='{.items[0].metadata.name}')
    KERNEL_VERSION=$(kubectl get node "$GPU_NODE" -o jsonpath='{.status.nodeInfo.kernelVersion}')
    echo "$KERNEL_VERSION"
    ```
3. In the [NVIDIA GPU Driver catalog](https://catalog.ngc.nvidia.com/orgs/nvidia/containers/driver/tags), find the precompiled, signed driver images for Ubuntu 24.04 that match the full kernel version, including the `-azure-fde` suffix. Choose the highest available driver branch with a matching image.
4. Install the NVIDIA GPU Operator version `v25.3.1`. This example uses driver branch `595`. If you selected a different branch, set `DRIVER_BRANCH` to that number. The command combines the branch with the node's kernel version.

    ```bash
    DRIVER_BRANCH=595
    helm repo add nvidia https://helm.ngc.nvidia.com/nvidia
    helm repo update nvidia
    helm install gpu-operator nvidia/gpu-operator \
      --version=v25.3.1 \
      -n gpu-operator --create-namespace \
      --set driver.enabled=true \
      --set driver.repository=nvcr.io/nvidia \
      --set-string driver.version="${DRIVER_BRANCH}-${KERNEL_VERSION}" \
      --set toolkit.enabled=true \
      --wait
    ```

    The output should show a `STATUS: deployed` message.
5. Verify that the NVIDIA GPU Operator is running by checking the status of the pods in the `gpu-operator` namespace:

    ```bash
    kubectl get pods -n gpu-operator
    ```

    Example output:

    ```output
    NAME                                                 READY   STATUS      RESTARTS   AGE
    gpu-operator-xxxx                                    1/1     Running     0          5m
    nvidia-driver-daemonset-xxxxx                        2/2     Running     0          4m
    nvidia-container-toolkit-daemonset-xxxxx             1/1     Running     0          3m
    nvidia-device-plugin-daemonset-xxxxx                 1/1     Running     0          2m
    nvidia-dcgm-exporter-xxxxx                           1/1     Running     0          2m
    nvidia-operator-validator-xxxxx                      1/1     Running     0          2m
    gpu-feature-discovery-xxxxx                          1/1     Running     0          2m
    ```
6. Verify that the NVIDIA GPU driver is loaded and the module is signed:

    ```bash
    DRIVER_POD=$(kubectl get pod -n gpu-operator -l app=nvidia-driver-daemonset --field-selector "spec.nodeName=$GPU_NODE" -o jsonpath='{.items[0].metadata.name}')
    
    kubectl exec -n gpu-operator -it $DRIVER_POD -c nvidia-driver-ctr -- nvidia-smi
    kubectl exec -n gpu-operator -it $DRIVER_POD -c nvidia-driver-ctr -- modinfo nvidia | grep -i sig
    ```

    In the `nvidia-smi` output, confirm that the GPU is an H100 and the driver version starts with the branch you selected. `modinfo` should show signer fields. For example:

    ```output
    signer:         NVIDIA CERTIFICATE
    sig_key:        <key-id>
    sig_hashalgo:   sha512
    ```

    Missing signer fields indicate that the module isn't signed despite the image tag.
7. Set the GPU ready state so that confidential GPU workloads can run, and then confirm the confidential computing settings:

    ```bash
    kubectl exec -n gpu-operator $DRIVER_POD -c nvidia-driver-ctr -- nvidia-smi conf-compute -srs 1
    kubectl exec -n gpu-operator $DRIVER_POD -c nvidia-driver-ctr -- nvidia-smi conf-compute -q
    ```

    In the output from `nvidia-smi conf-compute -q`, confirm that `CC State` is `ON` and `CC GPUs Ready State` is `Ready`. For example:

    ```output
    ==============NVSMI CONF-COMPUTE LOG==============
    
        CC State                   : ON
        Multi-GPU Mode             : None
        CPU CC Capabilities        : AMD SEV-SNP(vTOM Mode)
        GPU CC Capabilities        : CC Capable
        TDISP Mode                 : Disabled
        CC GPUs Ready State        : Ready
    ```

    Important

    Set the GPU ready state once when you bring up the node, and don't unset it. If you unset the ready state, the GPU becomes unusable until you restart the underlying VM. Don't toggle the ready state as a per-workload attestation gate.
8. Confirm that the GPU is schedulable:

    ```bash
    kubectl get node "$GPU_NODE" -o jsonpath='{.status.capacity.nvidia\.com/gpu}'
    ```

    The output should show the number of GPUs available on the node. For this example, it should show `1` for a single GPU.

## Clean up resources

To clean up the resources you created for the NVIDIA GPU Operator, delete the namespace:

```bash
kubectl delete namespace gpu-operator
```

You can also delete the node pool that you created for the NVIDIA GPU Operator by using the [`az aks nodepool delete`](/en-us/cli/azure/aks#az-aks-nodepool-delete) command. For example:

```azurecli
az aks nodepool delete \
    --resource-group myResourceGroup \
    --cluster-name myAKSCluster \
    --name gpupool
```