---
title: Get on-demand logs for troubleshooting | Microsoft Learn
description: Learn how to get full on-demand logs in AKS Hybrid and Edge and send them to Microsoft.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks-hybrid-edge/local/hyperconverged/get-on-demand-logs
platformId: c78b4f7d-dfdb-57c8-43af-df2b1aedb210
source_path: articles/aks-hybrid-edge/local/hyperconverged/get-on-demand-logs.md
---

# Get on-demand logs for troubleshooting

> 
> Applies to: AKS on Azure Local

This article describes how to collect full on-demand logs and send them to Microsoft support for troubleshooting issues with AKS Hybrid and Edge.

## Prepare the SSH key

Before log collection, you must have the SSH key you obtained when you created the cluster. It is usually saved under the **~/.ssh** path; for example, **C:\Users\HciiDeploymentUser.ssh\id\_rsa**. If the SSH key is lost, the log can't be collected.

## Collect logs

You can collect logs using IPs or the `kubeconfig` parameter. If an IP is used, it collects the log from a particular node. If `kubeconfig` is used, it collects logs from all cluster nodes. This command generates a .zip file on the local disk. For other parameters, see the [Az CLI reference](/en-us/cli/azure/aksarc#az-aksarc-get-logs). You can also use the [Get-AzAksArcLog](/en-us/powershell/module/az.aksarc/get-azaksarclog) PowerShell command to collect logs. For more information, [see the PowerShell reference](/en-us/powershell/module/az.aksarc/get-azaksarclog).

```azurecli
az aksarc get-logs --ip 192.168.200.25 --credentials-dir ./.ssh --out-dir ./logs
```

Or

```azurecli
az aksarc get-logs --kubeconfig ./.kube/config --credentials-dir ./.ssh --out-dir ./logs
```

## Send logs to Microsoft Support

Contact Microsoft Support to send the logs to Microsoft. If the environment is disconnected, you must recover the network first.