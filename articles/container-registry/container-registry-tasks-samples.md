---
title: Sample Azure Container Registry (ACR) Tasks - Azure Container Registry | Microsoft Learn
description: Explore sample Azure Container Registry (ACR) tasks to efficiently build, run, and patch container images
canonicalUrl: https://learn.microsoft.com/en-us/azure/container-registry/container-registry-tasks-samples
platformId: 674c5cd2-78f8-90f4-c042-14a8ffd4314d
source_path: articles/container-registry/container-registry-tasks-samples.md
---

# Sample Azure Container Registry (ACR) Tasks - Azure Container Registry

This article links to example `task.yaml` files and associated Dockerfiles for several [Azure Container Registry Tasks](container-registry-tasks-overview) (ACR Tasks) scenarios.

For additional examples, see the [Azure samples](https://github.com/Azure-Samples/acr-tasks) repo.

## Scenarios

- **Build image** - [YAML](https://github.com/Azure-Samples/acr-tasks/blob/master/build-hello-world.yaml), [Dockerfile](https://github.com/Azure-Samples/acr-tasks/blob/master/hello-world.dockerfile)
- **Run container** - [YAML](https://github.com/Azure-Samples/acr-tasks/blob/master/bash-echo.yaml)
- **Build and push image** - [YAML](https://github.com/Azure-Samples/acr-tasks/blob/master/build-push-hello-world.yaml), [Dockerfile](https://github.com/Azure-Samples/acr-tasks/blob/master/hello-world.dockerfile)
- **Build and run image** - [YAML](https://github.com/Azure-Samples/acr-tasks/blob/master/build-run-hello-world.yaml), [Dockerfile](https://github.com/Azure-Samples/acr-tasks/blob/master/hello-world.dockerfile)
- **Build and push multiple images** - [YAML](https://github.com/Azure-Samples/acr-tasks/blob/master/build-push-hello-world-multi.yaml), [Dockerfile](https://github.com/Azure-Samples/acr-tasks/blob/master/hello-world.dockerfile)
- **Build and test images in parallel** - [YAML](https://github.com/Azure-Samples/acr-tasks/blob/master/when-parallel.yaml), [Dockerfile](https://github.com/Azure-Samples/acr-tasks/blob/master/hello-world.dockerfile)
- **Build and push images to multiple registries** - [YAML](https://github.com/Azure-Samples/acr-tasks/blob/master/multipleRegistries/testtask.yaml), [Dockerfile](https://github.com/Azure-Samples/acr-tasks/blob/master/multipleRegistries/hello-world.dockerfile)