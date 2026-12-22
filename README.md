# Azure Container Services Documentation & Release Tracker

Stay on top of meaningful changes to **Azure Kubernetes Service (AKS)**, **Azure Container Registry (ACR)**, **Application Gateway for Containers (AGC)**, and **Kubernetes Fleet Manager** docs and releases.
This project fetches updates from multiple Microsoft repos, filters out noise with AI, then publishes a clean tracker page to WordPress. It also creates a weekly digest post for email.

**Live tracker:** [https://pixelrobots.co.uk/aks-docs-tracker/](https://pixelrobots.co.uk/aks-docs-tracker/)


## What it does

* **Published documentation updates**
  Tracks the last 7 days of meaningful article-body changes on Microsoft Learn,
  using snapshots for the product scopes previously collected from:
  - `MicrosoftDocs/azure-aks-docs` (AKS and Fleet Manager)
  - `MicrosoftDocs/azure-management-docs` (Azure Container Registry, Azure Arc-enabled Kubernetes and Azure Linux)
  - `MicrosoftDocs/azure-docs` (Application Gateway for Containers)
  - `MicrosoftDocs/azure-aks-docs/articles/aks-hybrid-edge` (AKS Hybrid and Edge / AKS Arc)
  - `MicrosoftDocs/SupportArticles-docs` (AKS support and troubleshooting articles)
  
  Groups changes by page, filters trivial edits, and writes AI summaries with intelligent product categorization.
  AKS Automatic has its own product category for the Automatic documentation section
  and overview; troubleshooting articles remain under AKS Support. Both categories
  use distinct product icons on the tracker and in weekly digests.
  It does not require public GitHub documentation repositories to remain available.

* **AKS and App Net releases**
  Fetches the latest AKS releases from `Azure/AKS`, merges in dated App Net release notes from `Azure/AKS/appnet-notes`, and generates short summaries with highlights.

* **Azure product retirements**
  Reads all pages of the public Microsoft Release Communications collection filtered to Azure updates tagged `Retirements`, then normalizes notices to the tracked AKS and cloud-native product scope. A normalized archive is committed to the main branch so historical notices remain available beyond the rolling RSS window.
  The Retirements tab shows upcoming retirement dates and the past 12 calendar months, with undated notices retained separately. Upcoming deadlines are sorted nearest-first, followed by recent retirements newest-first, based on retirement dates rather than notification dates. Cards display product icons, the full source description and recommended actions without AI summarization. Refreshed notices preserve source links and supported formatting; older cached notices remain readable until refreshed. Product, retirement-period, text-search, and retirement-date sort controls can be combined. Month-only deadlines are kept through the end of their stated month.
  Retirement-date pills use dark surfaces with red for expired deadlines or those within 30 days, amber for deadlines within 90 days, and brand purple/yellow for later deadlines. Notice-update dates have a separate charcoal/purple pill. Source whitespace and wrapped lines are normalized while preserving paragraphs and list items. Descriptions longer than 700 characters show an excerpt with a yellow native Read more / Read less disclosure for the full source notice.

* **Publishes to WordPress**
  Updates a single WordPress Page every 6 hours via REST API.

* **Weekly email digest**
  On Sundays at 09:00 UTC, generates a compact roundup post in a hidden category for Icegram Express to send.


## How it works

### Published documentation snapshots

A separate Node.js workflow now snapshots the published Microsoft Learn pages
for all tracked documentation sources, including Fleet and Application Network.
It uses a vendored, patched copy of [merill/learn-mirror](https://github.com/merill/learn-mirror)
and stores Markdown history and collection state on the `docs-snapshots` branch
every six hours and before full publishing runs. The initial collection
establishes a baseline; it does not report every page as new.

See [published documentation snapshots](docs/learn-snapshots.md) for coverage,
setup, failure behaviour, seed refresh and local usage. The publishing workflow
uses validated snapshot diffs for docs, with the same WordPress layout and
documentation buttons only. Releases/CVEs keep their existing acquisition paths.

A separate [end-to-end snapshot preview](docs/snapshot-preview.md) runs real and
labelled synthetic changes through the existing summary pipeline and uploads
production-layout tracker/digest HTML for browser review. The preview itself
cannot publish to WordPress.

* **PowerShell script**
  `.github/scripts/generate-aks-updates.ps1` pulls data, runs optional AI summaries, and emits:

  * `html` for the tracker page
  * `digest_html` and `digest_title` for the weekly post
  * a `hash` to avoid unnecessary page updates

* **GitHub Actions**
  `.github/workflows/publish-aks-updates.yml` runs on a schedule:

  * Every 6 hours: regenerate content and push to the WordPress Page
  * Sundays 09:00 UTC: publish the weekly digest WordPress Post


## Repo layout

```
.github/
  workflows/
    publish-aks-updates.yml   # CI that runs the script and publishes to WP
  scripts/
    generate-aks-updates.ps1  # main script
```

## Requirements

* A WordPress site with:

  * Application Password for a user that can edit pages/posts
  * A Page created for the tracker (note its numeric ID)
  * Optional: Icegram Express for the weekly email
  * Optional: a hidden Category for the digest (note its ID)

* GitHub repository secrets:

| Secret name                | What it is                                       |
| -------------------------- | ------------------------------------------------ |
| `GITHUB_TOKEN`             | Provided by GitHub Actions by default            |
| `WP_URL`                   | Base URL, e.g. `https://pixelrobots.co.uk`       |
| `WP_USER`                  | WordPress username                               |
| `WP_APP_PASSWORD`          | WordPress Application Password                   |
| `WP_PAGE_ID`               | Numeric ID of the tracker page                   |
| `WP_WEEKLY_CATEGORY_ID`    | Numeric ID for hidden digest category (optional) |
| `WP_REST_PAGE_UPDATE`      | Optional: set to `true` to always update the tracker page via REST instead of plugin cache |
| `WP_CACHE_PURGE_TOKEN`     | Shared secret used to purge/warm the plugin cache after committing generated HTML |
| `WP_CACHE_PURGE_URL`       | Optional override for the plugin purge endpoint; defaults to `${WP_URL}/wp-json/aks-cve-tracker/v1/purge-cache` |
| `KRYSTAL_HOST`             | Optional SSH host for uploading generated WordPress HTML directly to Krystal |
| `KRYSTAL_PORT`             | Optional SSH port; defaults to `722` when unset |
| `KRYSTAL_USER`             | Optional Krystal/cPanel SSH username |
| `KRYSTAL_SSH_KEY`          | Optional private SSH key for the Krystal/cPanel account |
| `KRYSTAL_REMOTE_DIR`       | Optional remote directory for uploaded HTML files, e.g. `/home/user/public_html/wp-content/uploads/aks-tracker` |
| `OPENAI_API_KEY`           | Only if using OpenAI summaries (optional)        |
| `AZURE_OPENAI_APIURI`      | Only if using Azure OpenAI (optional)            |
| `AZURE_OPENAI_KEY`         | Only if using Azure OpenAI (optional)            |
| `AZURE_OPENAI_API_VERSION` | Only if using Azure OpenAI (optional)            |
| `AZURE_OPENAI_DEPLOYMENT`  | Only if using Azure OpenAI (optional)            |

> The script detects which AI provider is configured. If none, it still runs with simpler summaries.


## Schedule

* Page refresh: `0 */6 * * *` (every 6 hours)
* Weekly digest: `0 9 * * 0` (Sundays 09:00 UTC)

You can change these in `.github/workflows/publish-aks-updates.yml`.


## WordPress rendering

The Action commits generated tracker HTML to `wordpress/aks-tracker-page.html`, and the AKS CVE Tracker plugin renders that cached file on the WordPress page. When the `KRYSTAL_*` SSH secrets are set, the workflow also uploads `aks-tracker-page.html` and `aks-cve-section.html` directly to the configured Krystal directory. Configure the plugin's local file path settings to those uploaded files so WordPress reads them from disk before falling back to GitHub Raw.

The workflow can still call the plugin's lightweight purge endpoint after each source HTML commit, but this is optional. If Krystal/Imunify360 blocks `/wp-json/...` automation, leave the purge token unset and rely on the direct SSH upload plus Cloudflare purge step.

Manual workflow runs include an `ssh_upload_only` checkbox. Use it to upload the already-committed `wordpress/aks-tracker-page.html` and `wordpress/aks-cve-section.html` files to Krystal without regenerating content, committing changes, calling WordPress REST, or creating weekly posts.

The plugin caches tracker page HTML for 5 minutes by default, while the CVE section stays cached for 6 hours. After using the plugin's **Run GitHub Action** button, the tracker page refreshes every 60 seconds for 15 minutes. Set the plugin's **Cache purge token** setting to the same random value stored in the GitHub Actions `WP_CACHE_PURGE_TOKEN` secret.
For the weekly digest, the post is created with `status: "publish"` and the optional `categories: [<WP_WEEKLY_CATEGORY_ID>]`.

If you need the old behavior, set `WP_REST_PAGE_UPDATE` to `true`. Leaving it unset avoids bot-protection failures on `/wp-json/wp/v2/pages/...`.
The plugin can also trigger the workflow manually from `Settings > AKS CVE Tracker` when you add a GitHub token with Actions write access.

Manual workflow runs also have an `update_wordpress_page_via_rest` checkbox. Leave it unchecked for the plugin-cache path.

If you are using Icegram Express:

* Create a list and a campaign that sends the latest post from the digest category.
* Add a signup form to your tracker page so people can subscribe.
* Configure the form's fields, mailing list and consent in Icegram Express. The tracker preserves those settings and displays the list choice before the subscribe button.

Inline form example on the tracker page:

```
[email-subscribers-form id="2"]
```

Place it anywhere in the page HTML where you want the form to render.


## Local testing

You can run the script locally to see the generated JSON:

```powershell
pwsh ./.github/scripts/generate-aks-updates.ps1 | Set-Content out.json
Get-Content out.json -Raw | ConvertFrom-Json | Format-List *
```

To eyeball the HTML, write it out:

```powershell
$j = Get-Content out.json -Raw | ConvertFrom-Json
$j.html        | Set-Content content.html -Encoding UTF8
$j.digest_html | Set-Content digest.html  -Encoding UTF8
```

Open `content.html` in a browser to preview the structure.

## Contributing

Issues and PRs welcome. If you are adding sources, filters, or layout changes, include a short note in your PR that explains the rationale and shows a before/after.


## License

MIT. See [LICENSE](LICENSE).


Built by [pixelrobots.co.uk](https://pixelrobots.co.uk) with a little help from Open AI, GitHub Actions, and PowerShell.
