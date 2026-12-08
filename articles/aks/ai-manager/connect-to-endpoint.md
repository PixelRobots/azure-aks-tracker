---
title: Connect an application to an AI Manager model endpoint by using an API key (preview) - Azure Kubernetes Service | Microsoft Learn
description: Use an OpenAI-compatible Python client and a namespace API key to send chat completion requests.
canonicalUrl: https://learn.microsoft.com/en-us/azure/aks/ai-manager/connect-to-endpoint
platformId: 18efe51d-0de5-b9d0-e5e6-770ff374c2bf
source_path: articles/aks/ai-manager/connect-to-endpoint.md
---

# Connect an application to an AI Manager model endpoint by using an API key (preview) - Azure Kubernetes Service

Use an OpenAI-compatible client to send requests to a model deployment through the namespace endpoint. This article uses the OpenAI Python client and a namespace API key. To use Microsoft Entra ID instead, see [Connect an application to an AI Manager model endpoint by using Microsoft Entra ID](connect-to-endpoint-entra-id). For Azure RBAC role assignment, see [Grant access to AI Manager](grant-access).

Important

AKS preview features are available on a self-service, opt-in basis. Previews are provided "as is" and "as available," and they're excluded from the service-level agreements and limited warranty. AKS previews are partially covered by customer support on a best-effort basis. As such, these features aren't meant for production use. For more information, see the following support articles:

- [AKS support policies](/en-us/azure/aks/support-policies)
- [Azure support FAQ](/en-us/azure/aks/faq)

## Before you begin

- A model deployment whose `provisioningState` is `Succeeded` and that has at least one ready replica (`currentReplicas` greater than `0`). To check readiness, see the [quickstart](quickstart). For state meanings, see [Provisioning states](reference#provisioning-states).
- Azure CLI with access to the AI Manager CLI extension for the public preview.
- An Azure sign-in for a subscription that contains the AI Manager.
- Python and the `openai` package.
- Permission to list namespace API keys. **Azure AIManager Inference User** grants this permission with the least privilege. **Azure AIManager User** and **Azure AIManager Contributor** also include it. Assign the role at the namespace or a parent scope.

## Get the endpoint and key

1. Set variables for your resource group, AI Manager, and namespace.

    ```azurecli
    az login
    az account set --subscription "<subscription-id>"
    
    export RESOURCE_GROUP="<resource-group>"
    export MANAGER_NAME="<ai-manager-name>"
    export NAMESPACE_NAME="<namespace-name>"
    ```
2. Retrieve the namespace endpoint and the primary namespace API key (`primaryKey`). The namespace also has a `secondaryKey` that works the same way.

    ```bash
    export AI_MANAGER_ENDPOINT="$(az aimanager namespace list-accesskeys \
      --resource-group "$RESOURCE_GROUP" \
      --aimanager "$MANAGER_NAME" \
      --name "$NAMESPACE_NAME" \
      --query endpoint \
      --output tsv)"
    
    export AI_MANAGER_API_KEY="$(az aimanager namespace list-accesskeys \
      --resource-group "$RESOURCE_GROUP" \
      --aimanager "$MANAGER_NAME" \
      --name "$NAMESPACE_NAME" \
      --query primaryKey \
      --output tsv)"
    ```
3. Confirm that both values are set. The command prints a message only if neither value is empty.

    ```bash
    test -n "$AI_MANAGER_ENDPOINT" && test -n "$AI_MANAGER_API_KEY" && echo "Endpoint and key retrieved."
    ```

The `endpoint` value is the OpenAI-compatible base URL. Use it as returned, including any path component.

## Send a request with the OpenAI Python client

1. Install the `openai` package if it isn't already installed.

    ```bash
    python -m pip install openai
    ```
2. Set the `model` value to your model deployment name. Then use `AI_MANAGER_ENDPOINT` and `AI_MANAGER_API_KEY` from Get the endpoint and key to send a chat completion request.

    ```bash
    export AI_MANAGER_DEPLOYMENT="<model-deployment-name>"
    ```

    ```python
    import os
    
    from openai import OpenAI
    
    client = OpenAI(
        api_key=os.environ["AI_MANAGER_API_KEY"],
        base_url=os.environ["AI_MANAGER_ENDPOINT"],
    )
    
    response = client.chat.completions.create(
        model=os.environ["AI_MANAGER_DEPLOYMENT"],
        messages=[
            {"role": "user", "content": "What does Kubernetes do?"},
        ],
    )
    
    print(response.choices[0].message.content)
    ```

The request uses the following values:

- **`model` field:** The model deployment name. Don't use the model catalog's `modelId` value.
- **`Authorization: Bearer` header:** Carries the namespace API key. The OpenAI client sends it automatically.
- **`api-key` header:** Carries the namespace API key for clients that set headers directly.

A successful request prints the response text from `choices[0].message.content`. The text varies by model. For a request using `curl`, see the [AI Manager quickstart](quickstart).