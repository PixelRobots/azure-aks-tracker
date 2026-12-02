---
layout: Conceptual
title: What's new for Flux (GitOps) in Azure Arc enabled Kubernetes - Azure Arc | Microsoft Learn
canonicalUrl: https://learn.microsoft.com/en-us/azure/azure-arc/kubernetes/flux-gitops-release-notes
breadcrumb_path: ../../breadcrumb/azure-management/toc.json
feedback_help_link_url: https://learn.microsoft.com/answers/tags/146/azure-arc/
feedback_help_link_type: get-help-at-qna
feedback_product_url: https://feedback.azure.com/d365community/forum/5c778dec-0625-ec11-b6e6-000d3a4f0858
feedback_system: Standard
permissioned-type: public
recommendations: true
recommendation_types:
- Training
- Certification
uhfHeaderId: azure
ms.suite: office
author: davidsmatlak
learn_banner_products:
- azure
ms.reviewer: davidsmatlak
ms.author: davidsmatlak
ms.service: azure-arc
ms.subservice: azure-arc-kubernetes
description: Learn about supported versions of the microsoft.flux extension, along with important changes and improvements.
ms.date: 2026-12-01T00:00:00.0000000Z
ms.topic: release-notes
ai-usage: ai-assisted
locale: en-us
document_id: aa3df5fe-9267-9af4-6960-bfa998e2d694
document_version_independent_id: 84f5f4b2-f713-7f6b-6968-29909000210a
original_content_git_url: https://github.com/MicrosoftDocs/azure-management-docs-pr/blob/live/articles/azure-arc/kubernetes/flux-gitops-release-notes.md
site_name: Docs
depot_name: Learn.azure-management
page_type: conceptual
toc_rel: toc.json
asset_id: azure-arc/kubernetes/flux-gitops-release-notes
moniker_range_name: 
monikers: []
item_type: Content
source_path: articles/azure-arc/kubernetes/flux-gitops-release-notes.md
cmProducts:
- https://authoring-docs-microsoft.poolparty.biz/devrel/beac614b-f66d-40ed-a947-3996de709333
- https://authoring-docs-microsoft.poolparty.biz/devrel/68ec7f3a-2bc6-459f-b959-19beb729907d
spProducts:
- https://authoring-docs-microsoft.poolparty.biz/devrel/9da05372-4706-43ec-a899-f436adab380d
- https://authoring-docs-microsoft.poolparty.biz/devrel/90370425-aca4-4a39-9533-d52e5e002a5d
platformId: fc00b0c5-f1e3-4b66-49d9-fc33101b115d
---

# What's new for Flux (GitOps) in Azure Arc enabled Kubernetes - Azure Arc | Microsoft Learn

The Flux (GitOps) extension is updated on an ongoing basis. This article provides information about the most recent releases of the extension.

Important

To ensure continued compatibility and avoid errors, update your sources to remove references to deprecated APIs and ensure that clusters are running the latest version of the extension.

The [most recent version of the Flux (GitOps) extension](flux-gitops-release-notes) and the two previous versions (N-2) are supported. We generally recommend that you use the most recent version of the extension.

When a new version of the `microsoft.flux` extension is released, it can take several days for the new version to become available in all regions.

## Deprecation and removal notice: Changes to `microsoft.flux` extension

The following Flux APIs have been removed in upstream Flux versions 2,7, 2.8 and 2.9:

- Deprecated APIs in group `source.toolkit.fluxcd.io/v1beta1` and `source.toolkit.fluxcd.io/v1beta2`
- Deprecated APIs in group `kustomize.toolkit.fluxcd.io/v1beta1` and `kustomize.toolkit.fluxcd.io/v1beta2`
- Deprecated APIs in group `helm.toolkit.fluxcd.io/v2beta1` and `helm.toolkit.fluxcd.io/v2beta2`
- Deprecated APIs in group `notification.toolkit.fluxcd.io/v1beta1` and `notification.toolkit.fluxcd.io/v1beta2`
- Deprecated APIs in group `image.toolkit.fluxcd.io/v1beta1` and `image.toolkit.fluxcd.io/v1beta2`

For more information, see https://github.com/fluxcd/flux2/issues/5572.

**Required action:** To ensure continued compatibility and avoid disruptions, update your sources to remove references to deprecated APIs as soon as possible. If your clusters are running 1.20.4 or lower, upgrade them to an interim version (1.21.0 - 1.22.2) first, and then upgrade to version 1.23.0.

Migrate all your resources to the Flux stable APIs in your sources (Git repositories, OCI repositories, buckets, blob storage) by replacing the API version in the manifests:

- `Kustomization` to `kustomize.toolkit.fluxcd.io/v1`
- `HelmRelease` to `helm.toolkit.fluxcd.io/v2`
- `Bucket` to `source.toolkit.fluxcd.io/v1`
- `GitRepository` to `source.toolkit.fluxcd.io/v1`
- `HelmChart` to `source.toolkit.fluxcd.io/v1`
- `HelmRepository` to `source.toolkit.fluxcd.io/v1`
- `OCIRepository` to `source.toolkit.fluxcd.io/v1`
- `Receiver` to `notification.toolkit.fluxcd.io/v1`
- `Alert` to `notification.toolkit.fluxcd.io/v1beta3`
- `Provider` to `notification.toolkit.fluxcd.io/v1beta3`
- `ImageRepository` to `image.toolkit.fluxcd.io/v1`
- `ImagePolicy` to `image.toolkit.fluxcd.io/v1`
- `ImageUpdateAutomation` to `image.toolkit.fluxcd.io/v1`

Note that the `ImageUpdateAutomation` commit template should use the fields `.Changed.FileChanges`, `.Changed.Objects` and `.Changed.Changes` instead of the deprecated `.Updated` and `.Changed.ImageResult` fields.

Once the manifests are updated in the sources, Flux will reconcile the new API versions.

## November 2026 - `microsoft.flux` version 1.26.6

Flux version: [v2.9.6](https://github.com/fluxcd/flux2/releases/tag/v2.9.6)

- source-controller: v1.9.6-12
- kustomize-controller: v1.9.6-11
- helm-controller: v1.6.5-12
- notification-controller: v1.9.4-11
- image-automation-controller: v1.2.5-11
- image-reflector-controller: v1.2.5-11

Changes in this version include:

- Updated the Flux extension's GitOps controllers to generate GitHub-compatible keys.
- Addressed security vulnerabilities in `fluxconfig-agent`, `fluxconfig-controller`, `fluent-bit-mdm`, `source-controller`, `kustomize-controller`, `helm-controller`, `notification-controller`, `image-automation-controller`, and `image-reflector-controller` by updating the Go packages and base images.

## October 2026 - `microsoft.flux` version 1.26.4

Changes in this version include:

- Addressed security vulnerabilities in `fluxconfig-agent`, `fluxconfig-controller`, `fluent-bit-mdm`, `source-controller`, `kustomize-controller`, `helm-controller`, `notification-controller`, `image-automation-controller`, and `image-reflector-controller` by updating the Go packages and base images. Azure Flux controllers are pinned to go1.26.

## October 2026 - `microsoft.flux` version 1.26.2

Flux version: [Release v2.9.6](https://github.com/fluxcd/flux2/releases/tag/v2.9.6)

- source-controller: v1.9.6-3
- kustomize-controller: v1.9.6-3
- helm-controller: v1.6.5-3
- notification-controller: v1.9.4-3
- image-automation-controller: v1.2.5-3
- image-reflector-controller: v1.2.5-3

Changes in this version include:

- Updated the bundled Flux controllers and CRDs to Flux v2.9.6, improving Helm release recovery and CRD upgrades, Azure Blob and Helm repository reconciliation, post-build substitution handling, and secret redaction.
- Preserved non-strict post-build substitution as the extension default while supporting explicit `true` or `false` configuration and rejecting conflicting generic feature-gate settings.
- Addressed security vulnerabilities in `fluxconfig-agent`, `fluxconfig-controller`, `fluent-bit-mdm`, `source-controller`, `kustomize-controller`, `helm-controller`, `notification-controller`, `image-automation-controller`, and `image-reflector-controller` by updating the Go packages and base images. Upstream controllers are pinned to go1.26.

## September 2026 - `microsoft.flux` version 1.25.1

Flux version: [Release v2.8.8](https://github.com/fluxcd/flux2/releases/tag/v2.8.8)

- source-controller: v1.8.5-6
- kustomize-controller: v1.8.5-5
- helm-controller: v1.5.5-5
- notification-controller: v1.8.4-6
- image-automation-controller: v1.1.4-5
- image-reflector-controller: v1.1.2-5

Changes in this version include:

- Enabled workload identity-based authentication for `fluxconfig-agent` when communicating with the Cluster Configuration data plane. On clusters with workload identity enabled, the resource provider now passes the `workload-identity` flag, tenant ID, and client ID to the Flux extension. The `fluxconfig-agent` uses a federated workload identity token instead of a shared or managed identity credential to authenticate to the data plane.
- Added the `kubernetes.azure.com/managedby` label to automatically upgraded Flux pods so that managed Flux workloads are consistently identifiable.
- Hardened the `allow-webhooks``NetworkPolicy` to restrict ingress to TCP port 9292 only. For more information, see [flux2 pull request #6028](https://github.com/fluxcd/flux2/pull/6028).
- Addressed security vulnerabilities in `fluxconfig-agent`, `fluxconfig-controller`, `fluent-bit-mdm`, `source-controller`, `kustomize-controller`, `notification-controller`, `image-automation-controller`, `image-reflector-controller`, and `helm-controller` by updating the Go packages and base images.

## August 2026 - `microsoft.flux` version 1.25.0

Flux version: [Release v2.8.8](https://github.com/fluxcd/flux2/releases/tag/v2.8.8)

- source-controller: v1.8.5-3
- kustomize-controller: v1.8.5-2
- helm-controller: v1.5.5-2
- notification-controller: v1.8.4-3
- image-automation-controller: v1.1.4-2
- image-reflector-controller: v1.1.2-2

Changes in this version include:

- Updated the Flux extension to upstream Flux v2.8.8. This update moves the `helm-controller` from Helm v3 to Helm v4, which changes some default behaviors, including the use of server-side apply and kstatus-based health checks. For more information, see [Helm v4 support](https://fluxcd.io/blog/2026/02/flux-v2.8.0/#helm-v4-support) in the upstream Flux v2.8.0 release notes. To restore the Helm v3 default behavior, enable the `useHelm3Defaults` setting as described in [Restore Helm v3 default behavior](tutorial-use-gitops-flux2#restore-helm-v3-default-behavior).
- Added a generic feature-gates passthrough to the `azure-k8s-flux` chart, allowing opt-in configuration of upstream Flux controller feature gates.
- Added support for configuring `--override-manager` on `helm-controller`.
- Hardened the Flux extension chart by adding type guards (`quote`, `int`) to interpolated values in the controller templates.
- Addressed security vulnerabilities in `fluxconfig-agent`, `fluxconfig-controller`, `fluent-bit-mdm`, `source-controller`, `kustomize-controller`, `notification-controller`, `image-automation-controller`, `image-reflector-controller`, and `helm-controller` by updating the Go packages and base images.

## August 2026 - `microsoft.flux` version 1.24.1

Flux version: [Release v2.7.5](https://github.com/fluxcd/flux2/releases/tag/v2.7.5)

- source-controller: v1.7.4-23
- kustomize-controller: v1.7.3-17
- helm-controller: v1.4.5-16
- notification-controller: v1.7.5-15
- image-automation-controller: v1.0.4-16
- image-reflector-controller: v1.0.4-13

Changes in this version include:

- Set image v1 APIs as storage version.
- Add notation to fluxconfig CRD.
- Addressed security vulnerabilities in `fluxconfig-agent`, `fluxconfig-controller`, `fluent-bit-mdm`, `source-controller`, `kustomize-controller`, `notification-controller`, `image-automation-controller`, `image-reflector-controller`, and `helm-controller` by updating the Go packages and base images.

## July 2026 - `microsoft.flux` version 1.24.0

Flux version: [Release v2.7.5](https://github.com/fluxcd/flux2/releases/tag/v2.7.5)

- source-controller: v1.7.4-20
- kustomize-controller: v1.7.3-15
- helm-controller: v1.4.5-15
- notification-controller: v1.7.5-13
- image-automation-controller: v1.0.4-15
- image-reflector-controller: v1.0.4-12

Changes in this version include:

- Enable ORAS notation client caching in `source-controller` version 1.7.4.
- Extension config enhancement to specify field managers disallowed to perform changes on managed resources using `override-manager` in `kustomize-controller`.
- Restore 2.7 CRDs for rolling forward clusters that have deprecated or removed Flux API usage.
- Addressed security vulnerabilities in `fluxconfig-agent`, `fluxconfig-controller`, `fluent-bit-mdm`, `source-controller`, `kustomize-controller`, `notification-controller`, `image-automation-controller`, `image-reflector-controller`, and `helm-controller` by updating the Go packages and base images.

## July 2026 - `microsoft.flux` version 1.23.3

Flux version: [Release v2.7.5](https://github.com/fluxcd/flux2/releases/tag/v2.7.5)

- source-controller: v1.7.4-16
- kustomize-controller: v1.7.3-13
- helm-controller: v1.4.5-13
- notification-controller: v1.7.5-11
- image-automation-controller: v1.0.4-13
- image-reflector-controller: v1.0.4-10

Changes in this version include:

- Addressed security vulnerabilities in `fluxconfig-agent`, `fluxconfig-controller`, `fluent-bit-mdm`, `source-controller`, `kustomize-controller`, `notification-controller`, `image-automation-controller`, `image-reflector-controller`, and `helm-controller` by updating the Go packages and base images.

## June 2026 - `microsoft.flux` version 1.23.1

Flux version: [Release v2.7.5](https://github.com/fluxcd/flux2/releases/tag/v2.7.5)

- source-controller: v1.7.4-13
- kustomize-controller: v1.7.3-12
- helm-controller: v1.4.5-11
- notification-controller: v1.7.5-10
- image-automation-controller: v1.0.4-12
- image-reflector-controller: v1.0.4-9

Changes in this version include:

- Addressed security vulnerabilities in `fluxconfig-agent`, `fluxconfig-controller`, `fluent-bit-mdm`, `source-controller`, `kustomize-controller`, `notification-controller`, `image-automation-controller`, `image-reflector-controller`, and `helm-controller` by updating the Go packages and base images.

## June 2026 - `microsoft.flux` version 1.23.0

Important

Clusters must be running version 1.21.0 or higher in order to subsequently upgrade to version 1.23.0, which includes the Flux 2.7 API version.

Flux version: [Release v2.7.5](https://github.com/fluxcd/flux2/releases/tag/v2.7.5)

- source-controller: v1.7.4-10
- kustomize-controller: v1.7.3-9
- helm-controller: v1.4.5-8
- notification-controller: v1.7.5-7
- image-automation-controller: v1.0.4-9
- image-reflector-controller: v1.0.4-6

Changes in this version include:

- Flux extension updates to v2.7.5 with new CRDs and controllers. A number of API versions have been removed. For more information, see the API removal notice.
- Allow configuring Flux controllers' Helm cache, index, and jitter interval percentage.
- Addressed security vulnerabilities in `fluxconfig-agent`, `fluxconfig-controller`, `fluent-bit-mdm`, `source-controller``kustomize-controller`, `notification-controller`, `image-automation-controller`, `image-reflector-controller` and `helm-controller` by updating the Go packages and base images.

## May 2026 - `microsoft.flux` version 1.22.2

Flux version: [Release v2.6.4](https://github.com/fluxcd/flux2/releases/tag/v2.6.4)

- source-controller: v1.6.4-19
- kustomize-controller: v1.6.1-20
- helm-controller: v1.3.2-11
- notification-controller: v1.6.0-16
- image-automation-controller: v0.41.2-19
- image-reflector-controller: v0.35.2-15

Changes in this version include:

- Addressed security vulnerabilities in `fluxconfig-agent`, `fluxconfig-controller`, `fluent-bit-mdm`, `source-controller``kustomize-controller`, `notification-controller`, `image-automation-controller`, `image-reflector-controller` and `helm-controller` by updating the Go packages and base images.

## May 2026 - `microsoft.flux` version 1.22.1

Flux version: [Release v2.6.4](https://github.com/fluxcd/flux2/releases/tag/v2.6.4)

- source-controller: v1.6.4-14
- kustomize-controller: v1.6.1-15
- helm-controller: v1.3.2-8
- notification-controller: v1.6.0-13
- image-automation-controller: v0.41.2-14
- image-reflector-controller: v0.35.2-12

Changes in this version include:

- Addressed security vulnerabilities in `fluxconfig-agent`, `fluxconfig-controller`, `fluent-bit-mdm`, `source-controller``kustomize-controller`, `notification-controller`, `image-automation-controller`, `image-reflector-controller` and `helm-controller` by updating the Go packages and base images.
- Made Flux extension pods compliant with pod security standards.
- Implemented design improvements for `WaitForReconciliation` logic in `fluxconfig-agent` and `fluxconfig-controller` to address bugs where provisioning state would get stuck in `Failed` state.
- Added support for cosign verification in `source-controller`.

## April 2026 - `microsoft.flux` version 1.21.1

Flux version: [Release v2.6.4](https://github.com/fluxcd/flux2/releases/tag/v2.6.4)

- source-controller: v1.6.4-13
- kustomize-controller: v1.6.1-15
- helm-controller: v1.3.2-8
- notification-controller: v1.6.0-12
- image-automation-controller: v0.41.2-14
- image-reflector-controller: v0.35.2-12

Changes in this version include:

- Addressed security vulnerabilities in `fluxconfig-agent`, `fluxconfig-controller`, `fluent-bit-mdm`, `source-controller``kustomize-controller`, `notification-controller`, `image-automation-controller`, `image-reflector-controller` and `helm-controller` by updating the Go packages and base images.

## April 2026 - `microsoft.flux` version 1.21.0

Flux version: [Release v2.6.4](https://github.com/fluxcd/flux2/releases/tag/v2.6.4)

- source-controller: v1.6.4-8
- kustomize-controller: v1.6.1-11
- helm-controller: v1.3.2-6
- notification-controller: v1.6.0-10
- image-automation-controller: v0.41.2-11
- image-reflector-controller: v0.35.2-10

Changes in this version include:

- Addressed security vulnerabilities in `fluxconfig-agent`, `fluxconfig-controller`, `fluent-bit-mdm`, `source-controller``kustomize-controller`, `notification-controller`, `image-automation-controller`, `image-reflector-controller` and `helm-controller` by updating the Go packages and base images.
- Migrated CRs in `etcd` storage for Flux CRDs that have deprecated API versions.
- Optimized logging to reduce logging footprint in `fluxconfig-agent` and `fluxconfig-controller`.

## March 2026 - `microsoft.flux` version 1.20.4

Flux version: [Release v2.6.4](https://github.com/fluxcd/flux2/releases/tag/v2.6.4)

- source-controller: v1.6.4-7
- kustomize-controller: v1.6.1-10
- helm-controller: v1.3.2-5
- notification-controller: v1.6.0-9
- image-automation-controller: v0.41.2-10
- image-reflector-controller: v0.35.2-9

Changes in this version include:

- Addressed security vulnerabilities in `fluxconfig-agent`, `fluxconfig-controller`, `fluent-bit-mdm`, `source-controller``kustomize-controller`, `notification-controller`, `image-automation-controller`, `image-reflector-controller` and `helm-controller` by updating the Go packages and base images.
- Workload identity support for notification controller.
- Ensure workload identity tenant ID and client ID settings areR correctly reflected in Flux controller deployments when updated.
- Compliance with deployment safeguards for AKS automatic.
- Object-level workload identity support for Flux controllers.

## February 2026 - `microsoft.flux` version 1.19.5

Flux version: [Release v2.6.4](https://github.com/fluxcd/flux2/releases/tag/v2.6.4)

- source-controller: v1.6.4
- kustomize-controller: v1.6.1
- helm-controller: v1.3.2
- notification-controller: v1.6.0
- image-automation-controller: v0.41.2
- image-reflector-controller: v0.35.2

Changes in this version include:

- Addressed security vulnerabilities in `fluxconfig-agent`, `fluxconfig-controller`, `fluent-bit-mdm`, `source-controller`, and `helm-controller` by updating the Go packages and base images.