---
title: View Repositories in the Azure portal - Azure Container Registry | Microsoft Learn
description: Use the Azure portal to view Azure Container Registry repositories, which host Docker container images and other supported artifacts.
canonicalUrl: https://learn.microsoft.com/en-us/azure/container-registry/container-registry-repositories
platformId: 82c211af-e647-a5c4-ebc5-2f97c0bf6201
source_path: articles/container-registry/container-registry-repositories.md
---

# View Repositories in the Azure portal - Azure Container Registry

Azure Container Registry allows you to store Docker container images and other artifacts in [repositories](container-registry-concepts#repository). When you push images to repositories, you can see a list of the repositories hosting your images, as well as any image tags, in the Azure portal.

To view a repository and its image tags in the Azure portal, follow these steps:

1. In the [Azure portal](https://portal.azure.com), go to the container registry where you pushed the Nginx image.
2. Under **Services**, select **Repositories** to see a list of the repositories that contain the images in the registry.
3. Select a repository to see the image tags within that repository.

For example, if you followed the steps in [Push and pull an image](container-registry-get-started-docker-cli) and didn't subsequently delete the image, you should have an Nginx image in your container registry. The instructions in that article specify that you tag the `nginx` image with a `samples` namespace tag, resulting in `/samples/nginx`. In this case, you see something similar to the following image:

[![Screenshot showing a repository and tags for a container registry in the Azure portal.](media/container-registry-repositories/container-registry-repositories.png)](media/container-registry-repositories/container-registry-repositories.png#lightbox)