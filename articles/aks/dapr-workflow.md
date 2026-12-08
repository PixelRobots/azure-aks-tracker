---
title: Deploy Workflows with the Dapr Extension for AKS - Azure Kubernetes Service | Microsoft Learn
description: Learn how to deploy and run Dapr Workflow on your Azure Kubernetes Service (AKS) clusters via the Dapr extension.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks/dapr-workflow
platformId: e8cc521c-ebb2-9f8a-b977-f5f2a3ed88d3
source_path: articles/aks/dapr-workflow.md
---

# Deploy Workflows with the Dapr Extension for AKS - Azure Kubernetes Service

With Dapr Workflow, you can easily orchestrate messaging, state management, and failure-handling logic across various microservices. Dapr Workflow can help you create long-running, fault-tolerant, and stateful applications.

In this guide, you use the [provided order processing workflow example](https://github.com/Azure-Samples/dapr-workflows-aks-sample) to:

- Create an Azure Container Registry and an AKS cluster for this sample.
- Install the Dapr extension on your AKS cluster.
- Deploy the sample application to AKS.
- Start and query workflow instances using HTTP API calls.

The workflow example is an ASP.NET Core project with:

- A [`Program.cs` file](https://github.com/Azure-Samples/dapr-workflows-aks-sample/blob/main/Program.cs) that contains the setup of the app, including the registration of the workflow and workflow activities.
- Workflow definitions found in the [`Workflows` directory](https://github.com/Azure-Samples/dapr-workflows-aks-sample/blob/main/Workflows/OrderProcessingWorkflow.cs).
- Workflow activity definitions found in the [`Activities` directory](https://github.com/Azure-Samples/dapr-workflows-aks-sample/tree/main/Activities).

## Prerequisites

- An [Azure subscription](https://azure.microsoft.com/pricing/purchase-options/azure-account?cid=msft_learn) with Owner or Admin role
- [An Azure Kubernetes Service Role-Based Access Control Admin role](/en-us/azure/role-based-access-control/built-in-roles#azure-kubernetes-service-rbac-admin)
- The latest version of the [Azure CLI](/en-us/cli/azure/install-azure-cli)
- The latest version of [Dapr](https://docs.dapr.io/getting-started/install-dapr-cli/)
- Latest [Docker](https://docs.docker.com/get-docker/)
- Latest [Helm](https://helm.sh/docs/intro/install/)

## Set up the environment

### Clone the sample project

Clone the example workflow application.

```bash
git clone https://github.com/Azure-Samples/dapr-workflows-aks-sample.git
```

Navigate to the sample's root directory.

```bash
cd dapr-workflows-aks-sample
```

### Create a Kubernetes cluster

Create a resource group to hold the AKS cluster.

```bash
az group create --name <your-resource-group> --location eastus
```

Create an AKS cluster.

```bash
az aks create --resource-group <your-resource-group> --name <your-AKS-cluster> --node-count 2 --generate-ssh-keys 
```

[Make sure `kubectl` is installed and pointed to your AKS cluster.](tutorial-kubernetes-deploy-cluster#connect-to-cluster-using-kubectl) If you use the Azure Cloud Shell, `kubectl` is already installed.

For more information, see the [Deploy an AKS cluster](tutorial-kubernetes-deploy-cluster) tutorial.

## Deploy the application to AKS

### Install Dapr on your AKS cluster

Install the Dapr extension on your AKS cluster. Before you start, make sure you:

- [Install or update the `k8s-extension`](dapr#add-the-azure-cli-extension-for-cluster-extensions)
- [Register the `Microsoft.KubernetesConfiguration` service provider](dapr#register-the-kubernetesconfiguration-resource-provider)

```bash
az k8s-extension create --cluster-type managedClusters --cluster-name myAKSCluster --resource-group <your-resource-group> --name dapr --extension-type Microsoft.Dapr
```

After a few minutes, the output shows the Dapr connection to your AKS cluster. Next, initialize Dapr on your cluster.

```bash
dapr init -k
```

Verify that Dapr is installed:

```bash
kubectl get pods -A
```

### Deploy the Redis actor state store component

Navigate to the `Deploy` directory in your forked version of the sample:

```bash
cd Deploy
```

Deploy the Redis component:

```bash
helm repo add bitnami https://charts.bitnami.com/bitnami
helm install redis bitnami/redis
kubectl apply -f redis.yaml
```

### Run the application

Once Redis is deployed, deploy the application to AKS:

```bash
kubectl apply -f deployment.yaml
```

Expose the Dapr sidecar and the sample app:

```bash
kubectl apply -f service.yaml
export APP_URL=$(kubectl get svc/workflows-sample -o jsonpath='{.status.loadBalancer.ingress[0].ip}')
export DAPR_URL=$(kubectl get svc/workflows-sample-dapr -o jsonpath='{.status.loadBalancer.ingress[0].ip}')
```

Verify that the above commands were exported:

```bash
echo $APP_URL
echo $DAPR_URL
```

## Start the workflow

Now that the application and Dapr are deployed to the AKS cluster, you can now start and query workflow instances. Restock items in the inventory using the following API call to the sample app:

```bash
curl -X GET $APP_URL/stock/restock
```

Start the workflow:

```bash
curl -i -X POST $DAPR_URL/v1.0/workflows/dapr/OrderProcessingWorkflow/start \
  -H "Content-Type: application/json" \
  -H "dapr-app-id: dwf-app" \
  -d '{"Name": "Paperclips", "TotalCost": 99.95, "Quantity": 1}'
```

Expected output includes an auto-generated instance ID:

```
HTTP/1.1 202 Accepted
Content-Type: application/json
Traceparent: 00-00000000000000000000000000000000-0000000000000000-00
Date: Tue, 23 Apr 2024 15:35:00 GMT
Content-Length: 21

 {"instanceID":"<generated-id>"}
```

Check the workflow status:

```bash
curl -i -X GET $DAPR_URL/v1.0/workflows/dapr/OrderProcessingWorkflow/<instance-id> \
  -H "dapr-app-id: dwf-app"
```

Expected output:

```json
HTTP/1.1 200 OK
Content-Type: application/json
Traceparent: 00-00000000000000000000000000000000-0000000000000000-00
Date: Tue, 23 Apr 2024 15:51:02 GMT
Content-Length: 580
```

Monitor the application logs:

```bash
kubectl logs -l run=workflows-sample -c workflows-sample --tail=20
```

Expected output:

```
{
  "instanceID":"1234",
  "workflowName":"OrderProcessingWorkflow",
  "createdAt":"2024-04-23T15:35:00.156714334Z",
  "lastUpdatedAt":"2024-04-23T15:35:00.176459055Z",
  "runtimeStatus":"COMPLETED",
  "dapr.workflow.input":"{ \"input\" : {\"Name\": \"Paperclips\", \"TotalCost\": 99.95, \"Quantity\": 1}}",
  "dapr.workflow.output":"{\"Processed\":true}"
}
```

Notice that the workflow status is marked as completed.