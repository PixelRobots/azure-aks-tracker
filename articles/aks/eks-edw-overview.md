---
title: Replicate an AWS EDW workload with KEDA and Karpenter in Azure Kubernetes Service (AKS) - Azure Kubernetes Service | Microsoft Learn
description: Learn how to replicate an AWS EKS event-driven workflow (EDW) workload with KEDA and Karpenter in AKS.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks/eks-edw-overview
platformId: 19c81b07-9b00-b35e-0e9c-9551f4c77d13
source_path: articles/aks/eks-edw-overview.md
---

# Replicate an AWS EDW workload with KEDA and Karpenter in Azure Kubernetes Service (AKS) - Azure Kubernetes Service

In this article, you learn how to replicate an Amazon Web Services (AWS) Elastic Kubernetes Service (EKS) event-driven workflow (EDW) workload with [KEDA](https://keda.sh) and [Karpenter](https://karpenter.sh) in AKS.

This workload is an implementation of the [competing consumers](/en-us/azure/architecture/patterns/competing-consumers) pattern using a producer/consumer app that facilitates efficient data processing by separating data production from data consumption. You use KEDA to scale pods running consumer processing and Karpenter to autoscale Kubernetes nodes.

If you plan to migrate an AWS workload to Azure, see [Migrate compute from Amazon Web Services to Azure](/en-us/azure/migration/migrate-compute-from-aws), which includes [example migration scenarios](/en-us/azure/migration/migrate-compute-from-aws#migration-scenarios) that might align to your use case. For a more detailed understanding of the AWS workload, see [Scalable and Cost-Effective Event-Driven Workloads with KEDA and Karpenter on Amazon EKS](https://aws.amazon.com/blogs/containers/scalable-and-cost-effective-event-driven-workloads-with-keda-and-karpenter-on-amazon-eks/).

## Deployment process

1. [**Understand the conceptual differences**](eks-edw-understand): Start by reviewing the differences between AWS and AKS in terms of services, architecture, and deployment.
2. [**Rearchitect the workload**](eks-edw-rearchitect): Analyze the existing AWS workload architecture and identify the components or services that you need to redesign to fit AKS. You need to make changes to the workload infrastructure, application architecture, and deployment process.
3. [**Update the application code**](eks-edw-refactor): Ensure your code is compatible with Azure APIs, services, and authentication models.
4. [**Prepare for deployment**](eks-edw-prepare): Modify the AWS deployment process to use the Azure CLI.
5. [**Deploy the workload**](eks-edw-deploy): Deploy the replicated workload in AKS and test the workload to ensure that it functions as expected.

## Prerequisites

- An Azure account. If you don't have one, create a [free account](https://azure.microsoft.com/pricing/purchase-options/azure-account?cid=msft_learn) before you begin.
- The **Owner**[Azure built-in role](/en-us/azure/role-based-access-control/built-in-roles), or the **User Access Administrator** and **Contributor** built-in roles, on a subscription in your Azure account.
- [Azure CLI](/en-us/cli/azure/install-azure-cli) version 2.56 or later.
- [Azure Kubernetes Service (AKS) preview extension](draft#install-the-aks-preview-azure-cli-extension).
- [jq](https://jqlang.github.io/jq/) version 1.5 or later.
- [Python 3.12](https://www.python.org/downloads/) or later.
- [kubectl](https://kubernetes.io/docs/tasks/tools/install-kubectl/) version 1.21.0 or later
- [Helm](https://helm.sh/docs/intro/install/) version 3.0.0 or later
- [Visual Studio Code](https://code.visualstudio.com/Download) or equivalent.

### Download the Azure application code

The **completed** application code for this workflow is available in our [GitHub repository](https://github.com/Azure-Samples/aks-event-driven-replicate-from-aws). Clone the repository to a directory called `aws-to-azure-edw-workshop` on your local machine by running the following command:

```bash
git clone https://github.com/Azure-Samples/aks-event-driven-replicate-from-aws ./aws-to-azure-edw-workshop
```

After you clone the repository, navigate to the `aws-to-azure-edw-workshop` directory and start Visual Studio Code by running the following commands:

```bash
cd aws-to-azure-edw-workshop
code .
```