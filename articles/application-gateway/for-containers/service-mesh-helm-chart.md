---
title: ALB Service Mesh Helm Chart | Microsoft Learn
description: This article documents the latest Helm chart for Application Gateway for Containers' ALB Service Mesh Extension.
canonicalUrl: https://learn.microsoft.com/en-us/azure/application-gateway/for-containers/service-mesh-helm-chart
platformId: 16ff11a5-8c98-3491-de0e-7030fd81b0d1
source_path: articles/application-gateway/for-containers/service-mesh-helm-chart.md
---

# ALB Service Mesh Helm Chart

A Helm chart to install ALB Controller Service Mesh Extension on Kubernetes. This chart should only be installed after installation of ALB Controller ([Add-on](quickstart-deploy-application-gateway-for-containers-alb-controller-addon) or [Helm](quickstart-deploy-application-gateway-for-containers-alb-controller-helm)).

## Values

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| albServiceMeshExtension.image | object | `{"name":{"istioExtension":"application-lb/images/alb-controller-istio-extension","istioExtensionJob":"application-lb/images/alb-controller-base-image"},"pullPolicy":"IfNotPresent","registry":"mcr.microsoft.com"}` | alb-controller-servicemesh-extension image parameters |
| albServiceMeshExtension.image.name | object | `{"istioExtension":"application-lb/images/alb-controller-istio-extension","istioExtensionJob":"application-lb/images/alb-controller-base-image"}` | Image name defaults |
| albServiceMeshExtension.image.pullPolicy | string | `"IfNotPresent"` | Image pull policy for alb-controller-servicemesh-extension containers |
| albServiceMeshExtension.image.registry | string | `"mcr.microsoft.com"` | Image registry for alb-controller-servicemesh-extension containers |
| albServiceMeshExtension.imagePullSecrets | list | `[]` |  |
| albServiceMeshExtension.istioExtension | object | `{"replicaCount":2,"resource":{"limits":{"cpu":"50m","memory":"64Mi"},"requests":{"cpu":"25m","memory":"32Mi"}},"revision":""}` | alb-controller-istio-extension's parameters |
| albServiceMeshExtension.istioExtension.replicaCount | int | `2` | alb-controller-istio-extension pods' replica count |
| albServiceMeshExtension.istioExtension.resource | object | `{"limits":{"cpu":"50m","memory":"64Mi"},"requests":{"cpu":"25m","memory":"32Mi"}}` | alb-controller-istio-extension container resource parameters |
| albServiceMeshExtension.istioExtension.revision | string | `""` | istio's revision the alb-controller-istio-extension needs to connect to |
| albServiceMeshExtension.logLevel | string | `"info"` | Log level of alb-controller-servicemesh-extension containers |
| albServiceMeshExtension.provider | string | `"istio"` | Provider is the name of the service mesh provider |