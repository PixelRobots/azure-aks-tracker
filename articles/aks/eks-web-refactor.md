---
title: Migrate Amazon Web Services (AWS) web application to Azure Kubernetes Service (AKS) - Azure Kubernetes Service | Microsoft Learn
description: Step-by-step guide on updating and migrating the AWS web application to Azure Kubernetes Service (AKS).
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks/eks-web-refactor
platformId: 18d6a5ad-87d5-78cf-f1c8-a330bae32de9
source_path: articles/aks/eks-web-refactor.md
---

# Migrate Amazon Web Services (AWS) web application to Azure Kubernetes Service (AKS) - Azure Kubernetes Service

This article outlines the steps necessary for migrating the Yelb application from AWS EKS to AKS. Please note that the [Yelb](https://github.com/mreferre/yelb/) application is self-contained and doesn't rely on external services, so it can be migrated from AWS to Azure without code changes.

## Migrating from AWS IAM to Azure RBAC

If the web application on AWS uses an [AWS Identity and Access Management (IAM)](https://aws.amazon.com/iam/) role for accessing managed services, you need to assign the role to the [EKS](https://docs.aws.amazon.com/en_us/eks/latest/userguide/what-is-eks.html) pods to grant access to AWS resources. In Azure, you can assign a [role](/en-us/azure/role-based-access-control/role-assignments-portal) to users, groups, service principals, or managed identities at a specific scope: management group, subscription, resource group, or resource. This allows you to grant specific permissions to the workload identity on a Microsoft Entra protected resource.

You can configure Azure RBAC using the following steps:

1. Create a [user-assigned managed identity](/en-us/entra/identity/managed-identities-azure-resources/how-manage-user-assigned-managed-identities?pivots=identity-mi-methods-azp) and [Kubernetes service account](https://kubernetes.io/docs/concepts/security/service-accounts/) for the workload.
2. Assign the necessary [roles](/en-us/azure/role-based-access-control/role-assignments-portal) to the managed identity to let the AKS-hosted workload access the required Microsoft Entra protected resources.
3. Enable the OpenID Connect (OIDC) issuer and Microsoft Entra Workload ID on your AKS cluster. For detailed instructions, see [Deploy and configure workload identity on an Azure Kubernetes Service (AKS) cluster](/en-us/azure/aks/workload-identity-deploy-cluster).
4. Create a token federation for the managed identity with the [Kubernetes service account](https://kubernetes.io/docs/concepts/security/service-accounts/) used by the workload on AKS.

[Microsoft Entra Workload ID](/en-us/azure/active-directory/develop/workload-identities-overview) uses [Service Account Token Volume Projection](https://kubernetes.io/docs/tasks/configure-pod-container/configure-service-account/#serviceaccount-token-volume-projection), specifically a service account, to enable pods to use a Kubernetes identity. A Kubernetes token is issued and [OIDC federation](https://kubernetes.io/docs/reference/access-authn-authz/authentication/#openid-connect-tokens) enables Kubernetes applications to securely access Azure resources with Microsoft Entra ID based on annotated service accounts.

Microsoft Entra Workload ID works well with the [Azure Identity client libraries](/en-us/azure/aks/workload-identity-overview?tabs=dotnet#azure-identity-client-libraries) or the [Microsoft Authentication Library](/en-us/azure/active-directory/develop/msal-overview), along with [application registration](/en-us/azure/active-directory/develop/application-model#register-an-application). These libraries enable your workload to authenticate seamlessly and access Azure cloud resources. For more information, see [Use Microsoft Entra Workload ID with Azure Kubernetes Service (AKS)](/en-us/azure/aks/workload-identity-overview?tabs=dotnet).