---
title: Migrate from ingress-nginx to Application Gateway for Containers | Microsoft Learn
description: Learn how to move workloads from the community ingress-nginx controller or managed NGINX ingress with the AKS application routing add-on to Application Gateway for Containers, with an annotation mapping, converted manifests, and a side-by-side cutover.
canonicalUrl: https://learn.microsoft.com/en-us/azure/application-gateway/for-containers/migrate-from-ingress-nginx-to-application-gateway-for-containers
platformId: 3ced2f01-fd1b-1f86-ed41-088869fc6058
source_path: articles/application-gateway/for-containers/migrate-from-ingress-nginx-to-application-gateway-for-containers.md
---

# Migrate from ingress-nginx to Application Gateway for Containers

This article shows you how to move HTTP, HTTPS, and gRPC workloads that use the Kubernetes Ingress API on ingress-nginx to Application Gateway for Containers. It covers two starting points:

- **Community ingress-nginx**, installed with Helm or manifests from the [kubernetes/ingress-nginx](https://github.com/kubernetes/ingress-nginx) project.
- **[Managed NGINX ingress with the application routing add-on](/en-us/azure/aks/app-routing)**, which is based on ingress-nginx.

To confirm that your controller is in scope, check the `.spec.controller` field of its IngressClass. It's `k8s.io/ingress-nginx` for community ingress-nginx, and `webapprouting.kubernetes.azure.com/nginx` or a value that starts with `approuting.kubernetes.azure.com/` for managed NGINX ingress. If your controller is Application Gateway Ingress Controller (AGIC), see [Migrate from AGIC to Application Gateway for Containers](migrate-from-agic-to-agc).

You run Application Gateway for Containers alongside ingress-nginx, translate and validate each workload, and then move clients over with a DNS change. Because both run at the same time, you can roll back by reverting DNS until you remove ingress-nginx. This article migrates your workloads to Gateway API. For the decisions to make before you start, and the differences that apply to every migration, see [Migrate to Application Gateway for Containers](migrate-to-application-gateway-for-containers).

Caution

The Kubernetes project [retired ingress-nginx](https://kubernetes.io/blog/2025/11/11/ingress-nginx-retirement/). Best-effort maintenance ended in March 2026, and the project no longer ships releases or security fixes. Microsoft provided official support for critical security patches for application routing add-on NGINX Ingress resources through **November 2026**, and that support has ended.

## Migration approach

The migration follows the same pattern for every workload:

1. **Assess** the Ingress resources, annotations, and global controller settings you depend on (Step 1).
2. **Deploy** ALB Controller and an Application Gateway for Containers resource next to ingress-nginx (Steps 2 and 3).
3. **Translate** each Ingress resource to Gateway API resources, with certificates and optional private frontends (Steps 4 through 6).
4. **Validate** the new frontend directly, while clients still use ingress-nginx (Step 7).
5. **Cut over** by changing DNS, then watch traffic drain from ingress-nginx (Step 8).
6. **Decommission** ingress-nginx after all workloads are moved (Step 9).

Repeat Steps 4 through 8 for each hostname or group of hostnames. You don't need to move everything at once.

ingress-nginx and ALB Controller use different ingress classes, so each controller only acts on its own resources. Community ingress-nginx uses `nginx` by default, managed NGINX ingress uses `webapprouting.kubernetes.azure.com` by default, and Application Gateway for Containers uses `azure-alb-external`. Each one also has its own frontend: ingress-nginx uses an Azure Load Balancer IP address, and Application Gateway for Containers uses a frontend FQDN in the format `*.fzXX.alb.azure.com`.

## Prerequisites

- An AKS cluster in a [region where Application Gateway for Containers is available](overview#supported-regions).
- The cluster uses [Azure CNI](/en-us/azure/aks/configure-azure-cni) or [Azure CNI Overlay](/en-us/azure/aks/concepts-network-azure-cni-overlay). If your cluster uses kubenet, [migrate it to Azure CNI Overlay](/en-us/azure/aks/update-azure-cni) first.
- Workload identity and the OIDC issuer are enabled on the cluster.
- A subnet with at least 250 available IP addresses (a /24 or larger) that you can delegate to Application Gateway for Containers.
- Azure CLI with the `alb` extension, Helm 3, `kubectl`, and [`jq`](https://jqlang.org/).
- Access to change the DNS records for the hostnames you migrate.

## Step 1: Assess your ingress-nginx deployment

Before you change anything, build an inventory of what ingress-nginx serves today and which ingress-nginx features those workloads rely on.

### Find your ingress-nginx controllers and ingress classes

# [Community ingress-nginx](#tab/community)
List Helm releases and ingress classes. The community chart creates an ingress class named `nginx` by default.

```bash
helm list -A | grep -i ingress-nginx
kubectl get ingressclass
```

Set the release name and namespace from the `helm list` output. The rest of this article uses them.

```bash
NGINX_RELEASE='<ingress-nginx Helm release name>'
NGINX_NAMESPACE='<ingress-nginx namespace>'
```

Record the controller's load balancer IP address. You use it later to compare the old and new paths.

```bash
kubectl get service -A -l app.kubernetes.io/name=ingress-nginx \
  -o custom-columns=NAMESPACE:.metadata.namespace,NAME:.metadata.name,TYPE:.spec.type,IP:.status.loadBalancer.ingress[0].ip
```

Export the controller ConfigMap so you know which global settings, such as `use-forwarded-headers`, `proxy-body-size`, or `ssl-protocols`, apply to every Ingress. The ConfigMap name depends on your Helm release name.

```bash
kubectl get configmap -n "$NGINX_NAMESPACE" -o yaml > ingress-nginx-configmaps.yaml
```

# [Managed NGINX ingress](#tab/app-routing)
Managed NGINX ingress with the application routing add-on can run more than one controller. Each `NginxIngressController` has its own ingress class and load balancer IP address. The default controller uses the class `webapprouting.kubernetes.azure.com`. Additional controllers use the class set in `spec.ingressClassName`, which defaults to `nginx.approuting.kubernetes.azure.com`.

```bash
kubectl get nginxingresscontrollers -o custom-columns=NAME:.metadata.name,CLASS:.spec.ingressClassName
kubectl get service -n app-routing-system
```

Also note which managed NGINX ingress integrations you use, so you can plan how each one carries over:

- **Azure Key Vault certificates.** Ingress resources with the `kubernetes.azure.com/tls-cert-keyvault-uri` annotation get their certificate synced into a Secret named `keyvault-<ingress-name>`. See Step 5.
- **Azure DNS zones.** If you attached DNS zones with `az aks approuting zone add`, the add-on manages DNS records for your Ingress hostnames. Plan how you manage those records after the move. See Step 8.
- **Internal controllers.** A controller with the `service.beta.kubernetes.io/azure-load-balancer-internal: "true"` load balancer annotation serves private traffic. See Step 6.

---

### Inventory Ingress resources and annotations

Find the ingress classes that ingress-nginx and managed NGINX ingress serve. Select them by controller rather than by class name, because class names can be customized. If your community install sets a custom `controllerValue`, add it to the pattern.

```bash
NGINX_CONTROLLERS='^(k8s\.io/ingress-nginx|webapprouting\.kubernetes\.azure\.com/nginx|approuting\.kubernetes\.azure\.com/.+)$'

kubectl get ingressclass -o json | jq -r --arg re "$NGINX_CONTROLLERS" \
  '.items[] | select(.spec.controller | test($re)) | [.metadata.name, .spec.controller] | @tsv'
```

Build a regular expression from those class names, and a `jq` helper that selects the Ingress resources that use them. Ingress resources without a class are included and shown as `<default>`. Count them only if the cluster's default IngressClass is one of the classes from the previous command.

```bash
CLASS_REGEX="^($(kubectl get ingressclass -o json | jq -r --arg re "$NGINX_CONTROLLERS" \
  '[.items[] | select(.spec.controller | test($re)) | .metadata.name | gsub("\\."; "\\.")] | join("|")'))$"

JQ_NGINX='def cls: (.spec.ingressClassName // .metadata.annotations["kubernetes.io/ingress.class"] // "<default>");
          def nginx($re): select(cls | test($re) or . == "<default>");'
```

List each Ingress with its class, hostnames, number of path rules, and ingress-nginx annotations:

```bash
kubectl get ingress -A -o json | jq -r --arg re "$CLASS_REGEX" "$JQ_NGINX"'
  .items[] | nginx($re)
  | [.metadata.namespace, .metadata.name, cls,
     ([.spec.rules[]? | .host // "*"] | unique | join(",")),
     ([.spec.rules[]?.http.paths[]?] | length),
     ([(.metadata.annotations // {}) | keys[]
        | select(startswith("nginx.ingress.kubernetes.io/"))
        | sub("nginx.ingress.kubernetes.io/"; "")] | join(","))]
  | @tsv' | column -t -s $'\t'
```

Count how often each annotation is used, so you can prioritize the mapping work:

```bash
kubectl get ingress -A -o json | jq -r --arg re "$CLASS_REGEX" "$JQ_NGINX"'
  [.items[] | nginx($re) | (.metadata.annotations // {}) | keys[]
   | select(startswith("nginx.ingress.kubernetes.io/"))]
  | group_by(.) | map([length, .[0]]) | sort_by(-.[0])[] | @tsv'
```

Find snippet annotations. Snippets inject raw NGINX configuration, so review each one and map its intent to a Gateway API feature.

```bash
kubectl get ingress -A -o json | jq -r --arg re "$CLASS_REGEX" "$JQ_NGINX"'
  .items[] | nginx($re) | . as $i | (.metadata.annotations // {}) | keys[]
  | select(test("snippet$")) | "\($i.metadata.namespace)/\($i.metadata.name): \(.)"'
```

Get totals so you can size your deployment, and check them against the [known limits](migrate-to-application-gateway-for-containers#known-limits-and-differences). Each Ingress path on a host becomes one routing rule, so the host and path rules total is a close estimate of the routing rules you need. Add one rule for each hostname that gets an HTTP to HTTPS redirect.

```bash
kubectl get ingress -A -o json | jq -r --arg re "$CLASS_REGEX" "$JQ_NGINX"'
  [.items[] | nginx($re)] as $ing
  | "Ingress resources: \($ing | length)",
    "Hostnames: \([$ing[] | .spec.rules[]? | .host // "*"] | unique | length)",
    "Host and path rules: \([$ing[] | .spec.rules[]?.http.paths[]?] | length)",
    "Backend services: \([$ing[] | .metadata.namespace as $ns
        | .spec.rules[]?.http.paths[]?.backend.service.name // empty | "\($ns)/\(.)"] | unique | length)"'
```

### Record upstream dependencies

List anything outside the cluster that points at the ingress-nginx IP address: DNS records and their TTL values, Azure Front Door origins, Traffic Manager endpoints, firewall allow lists, and partner allow lists. Application Gateway for Containers frontends are FQDNs, so each of these needs to change during cutover.

## Step 2: Deploy ALB Controller

Install ALB Controller in the same cluster as your current ingress controller. ALB Controller acts only on its own GatewayClasses and ingress classes, so your existing Ingress resources keep serving traffic through your current controller while you migrate.

Follow one of these articles:

- [Deploy ALB Controller with Helm](quickstart-deploy-application-gateway-for-containers-alb-controller-helm) (recommended). Install version 1.13.0, which needs Kubernetes 1.32 or later. This version implements Gateway API v1.6.2 and includes CORS, HTTPRoute timeouts, request mirroring, private frontends, and JWT validation.
- [Deploy ALB Controller with the ALB Controller add-on](quickstart-deploy-application-gateway-for-containers-alb-controller-addon). The ALB Controller add-on is in preview and works with AKS Standard and AKS Automatic clusters. If you use AKS Automatic, you must use the ALB Controller add-on.

If you install with Helm on a cluster that already has Gateway API CRDs, such as from the [AKS managed Gateway API installation](/en-us/azure/aks/managed-gateway-api), set `albController.installGatewayApiCRDs=false`. The ALB Controller add-on uses the managed Gateway API installation, so it needs no extra setting.

Check that the controller is running and the GatewayClass is accepted:

```bash
kubectl get pods -n azure-alb-system
kubectl get gatewayclass azure-alb-external -o jsonpath='{.status.conditions[?(@.type=="Accepted")].status}'
```

## Step 3: Create the Application Gateway for Containers resource

Choose a [deployment strategy](overview#deployment-strategies), and follow its article:

- [Managed by ALB Controller](quickstart-create-application-gateway-for-containers-managed-by-alb-controller): you create an `ApplicationLoadBalancer` resource in the cluster, and ALB Controller creates the Azure resources.
- [Bring your own (BYO) deployment](quickstart-create-application-gateway-for-containers-byo-deployment): you create the Application Gateway for Containers resource, a frontend, and an association in Azure.

Either way, the association subnet needs to reach the pods behind your Ingress resources. Creating it in the cluster's virtual network is the simplest option.

The rest of this article uses these values from that article. Set them in your shell:

```bash
ALB_SUBNET_ID='<resource ID of the subnet delegated to Microsoft.ServiceNetworking/trafficControllers>'
RESOURCE_ID='<BYO only: resource ID of the Application Gateway for Containers resource>'
```

The examples in Step 4 assume an `ApplicationLoadBalancer` named `alb` in the `alb-infra` namespace for a managed deployment, or a frontend named `frontend-01` for BYO. Replace them with your names.

## Step 4: Translate your Ingress resources to Gateway API

Plan for a small number of shared Gateways rather than one Gateway per application. Each frontend serves one Gateway, so a shared Gateway lets many applications use the same frontend. Platform teams typically own the Gateway and its certificates, and application teams own their HTTPRoutes. When application teams also need to manage their own hostnames, listeners, and certificates, use [ListenerSet](multi-team-shared-gateway) with ALB Controller 1.13.0 or later. The platform team authorizes namespaces on the shared Gateway, and each team attaches its listeners without editing the Gateway. For the steps, see [Configure a multi-team shared gateway with Gateway API ListenerSet](how-to-multi-team-listeners-gateway-api).

### Annotation mapping

The following table maps common ingress-nginx annotations (prefix `nginx.ingress.kubernetes.io/`) to Application Gateway for Containers. The **Migration utility** column shows whether the migration utility converts the annotation: **Yes** means it does, **Partial** means you need to finish or fix the result, and **No** means you configure it yourself. The last column suggests how to keep the behavior.

| ingress-nginx annotation | Gateway API | Migration utility | Notes and workarounds |
| --- | --- | --- | --- |
| `rewrite-target` | [`URLRewrite` filter](how-to-url-rewrite-gateway-api) with `ReplacePrefixMatch` or `ReplaceFullPath` | Partial | Express capture-group rewrites as a prefix or full-path rewrite. The common "strip a prefix" pattern maps to `ReplacePrefixMatch: /`. See the example. The utility converts this pattern. Check that the generated match type is `PathPrefix`, which `ReplacePrefixMatch` needs. |
| `use-regex` | `RegularExpression` path match (RE2) | Yes | ingress-nginx applies case-insensitive regex to **every** path on a host once any Ingress for that host sets `use-regex` or `rewrite-target`. Application Gateway for Containers regular expression matching is case-sensitive. To keep the ingress-nginx behavior, start the pattern with `(?i)`. |
| `app-root` | `RequestRedirect` with `ReplaceFullPath` on an `Exact``/` match | Yes |  |
| `permanent-redirect`, `temporal-redirect`, `*-redirect-code` | [`RequestRedirect` filter](how-to-url-redirect-gateway-api) | Yes | Supported status codes: 301, 302, 307, and 308. |
| `ssl-redirect`, `force-ssl-redirect` | `RequestRedirect` with `scheme: https` on a route bound to the port 80 listener | Partial | ingress-nginx redirects HTTP to HTTPS with a **308** automatically when an Ingress has TLS. In Gateway API, you add this redirect as its own route, which lets you choose the status code. The utility adds a redirect only when one of these annotations is set, and its redirect has no status code, so Gateway API's default of 302 applies. Set `statusCode: 308`. |
| `from-to-www-redirect` | `RequestRedirect` with `hostname` on a route for the other hostname | Yes |  |
| `backend-protocol: HTTPS` | [`BackendTLSPolicy`](how-to-end-to-end-tls-gateway-api) (`alb.networking.azure.io/v1`) | Yes |  |
| `backend-protocol: GRPC`, `GRPCS` | [`GRPCRoute`](grpc) | No | The utility reports an error for these Ingresses. Create the `GRPCRoute` yourself. |
| `proxy-ssl-secret`, `proxy-ssl-verify`, `proxy-ssl-name`, `proxy-ssl-server-name` | `BackendTLSPolicy` CA certificate and `sni` | No | Use [backend mTLS](how-to-backend-mtls-gateway-api) if ingress-nginx presented a client certificate to the backend. |
| `proxy-read-timeout`, `proxy-send-timeout` | HTTPRoute `timeouts.request` and `timeouts.backendRequest` | Partial | The utility writes `proxy-read-timeout` to a `RoutePolicy`. Move it to the HTTPRoute `timeouts` field, which takes precedence (ALB Controller 1.11.1 and later). NGINX timeouts apply between reads. The Application Gateway for Containers request timeout covers the **whole** request, including streaming. The default is 60 seconds. Raise it, or set it to `0`, for long downloads and streams. |
| `enable-cors`, `cors-*` | [`CORS` filter](how-to-cors-gateway-api) | No | Available in ALB Controller 1.11.1 and later. ingress-nginx defaults `cors-allow-origin` to `*` and `cors-allow-credentials` to `true`. With credentials allowed, Application Gateway for Containers echoes the request origin instead of returning `*`. Set origins explicitly. |
| `custom-headers`, `configuration-snippet` with `more_set_headers` | [`RequestHeaderModifier`, `ResponseHeaderModifier`](how-to-header-rewrite-gateway-api) | No | Set static header values. |
| `upstream-vhost` | `URLRewrite` with `hostname` | Yes | Set the `Host` header with the `hostname` field of the rewrite. |
| `x-forwarded-prefix` | `RequestHeaderModifier` adding `X-Forwarded-Prefix` with a static value | Yes | Application Gateway for Containers always adds `x-forwarded-for`, `x-forwarded-proto`, and `x-request-id`. |
| `canary`, `canary-weight` | Weighted `backendRefs` ([traffic splitting](how-to-traffic-splitting-gateway-api)) | Partial | The utility sets the weight on the canary route's backends. Merge the canary and main backends into one rule yourself. |
| `canary-by-header`, `canary-by-header-value`, `canary-by-header-pattern` | A rule with a header match (exact or regular expression) | Yes |  |
| `canary-by-cookie` | Not supported | No | Use `canary-by-header` with a header match, or weighted `backendRefs`, instead. |
| `affinity: cookie`, `session-cookie-name`, `session-cookie-max-age` | [`RoutePolicy``sessionAffinity`](session-affinity) | Yes | Session affinity uses the `ring-hash` strategy in a [`BackendLoadBalancingPolicy`](load-balancing-strategies). |
| `upstream-hash-by` | Not supported | No | You can't choose a hash key, such as a header, cookie, or source IP address. If you need clients to stick to one backend, use cookie-based [session affinity](session-affinity). |
| `load-balance` | `BackendLoadBalancingPolicy` (`round-robin`, `least-request`, `ring-hash`, load-aware) | Partial | The utility accepts `round_robin` and reports other values as unsupported. Set the strategy yourself. |
| `mirror-target`, `mirror-request-body`, `mirror-host` | [`RequestMirror` filter](how-to-request-mirroring-gateway-api) | No | Available in ALB Controller 1.12.1 and later. `mirror-target` is a URL, but the filter needs a Kubernetes `Service` as its `backendRef`. Mirror to a Service in the cluster. The filter can also mirror a percentage or fraction of requests. |
| `proxy-next-upstream`, `proxy-next-upstream-tries` | Built-in retries | No | Application Gateway for Containers has built-in retries that you can't configure. Remove these annotations. |
| Source IP allow lists, `denylist-source-range` | NSG rules on the association subnet, or a [WAF](web-application-firewall) custom rule that matches the client IP address | No | Use NSG rules on the association subnet (associations created on or after April 23, 2026) to restrict sources for the whole frontend. If you need IP filtering per listener, use WAF custom rules. |
| `limit-rps`, `limit-rpm`, `limit-connections` | WAF rate-limit custom rule | No | Set rate limits with WAF rate-limit custom rules in the [WAF](web-application-firewall) policy that you attach to the Gateway, listener, or route. |
| `enable-modsecurity`, `enable-owasp-core-rules`, `modsecurity-snippet` | [WAF](web-application-firewall) with Default Rule Set 2.1 | Partial | The utility creates a WAF policy resource that points at an Azure WAF policy you supply with `--waf-id`. It doesn't convert `modsecurity-snippet`. |
| `auth-url`, `auth-signin`, `auth-response-headers`, `auth-snippet` | [JWT validation](jwt-validation) (preview), or an authentication proxy as the backend | No | Use JWT validation for bearer tokens. For other sign-in flows, route to an authentication proxy such as oauth2-proxy that sits in front of the application. |
| `auth-type: basic`, `auth-secret`, `auth-realm` | None | No | Application Gateway for Containers doesn't support basic authentication. Authenticate in the application. |
| `auth-tls-secret`, `auth-tls-verify-client`, `auth-tls-verify-depth` | [Frontend mTLS](how-to-frontend-mtls-gateway-api) | Yes |  |
| `ssl-ciphers`, ConfigMap `ssl-protocols` | [`FrontendTLSPolicy`](tls-policy) with a predefined policy | Partial | Choose the predefined policy closest to your cipher list. The utility maps `ssl-ciphers` to a predefined policy. It doesn't read the ConfigMap. |
| `default-backend` | A catch-all `PathPrefix``/` rule | No |  |
| `server-snippet`, `configuration-snippet` | The Gateway API feature that matches each snippet's intent | No | Headers map to header modifiers, redirects to `RequestRedirect`, and access rules to WAF. |
| `server-alias` | Add the hostname to the HTTPRoute `hostnames` | Yes |  |
| `enable-access-log`, `enable-opentelemetry` | [Diagnostic logs](diagnostics) and [metrics](application-gateway-for-containers-metrics) | No | Logging is set on the Application Gateway for Containers resource rather than per route. |

WebSockets and server-sent events work without extra configuration. See [WebSockets](websockets) and [Server-sent events](server-sent-events).

For annotations not listed here, see ingress-nginx features without an equivalent and the [known limits](migrate-to-application-gateway-for-containers#known-limits-and-differences) that apply to every migration.

### Generate Gateway API resources with the migration utility

The [Application Gateway for Containers Migration Utility](https://github.com/Azure/Application-Gateway-for-Containers-Migration-Utility) reads Ingress resources that use ingress-nginx annotations and writes Gateway API resources for Application Gateway for Containers, with a report that shows how it handled each annotation. The utility doesn't change anything in your cluster. For an overview of its options, see [Migration utility](migrate-to-application-gateway-for-containers#migration-utility).

1. Build the utility for your platform. It requires Go 1.25 or later. To build binaries for every platform, run `./build.sh` instead, which writes them to `bin/`.

    ```bash
    git clone https://github.com/Azure/Application-Gateway-for-Containers-Migration-Utility.git
    cd Application-Gateway-for-Containers-Migration-Utility
    go build -o agc-migration ./cmd
    ```
2. Convert one ingress class at a time, using the classes you found in Step 1. The utility only reads Ingress resources whose class matches `--ingress-class`. For managed NGINX ingress, pass `webapprouting.kubernetes.azure.com` or the class of each additional `NginxIngressController`. Ingress resources with no class aren't converted.

    For a deployment managed by ALB Controller:

    ```bash
    ./agc-migration cluster --provider nginx --ingress-class nginx \
      --managed-subnet-id $ALB_SUBNET_ID --output-dir ./agc-output
    ```

    The output includes an `ApplicationLoadBalancer` resource for the subnet. If you already created one in Step 3, delete the generated one and point the Gateway's `alb-name` and `alb-namespace` annotations at yours.

    For a BYO deployment:

    ```bash
    ./agc-migration cluster --provider nginx --ingress-class nginx \
      --byo-resource-id $RESOURCE_ID --output-dir ./agc-output
    ```

    The generated Gateway has the `alb.networking.azure.io/alb-id` annotation but no frontend. A BYO Gateway must define its frontend, so add the frontend you created under `spec.addresses`, as shown in the example.

    To convert manifests from source control instead of a live cluster, use `files` in place of `cluster` and pass the YAML files. Add `--waf-id` with an Azure WAF policy resource ID if you use ModSecurity.
3. Read the report. Each annotation is listed as completed, warning, not supported, or error, with a recommendation. Plan manual work for everything that isn't completed.
4. Review the generated resources, and make these changes before you apply them:

    - **One Gateway for everything.** The utility creates one Gateway named `alb-gateway` in the namespace of the first Ingress, sorted by namespace and name, with `allowedRoutes` set to `All`. Move it to a platform namespace and restrict `allowedRoutes` if you need to. With more than one class, merge the Gateways from each run.
    - **HTTP to HTTPS redirects.** A TLS Ingress gets only an HTTPS listener. The utility adds an HTTP listener and a redirect only for Ingress resources that set `ssl-redirect` or `force-ssl-redirect`, and that redirect covers every hostname and uses a 302. Add the redirect that ingress-nginx performed by default, with `statusCode: 308`.
    - **`ImplementationSpecific` paths.** The utility converts them to `Exact` matches. ingress-nginx treats them as prefixes unless regular expressions are on, so `/docs` no longer matches `/docs/page`. Change them to `PathPrefix`.
    - **Rewrites with `use-regex`.** For the `/prefix(/|$)(.*)` pattern, the rewrite becomes `ReplacePrefixMatch`, but the match type can come out as `RegularExpression`, which isn't valid with that rewrite. Set it to `PathPrefix`.
    - **Timeouts.**`proxy-read-timeout` becomes a `RoutePolicy`. Replace it with `timeouts.request` on the HTTPRoute rule, and delete the `RoutePolicy` if nothing else uses it.
    - **Not converted.** Add CORS filters, request mirroring, gRPC routes, backend CA certificates from `proxy-ssl-*`, and merged canary rules by hand, as shown in the annotation mapping.
    - **Private frontends.** Check the GatewayClass for workloads that served private traffic. See Step 6.
5. Apply the reviewed resources and check their status, as shown in the example.

### Example: convert an Ingress

The following Ingress runs on ingress-nginx. It serves `store.contoso.com`, strips the `/api` prefix before sending requests to `store-api`, sets a 120-second read timeout and CORS for one origin, and redirects HTTP to HTTPS implicitly because it has TLS.

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: store
  namespace: store
  annotations:
    nginx.ingress.kubernetes.io/use-regex: "true"
    nginx.ingress.kubernetes.io/rewrite-target: /$2
    nginx.ingress.kubernetes.io/proxy-read-timeout: "120"
    nginx.ingress.kubernetes.io/enable-cors: "true"
    nginx.ingress.kubernetes.io/cors-allow-origin: "https://www.contoso.com"
spec:
  ingressClassName: nginx
  tls:
  - hosts:
    - store.contoso.com
    secretName: store-tls
  rules:
  - host: store.contoso.com
    http:
      paths:
      - path: /api(/|$)(.*)
        pathType: ImplementationSpecific
        backend:
          service:
            name: store-api
            port:
              number: 8080
```

When you run the migration utility on this Ingress, it creates the Gateway, an HTTPRoute with the rewrite, and a `RoutePolicy` for the timeout. You add the CORS filter and the HTTP to HTTPS redirect yourself. The following steps show the result after review.

The example uses a shared Gateway that the platform team owns in `alb-infra`, and an HTTPRoute that the application team owns in `store`.

**Copy the certificate Secret.** Copy the existing certificate Secret next to the Gateway. During validation, DNS still points at your current ingress controller, so reuse the current certificate until you cut over. See Step 5.

```bash
kubectl get secret store-tls -n store -o json \
  | jq '{apiVersion, kind, type, data, metadata: {name: .metadata.name, namespace: "alb-infra"}}' \
  | kubectl apply -f -
```

**Create the Gateway.** It has an HTTP listener for redirects and an HTTPS listener for the application. `allowedRoutes` accepts HTTPRoutes from namespaces labeled `agc-routes: "true"`.

```bash
kubectl label namespace store agc-routes=true

kubectl apply -f - <<EOF
apiVersion: gateway.networking.k8s.io/v1
kind: Gateway
metadata:
  name: shared-gateway
  namespace: alb-infra
  annotations:
    alb.networking.azure.io/alb-namespace: alb-infra
    alb.networking.azure.io/alb-name: alb
spec:
  gatewayClassName: azure-alb-external
  listeners:
  - name: http
    port: 80
    protocol: HTTP
    allowedRoutes:
      namespaces:
        from: Selector
        selector:
          matchLabels:
            agc-routes: "true"
  - name: https-store
    port: 443
    protocol: HTTPS
    hostname: store.contoso.com
    allowedRoutes:
      namespaces:
        from: Selector
        selector:
          matchLabels:
            agc-routes: "true"
    tls:
      mode: Terminate
      certificateRefs:
      - kind: Secret
        group: ""
        name: store-tls
EOF
```

For a BYO deployment, replace the two annotations with `alb.networking.azure.io/alb-id: $RESOURCE_ID`, and add the frontend under `spec`:

```yaml
addresses:
- type: alb.networking.azure.io/alb-frontend
  value: frontend-01
```

**Create the HTTPRoutes.** The first one redirects HTTP to HTTPS with a 308, matching ingress-nginx. The second one strips `/api` and sets the timeout and CORS policy.

```bash
kubectl apply -f - <<EOF
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: store-https-redirect
  namespace: store
spec:
  parentRefs:
  - name: shared-gateway
    namespace: alb-infra
    sectionName: http
  hostnames:
  - store.contoso.com
  rules:
  - filters:
    - type: RequestRedirect
      requestRedirect:
        scheme: https
        statusCode: 308
---
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: store
  namespace: store
spec:
  parentRefs:
  - name: shared-gateway
    namespace: alb-infra
    sectionName: https-store
  hostnames:
  - store.contoso.com
  rules:
  - matches:
    - path:
        type: PathPrefix
        value: /api
    filters:
    - type: URLRewrite
      urlRewrite:
        path:
          type: ReplacePrefixMatch
          replacePrefixMatch: /
    - type: CORS
      cors:
        allowOrigins:
        - "https://www.contoso.com"
        allowCredentials: true
    timeouts:
      request: 120s
    backendRefs:
    - name: store-api
      port: 8080
EOF
```

With this route, `/api` and `/api/` go to `/`, and `/api/orders` goes to `/orders`, as they did with the NGINX capture groups. `PathPrefix` matches whole path segments, so `/apiv2` doesn't match.

**Check the status.** Check that the Gateway is programmed and the routes are accepted, and get the frontend FQDN.

```bash
kubectl get gateway shared-gateway -n alb-infra -o yaml
kubectl get httproute -n store store -o jsonpath='{.status.parents[*].conditions}'
kubectl get gateway shared-gateway -n alb-infra -o jsonpath='{.status.addresses[0].value}'
```

To send part of the traffic to a new version, the way `canary-weight` did, use weights on `backendRefs`:

```yaml
    backendRefs:
    - name: store-api
      port: 8080
      weight: 90
    - name: store-api-canary
      port: 8080
      weight: 10
```

To replace `mirror-target`, add a `RequestMirror` filter to the rule. This example sends a copy of 10 percent of requests to `store-api-shadow`, a Service in the same namespace:

```yaml
    filters:
    - type: RequestMirror
      requestMirror:
        backendRef:
          name: store-api-shadow
          port: 8080
        percent: 10
```

## Step 5: Configure TLS certificates

Application Gateway for Containers reads frontend certificates from Kubernetes Secrets in the cluster. It can't reference a certificate in Azure Key Vault directly, and it can't mount certificates with the [Secrets Store CSI driver](/en-us/azure/aks/csi-secrets-store-driver). A listener can use an ECDSA and an RSA certificate at the same time.

# [cert-manager](#tab/tls-cert-manager)
If you already use cert-manager, keep it. Enable its Gateway API support and add an issuer whose HTTP-01 solver uses a `gatewayHTTPRoute` that points at your Gateway. See [cert-manager and Let's Encrypt with Gateway API](how-to-cert-manager-lets-encrypt-gateway-api).

Tip

An HTTP-01 challenge goes to whichever frontend the hostname resolves to. Until you change DNS, that's your current ingress controller. During validation, copy the current certificate into a Secret next to the Gateway, or use a DNS-01 solver. Switch to HTTP-01 on Application Gateway for Containers after cutover.

# [Azure Key Vault](#tab/tls-key-vault)
To use certificates that you keep in Azure Key Vault, sync them into Kubernetes Secrets with a tool that writes regular Secrets, or move to cert-manager. For validation, you can also import a certificate into a Secret by hand.

---

Plan for certificate rotation. Application Gateway for Containers picks up a renewed certificate when the referenced Secret changes.

**Managed NGINX ingress with Azure Key Vault:** the add-on syncs Key Vault certificates into Secrets named `keyvault-<ingress-name>`. For validation, copy the synced Secret into the Gateway namespace, the same way as in the example. Treat this copy as temporary, because the add-on owns that Secret and stops updating it when you remove the Ingress.

## Step 6: (Optional) Configure private frontends

Private frontends are in **preview**. Consider them for:

- Workloads you serve from an internal ingress-nginx or managed NGINX ingress controller, such as one with the `azure-load-balancer-internal` annotation.
- Workloads that only internal clients or other clusters call, which you can take off the internet as part of the move.

Private ingress works differently from a private IP address on a load balancer or Application Gateway. A private frontend has no public IP address and no private IP address in your virtual network. Clients reach it only through Azure Private Link private endpoints that you create in their virtual networks and approve. This setup also works across virtual networks, subscriptions, tenants, and regions.

One Application Gateway for Containers resource can have a public and a private frontend at the same time, each with its own Gateway, routes, and WAF policy.

Requirements:

- ALB Controller 1.13.0 or later, installed with Helm.
- An association created on or after April 23, 2026.

Note

The ALB Controller add-on is in preview and doesn't support private frontends.

How you create it depends on your deployment strategy. In both cases, check the `gatewayClassName` in the migration utility output, and set it to `azure-alb-internal` for workloads that move to a private frontend.

- **Managed by ALB Controller:** Set `gatewayClassName: azure-alb-internal` on the Gateway, and ALB Controller creates a private frontend.
- **BYO:** Create the frontend with `az rest`, REST API version 2026-03-01 or later, and `publicNetworkAccess` set to `disabled`. Then set `gatewayClassName: azure-alb-internal` on the Gateway and reference the frontend under `spec.addresses`.

Then create a private endpoint in each client network, approve it, and create a DNS record for your hostname that resolves to the private endpoint's IP address. For the full procedure, see [Configure private ingress with Gateway API](how-to-private-ingress-gateway-api) and [Private ingress with Application Gateway for Containers](private-ingress).

Note

Clients that reached your current controller's private IP address through VNet peering or VPN connect through a private endpoint instead. Plan the private DNS changes as part of your cutover.

## Step 7: Validate before you change DNS

Test Application Gateway for Containers directly while clients still use your current ingress controller. Use `curl --resolve` to pin your hostname to the new frontend.

```bash
HOST='<hostname to test, such as store.contoso.com>'
CURRENT_IP='<frontend IP address of your current ingress controller, from Step 1>'
AGC_FQDN=$(kubectl get gateway <gateway-name> -n <gateway-namespace> -o jsonpath='{.status.addresses[0].value}')
agcIp=$(dig +short "$AGC_FQDN" | tail -1)

# New path through Application Gateway for Containers
curl -sS -o /dev/null -w '%{http_code}\n' --resolve "$HOST:443:$agcIp" "https://$HOST/"

# Existing path through your current ingress controller
curl -sS -o /dev/null -w '%{http_code}\n' --resolve "$HOST:443:$CURRENT_IP" "https://$HOST/"

# HTTP to HTTPS redirect
curl -sS -o /dev/null -w '%{http_code} %{redirect_url}\n' --resolve "$HOST:80:$agcIp" "http://$HOST/"
```

Check these items against the new frontend before you cut over:

- **Every hostname and path**, not only one URL. Include paths that relied on regular expressions or rewrites.
- **Certificates.** The certificate chain and SAN list match what clients expect. Don't use `--insecure`.
- **Redirects and headers.** Compare status codes and response headers with the existing path, including header name casing if clients depend on it.
- **Application behavior.** Test POST requests with bodies, authentication, large uploads, and long-running responses such as downloads, streaming, WebSockets, and gRPC, and confirm the request timeout on each route fits them.
- **Client IP address and request headers.** Applications read the client IP address from `x-forwarded-for`. Application Gateway for Containers [adds three request headers](application-gateway-for-containers-components#modifications-to-the-request): `x-forwarded-for`, `x-forwarded-proto`, and `x-request-id`. Update applications that read other headers your current controller adds.
- **Network policies.** Backend pods see Application Gateway for Containers traffic coming from addresses in the association subnet. If Kubernetes network policies only allow traffic from your current controller, also allow the association subnet's address range.
- **Load.** Run a probe loop for several minutes and watch for intermittent 5xx responses or status conditions that change.
- **Backend health.** Application Gateway for Containers runs its own [health probes](custom-health-probe) against each backend and stops sending traffic to backends that fail them. It uses a `HealthCheckPolicy` if you define one, then the pod's readiness probe. If neither exists, the default probe sends `GET /` with the `Host` header `localhost`, and treats only status codes 200 through 299 as healthy. If your application returns a redirect, 401, or 404 for that request, requests fail with a 5xx error even though the pods are ready. Configure a `HealthCheckPolicy` with a path, host, and status codes that your application returns.
- **Status.** The Gateway shows `Programmed`, and each HTTPRoute shows `Accepted` and `ResolvedRefs`.

If something fails, fix it on the Application Gateway for Containers side. Clients aren't affected until you change DNS.

For ingress-nginx, also check:

- **Regular expression paths.** ingress-nginx matched them without regard to case. Application Gateway for Containers matches them with case, unless the pattern starts with `(?i)`.
- **`X-Real-IP` and other ingress-nginx headers.** Application Gateway for Containers doesn't add `X-Real-IP`. It sends the client IP address in the [`x-forwarded-for`](application-gateway-for-containers-components#modifications-to-the-request) header instead. If the request already has an `x-forwarded-for` header, Application Gateway for Containers appends the client IP address, so read the last value. Update applications that read `X-Real-IP` to use `x-forwarded-for`.
- **Backends that never had a health check.** ingress-nginx sends traffic to every ready endpoint without its own probes. A backend that worked behind ingress-nginx can fail the Application Gateway for Containers default probe.

## Step 8: Cut over DNS

1. **Lower the TTL** of each record you move to 60 seconds, or the lowest value your provider allows, ahead of time. Wait for the old TTL to expire before you continue.
2. **Point the hostname at the frontend.** Application Gateway for Containers frontends are FQDNs that resolve to anycast IP addresses, so create a **CNAME** record to the frontend FQDN instead of an A record to an IP address. An apex domain can't be a CNAME. Use your DNS provider's alias or CNAME-flattening feature for apex records.
3. **Update upstream systems** at the same time: Azure Front Door origins, Traffic Manager endpoints, and firewall or partner allow lists. Use the frontend FQDN rather than a resolved IP address.
4. **Watch traffic drain** from your current ingress controller, and watch Application Gateway for Containers [metrics](application-gateway-for-containers-metrics) for the new traffic. Plan the cutover for a low-traffic period.
5. Keep the TTL low for a few hours, then raise it back to its normal value.

For managed NGINX ingress, watch traffic drain with its [Prometheus metrics](/en-us/azure/aks/app-routing-nginx-prometheus).

Important

**Managed NGINX ingress with Azure DNS zones:** if you attached Azure DNS zones to the add-on, it manages records for the hostnames on your managed NGINX Ingress resources. Before you change a record, remove that hostname from the Ingress resource, so the add-on doesn't manage the record you're changing.

If you use your own external-dns, ensure it doesn't manage the same hostname from both the Ingress resource and the new HTTPRoute.

## Roll back

Your current ingress controller keeps running until you remove it, so rollback only needs DNS:

1. Point the DNS records and upstream systems back at your current controller's frontend IP address.
2. Wait for the TTL to expire.
3. Fix the issue on the Application Gateway for Containers side, validate again, and repeat the cutover.

Rollback gets harder once you delete the Ingress resources or remove the controller. Keep both in place until traffic on your current controller stays at zero.

## Step 9: Decommission ingress-nginx

After you move all hostnames and ingress-nginx serves no traffic, remove it.

1. Delete the Ingress resources that you migrated.

    ```bash
    kubectl delete ingress store -n store
    ```
2. Remove the controller.

# [Community ingress-nginx](#tab/community)
```bash
    helm uninstall "$NGINX_RELEASE" -n "$NGINX_NAMESPACE"
    kubectl get validatingwebhookconfiguration | grep ingress-nginx
    kubectl get ingressclass nginx
    ```

The chart normally removes its admission webhook and ingress class. If either remains, delete it. A leftover webhook can block new Ingress resources, including ones for Application Gateway for Containers.

# [Managed NGINX ingress](#tab/app-routing)
Stop the add-on from creating the default controller by [setting the default NGINX ingress controller type](/en-us/azure/aks/app-routing-nginx-configuration#control-the-default-nginx-ingress-controller-configuration) to `None`. This setting doesn't delete a default controller that already exists, so list the `NginxIngressController` resources and delete each one, including `default`.

    ```azurecli
    az aks approuting update --resource-group <resource-group> --name <cluster-name> --nginx None
    kubectl get nginxingresscontroller
    kubectl delete nginxingresscontroller default
    ```

The `nginx` Deployment and Service stay until you delete the `NginxIngressController` that owns them. AKS deletes the managed public IP address when its Service is removed.

If you don't use the application routing add-on for anything else, you can [disable it](/en-us/azure/aks/app-routing) with `az aks approuting disable` instead. To avoid disrupting traffic, the add-on leaves some resources, such as ConfigMaps, Secrets, and the controller Deployment, in the `app-routing-system` namespace. Delete the namespace when you no longer need them:

    ```azurecli
    az aks approuting disable --resource-group <resource-group> --name <cluster-name>
    kubectl delete namespace app-routing-system
    ```

---
3. Remove DNS records, firewall rules, and monitoring that refer to the old IP address.
4. Switch any temporary certificate copies to their long-term source, such as cert-manager with HTTP-01 on the new frontend.

## Ingress-nginx features without an equivalent

These ingress-nginx features have no direct equivalent in Application Gateway for Containers. For the differences that apply to every migration, see [Known limits and differences](migrate-to-application-gateway-for-containers#known-limits-and-differences).

| ingress-nginx feature | What to use |
| --- | --- |
| `tcp-services` and `udp-services` ConfigMaps, `ssl-passthrough` | A `Service` of type `LoadBalancer`, with TLS terminated in the pod. |
| `backend-protocol: FCGI` or `AUTO_HTTP` | Serve the application over HTTP or HTTPS. |
| `proxy-body-size`, `client-body-buffer-size`, `proxy-buffering`, and other buffering annotations | None. Request body size and buffering aren't configurable. Check large uploads during validation. |
| `proxy-connect-timeout` | None. The backend connect timeout is fixed at 5 seconds. |
| `X-Real-IP` and other headers that ingress-nginx adds | Read the client IP address from `x-forwarded-for`, and set other headers in the application. |
| `auth-type: basic` | Authenticate in the application, or route to an authentication proxy as the backend. |
| `auth-url` | JWT validation if the service validated bearer tokens. Otherwise, an authentication proxy. |
| `auth-tls-pass-certificate-to-upstream` | Validate client certificates at the frontend with frontend mTLS. |
| Snippets, Lua, and custom templates | Map each snippet's intent to a Gateway API feature. |
| `custom-http-errors` | Return error pages from the application. |
| `canary-by-cookie`, `upstream-hash-by` | A header match or weighted `backendRefs`, and cookie-based session affinity. |