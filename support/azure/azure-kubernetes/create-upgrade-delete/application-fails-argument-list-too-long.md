---
title: Troubleshoot application failures caused by argument list too long error message in AKS - Azure | Microsoft Learn
description: Troubleshoot the "argument list too long" error that causes application failures in Azure Kubernetes Service (AKS). Learn how to fix the cause and restore your app.
canonicalUrl: https://learn.microsoft.com/en-us/troubleshoot/azure/azure-kubernetes/create-upgrade-delete/application-fails-argument-list-too-long
platformId: 8207c8dd-557c-cae1-f788-9dbe467f7b30
source_path: support/azure/azure-kubernetes/create-upgrade-delete/application-fails-argument-list-too-long.md
---

# Troubleshoot application failures caused by argument list too long error message in AKS - Azure

## Summary

This article helps you troubleshoot the "argument list too long" error message that causes application failures in Azure Kubernetes Service (AKS). Learn how to identify the cause and apply a solution so that your application runs successfully.

## Symptoms

Your application fails when the [kubelet](https://kubernetes.io/docs/reference/command-line-tools-reference/kubelet/) tries to run the executable, and you receive an error message that resembles the following output.

> 
> standard\_init\_linux.go:228: exec user process caused: argument list too long

## Cause 1: The argument list provided to the executable is too long

The arguments that you provide to the application's executable are too long to process.

### Solution: Shorten the argument list

Eliminate any redundant or unnecessary arguments that you specify for the executable.

## Cause 2: The set of environment variables provided to the executable is too large

If you deploy too many services in one namespace, the environment variable list can become too large. The kubelet produces the error message when it tries to run the executable. The error occurs because the kubelet adds environment variables that record the host and port for each active service, so that [services can use this information to find other active services](https://kubernetes.io/docs/concepts/services-networking/connect-applications-service/#accessing-the-service).

### Solution 1: Reduce the number of active services

Reduce the total number of active services, so that the kubelet adds a smaller number of environment variables.

### Solution 2: Reconfigure the kubelet so that it doesn't add environment variables for the service host and port

Within the [PodSpec core API](https://kubernetes.io/docs/reference/generated/kubernetes-api/v1.23/#podspec-v1-core), set the `enableServiceLinks` field to `false`. This change reconfigures the kubelet behavior so that the host and port aren't automatically added as environment variables for each active service.

Warning

If your service relies on these environment variables to find other services, this field change causes the service to fail. To avoid this scenario, rely on DNS for service discovery instead of environment variables, by using [CoreDNS](https://kubernetes.io/docs/tasks/administer-cluster/coredns/).

**Third-party information disclaimer**

The third-party products that this article discusses are manufactured by companies that are independent of Microsoft. Microsoft makes no warranty, implied or otherwise, about the performance or reliability of these products.