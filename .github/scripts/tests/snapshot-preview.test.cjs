'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const { test } = require('node:test');
const { buildChanges, body, createDemo, routeFor } = require('../snapshot-changes.cjs');
const { render, compare } = require('../render-snapshot-preview.cjs');
const { recordHealth, validateHealth } = require('../snapshot-health.cjs');

const now = new Date();
const root = path.resolve(__dirname, '../../..');
const article = 'articles/aks/what-is-aks.md';

function fixture(run) {
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'aks-snapshot-test-'));
  const git = (...args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8' }).trim();
  const commit = (message = 'Test content', date = now) => {
    git('add', '-A');
    const result = spawnSync('git', ['-C', repo, 'commit', '--allow-empty', '-m', message], {
      encoding: 'utf8', env: { ...process.env, GIT_AUTHOR_DATE: date.toISOString(), GIT_COMMITTER_DATE: date.toISOString() }
    });
    assert.equal(result.status, 0, result.stderr);
    return git('rev-parse', 'HEAD');
  };
  try {
    const baseline = createDemo(repo, now);
    run({ repo, git, commit, baseline, build: options => buildChanges({ repo, baseline, now, ...options }) });
  } finally {
    fs.rmSync(repo, { recursive: true, force: true });
  }
}

test('body normalization ignores front matter, CRLF and trailing whitespace', () => {
  assert.equal(body('---\nupdated_at: today\ntitle: One\n---\n# Article  \r\n\r\nText  \r\n'),
    body('---\nupdated_at: tomorrow\n---\n# Article\n\nText\n'));
});

test('all nine support routes retain the AKS Support product', () => {
  for (const category of ['availability-performance', 'connectivity', 'create-upgrade-delete',
    'error-codes', 'extensions', 'load-bal-ingress-c', 'logs', 'security', 'storage']) {
    assert.equal(routeFor(`support/azure/azure-kubernetes/${category}/test.md`).product, 'AKS Support');
  }
});

test('AKS Automatic routes are distinct without reclassifying automatic features or support', () => {
  for (const file of ['articles/aks/intro-aks-automatic.md',
    'articles/aks/automatic/quick-automatic-managed-network.md',
    'articles/aks/automatic/aks-automatic-sku-migration.md']) {
    const route = routeFor(file);
    assert.equal(route.product, 'AKS Automatic');
    assert.equal(route.source.repo, 'MicrosoftDocs/azure-aks-docs');
  }
  for (const file of ['articles/aks/what-is-aks.md',
    'articles/aks/automatic-pod-disruption-budget-management.md',
    'articles/aks/configure-automatic-zone-placement.md']) {
    assert.equal(routeFor(file).product, 'AKS');
  }
  assert.equal(routeFor('support/azure/azure-kubernetes/create-upgrade-delete/aks-automatic-troubleshoot.md').product, 'AKS Support');
});

test('Azure Agent Grid articles map to the MicrosoftDocs azure-docs source', () => {
  const route = routeFor('articles/agent-grid/overview.md');
  assert.equal(route.product, 'Azure Agent Grid');
  assert.equal(route.source.repo, 'MicrosoftDocs/azure-docs');
  assert.equal(route.route[1], 'azure/agent-grid/');
});

test('product icons distinguish AKS Support and Automatic for snapshot and legacy paths', () => {
  const script = path.join(root, '.github/scripts/generate-aks-updates.ps1').replace(/'/g, "''");
  const result = spawnSync('pwsh', ['-NoProfile', '-Command', `
    $ErrorActionPreference='Stop'
    $ast=[System.Management.Automation.Language.Parser]::ParseFile('${script}',[ref]$null,[ref]$null)
    foreach ($statement in $ast.EndBlock.Statements) {
      if ($statement -is [System.Management.Automation.Language.AssignmentStatementAst] -and
          $statement.Left.Extent.Text -in @('$Repositories','$ArcHybridAksIconUrl','$AksSupportIconUrl','$AzureAgentGridIconUrl')) {
        Invoke-Expression $statement.Extent.Text
      }
    }
    $ast.FindAll({param($node) $node -is [System.Management.Automation.Language.FunctionDefinitionAst] -and
      $node.Name -eq 'Get-ProductIconMeta'},$true) | ForEach-Object { Invoke-Expression $_.Extent.Text }
    $files=@('articles/aks/intro-aks-automatic.md','articles/aks/automatic/quick-automatic-managed-network.md',
      'articles/intro-aks-automatic.md','articles/automatic/quick-automatic-managed-network.md',
      'articles/aks/automatic-pod-disruption-budget-management.md','articles/aks/configure-automatic-zone-placement.md',
      'support/azure/azure-kubernetes/create-upgrade-delete/aks-automatic-troubleshoot.md',
      'articles/agent-grid/overview.md')
    @{
      icons=@($files | ForEach-Object { Get-ProductIconMeta -FilePath $_ -RepoName 'azure-aks-docs' })
      support_default=Get-ProductIconMeta -FilePath '' -RepoName 'SupportArticles-docs'
    } | ConvertTo-Json -Depth 4 -Compress
  `], { encoding: 'utf8', timeout: 30000 });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const data = JSON.parse(result.stdout);
  for (const icon of data.icons.slice(0, 4)) {
    assert.equal(icon.label, 'AKS Automatic');
    assert.equal(icon.alt, 'AKS Automatic');
    assert.equal(icon.url, 'https://az-icons.com/images/aks-automatic/icon.svg');
  }
  for (const icon of data.icons.slice(4, 6)) assert.equal(icon.label, 'AKS');
  for (const icon of [data.icons[6], data.support_default]) {
    assert.equal(icon.label, 'AKS Support');
    assert.equal(icon.url, 'https://az-icons.com/images/azure-support-center-blue/icon.svg');
  }
  assert.deepEqual(data.icons[7], {
    url: 'https://raw.githubusercontent.com/PixelRobots/azure-aks-tracker/main/wordpress-plugin/aks-cve-tracker/assets/agent-grid.svg',
    alt: 'Azure Agent Grid',
    label: 'Azure Agent Grid'
  });
});

test('qualified baseline does not replay existing articles; demo changes cover all eleven products', () => fixture(({ build, baseline }) => {
  const initial = build({ head: baseline });
  assert.equal(initial.changes.length, 0);
  assert.equal(initial.baseline_only, true);
  const changed = build();
  assert.equal(changed.changes.length, 11);
  assert.equal(new Set(changed.changes.map(item => item.product)).size, 11);
  for (const item of changed.changes) {
    assert.equal(item.status, 'modified');
    assert.ok(item.additions > 0);
    assert.ok(item.deletions > 0);
    assert.ok(item.patch.includes('## Security and operations'));
    assert.match(item.evidence_url, /\/commit\/[a-f0-9]{40}$/);
    assert.equal(new Date(item.detected_at).getTime(), Math.floor(now.getTime() / 1000) * 1000);
  }
}));

test('product baseline suppresses imported articles but preserves later edits, new pages and other products', () => fixture(({ repo, build, git, commit }) => {
  const linuxArticle = 'articles/azure-linux/azure-linux-overview.md';
  const imported = git('rev-parse', 'HEAD');
  const productBaselines = { 'articles/azure-linux/': imported };
  const initial = build({ productBaselines });
  assert.equal(initial.changes.some(item => item.product === 'Azure Linux'), false);
  assert.equal(initial.changes.length, 10);
  fs.appendFileSync(path.join(repo, linuxArticle), '\n## Package management\nUse DNF to update packages.\n');
  const newArticle = 'articles/azure-linux/new-security-guide.md';
  fs.writeFileSync(path.join(repo, newArticle), '# New security guide\n\nEnable security updates.\n');
  const statePath = path.join(repo, '.learn-mirror/state.json');
  const state = JSON.parse(fs.readFileSync(statePath, 'utf8'));
  state.pages['https://learn.microsoft.com/en-us/azure/azure-linux/new-security-guide'] = { path: newArticle };
  fs.writeFileSync(statePath, JSON.stringify(state));
  commit();
  const changed = build({ productBaselines });
  assert.equal(changed.changes.find(item => item.filename === linuxArticle).status, 'modified');
  assert.equal(changed.changes.find(item => item.filename === newArticle).status, 'added');
  assert.equal(changed.changes.filter(item => item.product !== 'Azure Linux').length, 10);
  assert.equal(build({ baseline: imported, productBaselines }).changes.length, 2);
  assert.throws(() => build({ productBaselines: { 'articles/unknown/': imported } }), /Unknown product baseline/);
}));

test('metadata-only/state changes do not emit articles; detection time follows content, not republish', () => fixture(({ repo, build, git, commit }) => {
  const head = git('rev-parse', 'HEAD');
  const file = path.join(repo, article);
  fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace('title:', 'updated_at: later\ntitle:'));
  const state = path.join(repo, '.learn-mirror/state.json');
  fs.writeFileSync(state, JSON.stringify(JSON.parse(fs.readFileSync(state, 'utf8')), null, 2));
  commit('Metadata only', new Date(now.getTime() + 1000));
  const changed = build();
  assert.equal(changed.changes.length, 11);
  assert.equal(changed.changes.find(item => item.filename === article).sha, head);
  const none = build({ baseline: head });
  assert.equal(none.changes.length, 0);
}));

test('Learn format migration is suppressed while later edits remain reportable', () => fixture(({ repo, build, git, commit }) => {
  const file = path.join(repo, article);
  const legacy = '---\noriginal_content_git_url: https://github.com/MicrosoftDocs/azure-aks-docs/blob/main/example.md\n---\n# Article\n\nOld format.\n';
  const current = '---\ncanonicalUrl: https://learn.microsoft.com/en-us/azure/aks/what-is-aks\nplatformId: abc\n---\n# Article\n\nReformatted content.\n';
  fs.writeFileSync(file, legacy);
  const baseline = commit('Legacy format');
  fs.writeFileSync(file, current);
  const migration = commit('Learn format migration');
  let result = build({ baseline });
  assert.equal(result.changes.some(item => item.filename === article), false);
  assert.ok(result.suppressed.some(item => item.filename === article && item.reason.includes('format migration')));

  fs.appendFileSync(file, '\nA later real change.\n');
  const edit = commit('Later content change');
  result = build({ baseline });
  const change = result.changes.find(item => item.filename === article);
  assert.ok(change);
  assert.equal(change.sha, edit);
  assert.match(change.patch, /\+A later real change\./);
  assert.doesNotMatch(change.patch, /Old format/);
  assert.equal(build({ baseline: migration }).changes.find(item => item.filename === article).sha, edit);
}));

test('pre-transition edits remain visible alongside later edits without including the reformat', () => fixture(({ repo, build, commit }) => {
  const file = path.join(repo, article);
  const legacy = '---\noriginal_content_git_url: https://github.com/example/repo/blob/main/a.md\n---\n# Article\n\nVersion 1.\n';
  const current = '---\ncanonicalUrl: https://learn.microsoft.com/en-us/azure/aks/what-is-aks\nplatformId: abc\n---\n# Article\n\nReformatted version 2.\n';
  fs.writeFileSync(file, legacy);
  const baseline = commit('Legacy baseline');
  fs.writeFileSync(file, legacy.replace('Version 1.', 'Version 2.'));
  const early = commit('Real edit before migration');
  fs.writeFileSync(file, current);
  commit('Format transition');
  let change = build({ baseline }).changes.find(item => item.filename === article);
  assert.ok(change);
  assert.equal(change.sha, early);
  assert.match(change.patch, /Before Learn format transition; current status unverified/);
  assert.match(change.patch, /-Version 1\.\n\+Version 2\./);
  assert.doesNotMatch(change.patch, /Reformatted version 2/);
  assert.equal(change.additions, 1);
  assert.equal(change.deletions, 1);

  fs.writeFileSync(file, current.replace('Reformatted version 2.', 'Reformatted version 3.'));
  const later = commit('Real edit after migration');
  change = build({ baseline }).changes.find(item => item.filename === article);
  assert.equal(change.sha, later);
  assert.match(change.patch, /Before Learn format transition/);
  assert.match(change.patch, /After Learn format transition/);
  assert.match(change.patch, /-Version 1\.\n\+Version 2\./);
  assert.match(change.patch, /-Reformatted version 2\.\n\+Reformatted version 3\./);
  assert.equal(change.additions, 2);
  assert.equal(change.deletions, 2);

  fs.writeFileSync(file, current);
  commit('Revert post-transition edit');
  change = build({ baseline }).changes.find(item => item.filename === article);
  assert.equal(change.sha, early);
  assert.doesNotMatch(change.patch, /After Learn format transition/);
  assert.equal(change.additions, 1);
  assert.equal(change.deletions, 1);
}));

test('missing legacy metadata alone does not classify an article as a Learn format migration', () => fixture(({ repo, build, commit }) => {
  const file = path.join(repo, article);
  fs.writeFileSync(file, '---\noriginal_content_git_url: https://github.com/example/repo/blob/main/a.md\n---\n# Article\nOld content.\n');
  const baseline = commit('Legacy format');
  fs.writeFileSync(file, '---\ntitle: Article\n---\n# Article\nChanged content.\n');
  commit('Metadata and content change');
  assert.ok(build({ baseline }).changes.some(item => item.filename === article));
}));

test('new articles emit once, net reverts disappear, deletions are held for review', () => fixture(({ repo, build, git, commit, baseline }) => {
  const newFile = 'articles/aks/new-security-guide.md';
  fs.writeFileSync(path.join(repo, newFile), '# New security guide\n\nRequire managed identity.\n');
  const statePath = path.join(repo, '.learn-mirror/state.json');
  const state = JSON.parse(fs.readFileSync(statePath, 'utf8'));
  state.pages['https://learn.microsoft.com/en-us/azure/aks/new-security-guide'] = { path: newFile };
  fs.writeFileSync(statePath, JSON.stringify(state));
  fs.writeFileSync(path.join(repo, article), git('show', `${baseline}:${article}`) + '\n');
  fs.rmSync(path.join(repo, 'articles/application-network/overview.md'));
  commit();
  const result = build();
  assert.equal(result.changes.find(item => item.filename === newFile).status, 'added');
  assert.equal(result.changes.some(item => item.filename === article), false);
  assert.equal(result.changes.some(item => item.product === 'Application Network'), false);
  assert.equal(result.suppressed.length, 1);
}));

test('content-preserving moves are not reported as newly published pages', () => fixture(({ repo, build, commit, git }) => {
  const baseline = git('rev-parse', 'HEAD');
  const replacement = 'articles/aks/renamed-guide.md';
  fs.renameSync(path.join(repo, article), path.join(repo, replacement));
  const statePath = path.join(repo, '.learn-mirror/state.json');
  const state = JSON.parse(fs.readFileSync(statePath, 'utf8'));
  state.pages['https://learn.microsoft.com/en-us/azure/aks/renamed-guide'] = { path: replacement };
  fs.writeFileSync(statePath, JSON.stringify(state));
  commit();
  const result = build({ baseline });
  assert.equal(result.changes.length, 0);
  assert.equal(result.suppressed.length, 2);
}));

test('changed redirect paths use the canonical Learn URL instead of being rejected', () => fixture(({ repo, build, commit }) => {
  const aliasFile = 'articles/aks/install-the-managed-kueue-extension-on-aks.md';
  fs.writeFileSync(path.join(repo, aliasFile), '# Managed Kueue extension\n\nUpdated alias content.\n');
  const statePath = path.join(repo, '.learn-mirror/state.json');
  const state = JSON.parse(fs.readFileSync(statePath, 'utf8'));
  state.pages['https://learn.microsoft.com/en-us/azure/aks/install-the-managed-kueue-extension-on-aks'] = {
    aliasOf: 'https://learn.microsoft.com/en-us/azure/aks/configure-queues-with-automatic-resource-flavors',
    sourcePath: aliasFile
  };
  state.pages['https://learn.microsoft.com/en-us/azure/aks/configure-queues-with-automatic-resource-flavors'] = {
    path: aliasFile,
    redirectedTo: 'https://learn.microsoft.com/en-us/azure/aks/install-the-managed-kueue-extension-on-aks',
    sourcePath: aliasFile
  };
  fs.writeFileSync(statePath, JSON.stringify(state));
  commit();

  const result = build();
  const change = result.changes.find(item => item.filename === aliasFile);
  assert.ok(change);
  assert.equal(change.canonical_url, 'https://learn.microsoft.com/en-us/azure/aks/install-the-managed-kueue-extension-on-aks');
}));

test('missing baseline, stale head, shallow history and missing canonical data fail explicitly', () => fixture(({ repo, build, commit }) => {
  assert.throws(() => build({ baseline: 'missing-baseline' }));
  assert.throws(() => build({ now: new Date(now.getTime() + 13 * 3600000) }), /stale/);
  const statePath = path.join(repo, '.learn-mirror/state.json');
  const state = JSON.parse(fs.readFileSync(statePath, 'utf8'));
  delete state.pages['https://learn.microsoft.com/en-us/azure/aks/what-is-aks'];
  fs.writeFileSync(statePath, JSON.stringify(state));
  commit();
  assert.throws(() => build(), /no canonical URL/);
  const shallow = path.join(repo, 'shallow-checkout');
  execFileSync('git', ['clone', '--depth=1', new URL(`file:///${repo.replace(/\\/g, '/').replace(/^\//, '')}`).href, shallow], { stdio: 'pipe' });
  assert.throws(() => buildChanges({ repo: shallow, baseline: 'HEAD', now }), /shallow/);
}));

test('UTC window includes a content edit exactly at midnight, excluding earlier edits', () => fixture(({ repo, build, git, baseline: originalBaseline }) => {
  const since = new Date(now);
  since.setUTCHours(0, 0, 0, 0);
  since.setUTCDate(since.getUTCDate() - 7);
  git('config', 'core.autocrlf', 'false');
  // Re-date the fixture history to exercise the actual seven-day boundary.
  const beforeTree = git('rev-parse', 'HEAD^{tree}');
  const baselineTree = git('rev-parse', `${originalBaseline}^{tree}`);
  const file = path.join(repo, article);
  fs.appendFileSync(file, '\n## Midnight boundary\n\nRequire a new configuration version.\n');
  git('add', '-A');
  const boundaryTree = git('write-tree');
  const old = new Date(since.getTime() - 3600000);
  const envCommit = (date, tree, parent) => execFileSync('git', ['-C', repo, 'commit-tree', tree,
    ...(parent ? ['-p', parent] : []), '-m', 'Window fixture'], {
    encoding: 'utf8', env: { ...process.env, GIT_AUTHOR_DATE: date.toISOString(), GIT_COMMITTER_DATE: date.toISOString() }
  }).trim();
  const baseline = envCommit(old, baselineTree);
  const before = envCommit(new Date(since.getTime() - 1000), beforeTree, baseline);
  const boundary = envCommit(since, boundaryTree, before);
  const recent = envCommit(now, boundaryTree, boundary);
  const result = build({ baseline, head: recent });
  assert.equal(result.base_revision, before);
  assert.equal(result.changes.length, 1);
  assert.equal(result.changes[0].filename, article);
  assert.equal(result.changes[0].sha, boundary);
  assert.equal(new Date(result.changes[0].detected_at).getTime(), since.getTime());
}));

test('renderer escapes content, rejects unsafe URLs, and uses detection dates and docs-only buttons', () => fixture(({ build }) => {
  const input = build({ demo: true });
  const data = {
    docs_source: 'snapshots', preview_only: true, input, ai_summary_count: 0,
    items: input.changes.map(item => ({ ...item, summary: '<script>attack()</script>', summary_method: 'Heuristic', category: 'Security' }))
  };
  for (const mode of ['tracker', 'digest']) {
    const html = render(data, mode);
    assert.equal((html.match(/<article /g) || []).length, 11);
    assert.ok(html.includes('SYNTHETIC TEST DATA'));
    assert.ok(html.includes('Detected:'));
    assert.ok(html.includes('View documentation'));
    assert.equal(html.includes('View change'), false);
    assert.equal(html.includes('View PR'), false);
    assert.equal(html.includes('<script>attack()'), false);
    assert.ok(html.includes('&lt;script&gt;attack()'));
    assert.equal(/@@[A-Z_]+@@/.test(html), false);
  }
  const comparison = compare(data, '<a href="https://learn.microsoft.com/azure/aks/what-is-aks">Live</a>');
  assert.equal(comparison.articles.filter(item => item.also_linked_in_current_production_html).length, 1);
  data.input.demo = false;
  for (const item of data.items) item.evidence_url = `https://github.com/PixelRobots/azure-aks-tracker/commit/${'a'.repeat(40)}`;
  assert.equal(render(data).includes('View change'), false);
  data.items[0].canonical_url = 'javascript:alert(1)';
  assert.throws(() => render(data), /Unsafe/);
}));

test('existing generator corrects removal-only summaries, including cached summaries', () => fixture(({ repo, build }) => {
  const input = path.join(repo, 'changes.json');
  const output = path.join(repo, 'output');
  const changes = build({ demo: true });
  const removal = changes.changes.find(item => item.filename === article);
  removal.additions = 0;
  removal.deletions = 1;
  removal.patch = "--- before.md\n+++ after.md\n@@ -1 +0,0 @@\n-- [Artifact Streaming](/en-us/azure/aks/artifact-streaming) isn't supported.\n";
  fs.writeFileSync(input, JSON.stringify(changes));
  const command = `$ErrorActionPreference='Stop'; & '${path.join(root, '.github/scripts/generate-aks-updates.ps1').replace(/'/g, "''")}' 1> '${path.join(repo, 'summaries.json').replace(/'/g, "''")}'`;
  const options = {
    encoding: 'utf8', timeout: 120000,
    env: {
      ...process.env, DOCS_SOURCE: 'snapshots', DOCS_PREVIEW_ONLY: 'true',
      SNAPSHOT_CHANGES_PATH: input, DOCS_PREVIEW_OUTPUT_DIR: output,
      GITHUB_TOKEN: 'fixture-not-used', OpenAIKey: '', AZURE_OPENAI_APIURI: '',
      DOCS_PREVIEW_REQUIRE_AI: 'false', CVE_ONLY: '', CVE_REFRESH_VHD: ''
    }
  };
  const result = spawnSync('pwsh', ['-NoProfile', '-Command', command], options);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const data = JSON.parse(fs.readFileSync(path.join(repo, 'summaries.json'), 'utf8').replace(/^\uFEFF/, ''));
  assert.equal(data.items.length, 11);
  assert.equal(data.ai_summary_count, 0);
  const expected = `The documentation removed this statement: "Artifact Streaming isn't supported." Removal alone does not establish current support or behavior.`;
  assert.equal(data.items.find(item => item.filename === article).summary, expected);
  assert.equal(new Set(data.items.map(item => item.product)).size, 11);
  assert.ok(fs.existsSync(path.join(output, 'docs-summary-cache.json')));
  assert.equal(data.preview_only, true);
  assert.ok(render(data).includes('11 updates'));
  assert.ok(render(data, 'digest').includes('11 updates'));
  assert.ok(render(data).includes('<option value="Azure Agent Grid">Azure Agent Grid</option>'));
  assert.ok(render(data).includes('<option value="AKS Automatic">AKS Automatic</option>'));
  assert.equal(result.stdout.includes('Processing AKS repository'), false);
  assert.equal(result.stdout.includes('Fetching AKS CVE'), false);

  const cachePath = path.join(output, 'docs-summary-cache.json');
  const cache = JSON.parse(fs.readFileSync(cachePath, 'utf8').replace(/^\uFEFF/, ''));
  cache.entries.find(entry => entry.file === article).summary = 'The documentation now states Artifact Streaming is not supported.';
  fs.writeFileSync(cachePath, JSON.stringify(cache));
  const cachedResult = spawnSync('pwsh', ['-NoProfile', '-Command', command], options);
  assert.equal(cachedResult.status, 0, cachedResult.stdout + cachedResult.stderr);
  const cached = JSON.parse(fs.readFileSync(path.join(repo, 'summaries.json'), 'utf8').replace(/^\uFEFF/, ''));
  assert.equal(cached.items.find(item => item.filename === article).summary, expected);
  assert.equal(JSON.parse(fs.readFileSync(cachePath, 'utf8').replace(/^\uFEFF/, '')).entries.find(entry => entry.file === article).summary, expected);
}));

test('snapshot removal summaries preserve direction and reject inconsistent counts', () => {
  const script = path.join(root, '.github/scripts/generate-aks-updates.ps1').replace(/'/g, "''");
  const result = spawnSync('pwsh', ['-NoProfile', '-Command', `
    $ErrorActionPreference='Stop'
    $ast=[System.Management.Automation.Language.Parser]::ParseFile('${script}',[ref]$null,[ref]$null)
    $ast.FindAll({param($node) $node -is [System.Management.Automation.Language.FunctionDefinitionAst] -and
      $node.Name -in @('Convert-MarkdownToPlain','Get-SnapshotRemovalSummary')},$true) |
      ForEach-Object { Invoke-Expression $_.Extent.Text }
    $item=[pscustomobject]@{ filename='test.md'; status='modified'; additions=0; deletions=1
      patch="--- before.md\`n+++ after.md\`n@@ -1 +0,0 @@\`n-- [Artifact Streaming](/url) isn't supported.\`n" }
    $single=Get-SnapshotRemovalSummary @($item)
    $item.deletions=2
    $failed=$false
    try { Get-SnapshotRemovalSummary @($item) } catch { $failed=$_.Exception.Message -match 'counts do not match' }
    $item.patch += "-Another removed line.\`n"
    $multiple=Get-SnapshotRemovalSummary @($item)
    $item.patch += "+An added line.\`n"
    $failedAdded=$false
    try { Get-SnapshotRemovalSummary @($item) } catch { $failedAdded=$_.Exception.Message -match 'counts do not match' }
    $item.additions=1
    $mixed=Get-SnapshotRemovalSummary @($item)
    @{single=$single;multiple=$multiple;mixed=$mixed;failed=$failed;failedAdded=$failedAdded} | ConvertTo-Json -Compress
  `], { encoding: 'utf8', timeout: 30000 });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const data = JSON.parse(result.stdout);
  assert.equal(data.single, `The documentation removed this statement: "Artifact Streaming isn't supported." Removal alone does not establish current support or behavior.`);
  assert.match(data.multiple, /^The documentation removed content\./);
  assert.equal(data.mixed, null);
  assert.equal(data.failed, true);
  assert.equal(data.failedAdded, true);
});

test('snapshot AI receives batched article identities and diffs directly and rejects invalid responses', () => fixture(({ repo, build }) => {
  const groups = build({ demo: true }).changes.map(item => ({
    file: item.filename, patch_sample: item.patch, subjects: [item.filename], statuses: [item.status]
  }));
  const input = path.join(repo, 'ai-input.json');
  fs.writeFileSync(input, JSON.stringify({ since: now.toISOString(), groups }));
  const script = path.join(root, '.github/scripts/generate-aks-updates.ps1').replace(/'/g, "''");
  const result = spawnSync('pwsh', ['-NoProfile', '-Command', `
    $ErrorActionPreference='Stop'
    $ast=[System.Management.Automation.Language.Parser]::ParseFile('${script}',[ref]$null,[ref]$null)
    $ast.FindAll({param($node) $node -is [System.Management.Automation.Language.FunctionDefinitionAst] -and
      $node.Name -in @('Remove-AIResponseArtifacts','Get-SnapshotSummariesViaOpenAIResponses','Get-PerFileSummariesViaOpenAIResponses')},$true) |
      ForEach-Object { Invoke-Expression $_.Extent.Text }
    $SnapshotMode=$true
    $PSAIReady=$true
    function Get-OAIProvider { 'OpenAI' }
    function Log {}
    function Invoke-OAIUploadFile { throw 'Snapshot input must not be uploaded for file search' }
    function Invoke-OpenAIResponsesText {
      param($Instructions,$InputText,$Model,$MaxOutputTokens,$Temperature,$VectorStoreId)
      if ($VectorStoreId) { throw 'Snapshot input must not use file search' }
      if ($Instructions -notmatch 'ALWAYS KEEP' -or $Instructions -notmatch 'PATCH DIRECTION IS CRITICAL' -or
          $Instructions -notmatch 'Lines beginning with' -or
          $Instructions -notmatch 'groups\\[\\]\\.file value EXACTLY') {
        throw 'Missing filtering or article identity instructions'
      }
      $batch=($InputText.Substring($InputText.IndexOf("\`n")+1) | ConvertFrom-Json).groups
      $script:calls.Add(@($batch))
      $items=@($batch | Where-Object { $_.file -ne $script:source.groups[-1].file } |
        ForEach-Object { @{file=$_.file;summary='Require managed identity for this procedure.';category='Security';score=0.9} })
      switch ($script:mode) {
        'empty' { return '[]' }
        'filename' { return '[{"file":"aks-doc-pr-groups-20261028191717.json","summary":"Wrong identity"}]' }
        'missing-file' { return '[{"summary":"Missing identity"}]' }
        'empty-summary' { return ConvertTo-Json -InputObject @(@{file=$batch[0].file;summary=' '}) -Compress }
        'duplicate' { return ConvertTo-Json -InputObject @($items[0],$items[0]) -Compress }
        'cross-batch' { return ConvertTo-Json -InputObject @(@{file=$script:source.groups[5].file;summary='Wrong batch'}) -Compress }
        'malformed' { return '[{"file":' }
        'object' { return '{"results":[]}' }
        'provider-error' { throw 'Provider unavailable' }
        'late-failure' { if ($script:calls.Count -gt 1) { throw 'Second batch failed' } }
      }
      return ConvertTo-Json -InputObject $items -Compress
    }
    $inputPath='${input.replace(/'/g, "''")}'
    $script:source=Get-Content -LiteralPath $inputPath -Raw | ConvertFrom-Json
    $results=@{}
    foreach ($script:mode in @('valid','empty','filename','missing-file','empty-summary','duplicate','cross-batch','malformed','object','provider-error','late-failure','large')) {
      $script:calls=[System.Collections.Generic.List[object]]::new()
      $script:SnapshotAiFiles=[System.Collections.Generic.HashSet[string]]::new([StringComparer]::Ordinal)
      if ($script:mode -eq 'large') {
        $script:source.groups[0].patch_sample='+' + ('x' * 35000)
        $script:source.groups[1].patch_sample='+' + ('y' * 35000)
        $script:source | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath $inputPath
      }
      try {
        $verdicts=Get-PerFileSummariesViaOpenAIResponses -JsonPath $inputPath
        $results[$script:mode]=@{
          kept=@($verdicts.ordered).Count; by_file=$verdicts.byFile.Count
          ai_count=$script:SnapshotAiFiles.Count; calls=@($script:calls.ToArray())
        }
      } catch {
        $results[$script:mode]=@{error=$_.Exception.Message;ai_count=$script:SnapshotAiFiles.Count}
      }
    }
    $results | ConvertTo-Json -Depth 12 -Compress
  `], { encoding: 'utf8', timeout: 30000 });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const data = JSON.parse(result.stdout);
  assert.equal(data.valid.kept, groups.length - 1);
  assert.equal(data.valid.by_file, groups.length - 1);
  assert.equal(data.valid.ai_count, groups.length - 1);
  assert.deepEqual(data.valid.calls.map(batch => batch.length), [5, 5]);
  assert.deepEqual(data.valid.calls.flat(), groups);
  assert.equal(data.empty.kept, 0);
  assert.equal(data.empty.ai_count, 0);
  assert.equal(data.empty.calls.length, 2);
  for (const mode of ['filename', 'missing-file', 'empty-summary', 'duplicate', 'cross-batch', 'malformed', 'object', 'provider-error', 'late-failure']) {
    assert.match(data[mode].error, /Snapshot enrichment failed:/, mode);
    assert.equal(data[mode].ai_count, 0, mode);
  }
  assert.match(data.filename.error, /unknown article or empty summary: aks-doc-pr-groups-20261028191717.json/);
  assert.match(data.duplicate.error, /duplicate article/);
  assert.deepEqual(data.large.calls.map(batch => batch.length), [1, 5, 4]);
  assert.equal(data.large.calls[0][0].patch_sample, `+${'x'.repeat(35000)}`);
  assert.equal(data.large.calls[1][0].patch_sample, `+${'y'.repeat(35000)}`);
  assert.equal(data.large.kept, groups.length - 1);
}));

test('production health requires a complete fresh pass and matches committed content', () => fixture(({ repo, build, commit }) => {
  assert.throws(() => build({ production: true }), /Command failed/);
  recordHealth(repo, { errors: 0, unreached: 2, now });
  commit('Incomplete collector heartbeat');
  assert.throws(() => build({ production: true }), /incomplete or failed/);
  const health = recordHealth(repo, { errors: 0, unreached: 0, now });
  assert.equal(health.article_count, 11);
  assert.equal(validateHealth(health, now).complete, true);
  commit('Complete collector heartbeat');
  const data = build({ production: true });
  assert.equal(data.production_ready, true);
  assert.equal(data.changes.length, 11);
  assert.throws(() => build({ production: true, now: new Date(now.getTime() + 13 * 3600000) }), /stale/);
  assert.throws(() => build({ production: true, demo: true }), /Synthetic/);
  assert.throws(() => recordHealth(repo, { errors: NaN, unreached: 0 }), /valid errors/);
  assert.throws(() => validateHealth({ ...health, products: ['AKS'] }, now), /incomplete or failed/);
  assert.throws(() => validateHealth({ ...health, products: health.products.filter(product => product !== 'AKS Automatic') }, now), /incomplete or failed/);
  assert.throws(() => validateHealth({ ...health, products: health.products.map(product => product === 'AKS Automatic' ? 'Unknown' : product) }, now), /incomplete or failed/);
}));

test('production publishes successful updates with disclosed bounded page failures', () => fixture(({ repo, build, commit }) => {
  const failed = { url: 'https://learn.microsoft.com/en-us/azure/aks/what-is-aks', error: 'HTTP 200 text/html' };
  const health = recordHealth(repo, {
    errors: 1, unreached: 0, now,
    collection: { attempted: 100, errors: 1, unreached: 0, failed_pages: [failed] }
  });
  commit('Degraded collector heartbeat');
  const data = build({ production: true });
  assert.equal(data.production_ready, true);
  assert.equal(data.collection_health.complete, false);
  assert.equal(data.collection_health.publishable, true);
  assert.deepEqual(data.collection_health.failed_pages, [failed]);
  assert.equal(data.changes.length, 11);
  assert.match(data.warnings.join('\n'), /1 Learn page.*failed/);
  fs.writeFileSync(path.join(repo, '.learn-mirror/health.json'), JSON.stringify({ ...health, attempted: 99 }));
  commit('Over-limit collector heartbeat');
  assert.throws(() => build({ production: true }), /incomplete or failed/);
}));

test('production change disclosure escapes Markdown, keeps the complete diff and avoids full-page diffs for new articles', () => {
  const script = path.join(root, '.github/scripts/generate-aks-updates.ps1').replace(/'/g, "''");
  const result = spawnSync('pwsh', ['-NoProfile', '-Command', `
    $ErrorActionPreference='Stop'
    $ast=[System.Management.Automation.Language.Parser]::ParseFile('${script}',[ref]$null,[ref]$null)
    $ast.FindAll({param($node) $node -is [System.Management.Automation.Language.FunctionDefinitionAst] -and $node.Name -in @('Escape-Html','Get-SnapshotChangesHtml','Get-WeeklyDigestChange','Get-GroupPatchSample')},$true) |
      ForEach-Object { Invoke-Expression $_.Extent.Text }
    $item=[pscustomobject]@{
      status='modified'; filename='test.md'; pr_title='Test "article" <script>'
      additions=1001; deletions=1
      patch="--- before.md\`n+++ after.md\`n@@ -1 +1 @@\`n-Old text\`n+<script>alert(1)</script>\`n" + ((1..1000 | ForEach-Object { "+line $_" }) -join "\`n")
    }
    $modified=Get-SnapshotChangesHtml $item
    $weeklyModified=Get-WeeklyDigestChange $item
    $item.patch="--- before.md\`n+++ after.md\`n@@ Before Learn format transition; current status unverified @@\`n@@ -1 +1 @@\`n-old\`n+new\`n@@ After Learn format transition @@\`n@@ -1 +1 @@\`n-then\`n+now"
    $SnapshotMode=$true
    $historical=Get-SnapshotChangesHtml $item
    $sample=Get-GroupPatchSample @($item)
    $item.status='added'
    $added=Get-SnapshotChangesHtml $item
    $weeklyAdded=Get-WeeklyDigestChange $item
    $item.status='modified'; $item.patch=''
    $failed=$false
    try { Get-SnapshotChangesHtml $item } catch { $failed=$_.Exception.Message.Contains('without a patch') }
    @{modified=$modified;historical=$historical;sample=$sample;added=$added;weeklyModified=$weeklyModified;weeklyAdded=$weeklyAdded;failed=$failed} | ConvertTo-Json -Depth 4 -Compress
  `], { encoding: 'utf8', timeout: 30000 });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const data = JSON.parse(result.stdout);
  assert.match(data.modified, /<details class="aks-doc-changes">/);
  assert.doesNotMatch(data.modified, /<details[^>]*\bopen\b/);
  assert.match(data.modified, /<span class="aks-diff-show">Show changes<\/span><span class="aks-diff-hide">Hide changes<\/span>/);
  assert.match(data.modified, /1001 added, 1 removed lines/);
  assert.match(data.modified, /class="aks-diff-expand" aria-label="Expand changes" title="Expand changes" data-article-title="Test &quot;article&quot; &lt;script&gt;" hidden/);
  assert.match(data.modified, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(data.modified, /aria-label="Article changes: Test &quot;article&quot; &lt;script&gt;"/);
  assert.match(data.modified, /class="aks-diff-added">\+line 1000<\/span>/);
  assert.match(data.modified, /class="aks-diff-removed">-Old text<\/span>/);
  assert.doesNotMatch(data.modified, /--- before\.md|\+\+\+ after\.md|<script>/);
  assert.match(data.historical, /historical and may not reflect the current article/);
  assert.match(data.sample, /@@ Before Learn format transition; current status unverified @@/);
  assert.match(data.sample, /@@ After Learn format transition @@/);
  assert.match(data.sample, /-old\n\+new/);
  assert.match(data.added, /New article: no earlier snapshot to compare/);
  assert.doesNotMatch(data.added, /<details|<pre|<script>/);
  assert.equal(data.failed, true);
  assert.match(data.weeklyModified.patch, /\+line 1000/);
  assert.equal(data.weeklyAdded.patch, '');
});

test('production generator preserves layout, releases and CVEs and removes PR buttons in both docs surfaces', () => fixture(({ repo, build, commit }) => {
  const input = path.join(repo, 'changes.json');
  const output = path.join(repo, 'output');
  fs.mkdirSync(output);
  fs.writeFileSync(input, JSON.stringify(build({ demo: true })));
  const command = `
    $ErrorActionPreference='Stop'
    function Invoke-RestMethod {
      param($Uri, $Headers, $Method, $TimeoutSec)
      if ($Uri -match 'api.github.com/repos/Azure/AKS/releases') {
        return @([pscustomobject]@{ id=123; name='AKS fixture release'; tag_name='test'; published_at='2026-01-01T00:00:00Z'; body='Fixture release notes'; html_url='https://github.com/Azure/AKS/releases/tag/test'; prerelease=$false })
      }
      if ($Uri -match 'cve-api.prod-aks.azure.com/api/v1/aks-releases/_index') { return [pscustomobject]@{ aks_release_versions=@('fixture-version') } }
      if ($Uri -match '/scan-reports$') { return [pscustomobject]@{ container_targets=@(); report_time='2026-01-01T00:00:00Z' } }
      throw "Unexpected network request: $Uri"
    }
    Set-Location -LiteralPath '${repo.replace(/'/g, "''")}'
    & '${path.join(root, '.github/scripts/generate-aks-updates.ps1').replace(/'/g, "''")}' 1> '${path.join(output, 'production.json').replace(/'/g, "''")}'
  `;
  const result = spawnSync('pwsh', ['-NoProfile', '-Command', command], {
    encoding: 'utf8', timeout: 120000,
    env: {
      ...process.env, DOCS_SOURCE: 'snapshots', DOCS_PREVIEW_ONLY: 'true', DOCS_PREVIEW_RENDER_PRODUCTION: 'true',
      SNAPSHOT_CHANGES_PATH: input, DOCS_PREVIEW_OUTPUT_DIR: output,
      GITHUB_TOKEN: 'fixture-not-used', OpenAIKey: '', AZURE_OPENAI_APIURI: '',
      DOCS_PREVIEW_REQUIRE_AI: 'false', CVE_ONLY: '', CVE_REFRESH_VHD: ''
    }
  });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const data = JSON.parse(fs.readFileSync(path.join(output, 'production.json'), 'utf8').replace(/^\uFEFF/, ''));
  assert.equal(data.digest_docs_count, 11);
  for (const name of ['html', 'digest_docs_html', 'digest_docs_title', 'cve_section_html', 'digest_releases_html', 'hash']) {
    assert.equal(typeof data[name], 'string', name);
    assert.ok(data[name].length > 0, name);
  }
  assert.equal((data.html.match(/class="aks-doc-update"/g) || []).length, 11);
  const titleLinks = [...data.html.matchAll(/<h2 class="aks-doc-title"[^>]*>\s*<img[^>]*>\s*(<a\b[^>]*>)/g)];
  assert.equal(titleLinks.length, 11);
  for (const [, link] of titleLinks) {
    assert.match(link, /target="_blank"/);
    assert.match(link, /rel="noopener"/);
  }
  assert.equal((data.html.match(/>View Documentation<\/a>/g) || []).length, 11);
  assert.equal((data.digest_docs_html.match(/View Documentation<\/a>/g) || []).length, 11);
  assert.match(data.html, /#aks-tab-docs \.aks-docs-list > div \.aks-doc-link\s*\{\s*flex:\s*0 1 auto;\s*align-self:\s*flex-start;/);
  assert.match(data.html, /\.aks-updates #aks-tab-docs\s*\{\s*padding-bottom:\s*16px;/);
  assert.equal(/View PR|View change|aks-doc-link-pr/.test(data.html + data.digest_docs_html), false);
  assert.equal((data.html.match(/Detected:/g) || []).length, 11);
  assert.equal((data.html.match(/class="aks-doc-header" style="flex-wrap:wrap;"/g) || []).length, 11);
  assert.equal((data.html.match(/<details class="aks-doc-changes">/g) || []).length, 11);
  assert.ok(data.html.includes('class="aks-diff-added"'));
  assert.ok(data.html.includes('class="aks-diff-removed"'));
  assert.ok(data.html.includes('.aks-updates .aks-doc-summary { overflow-wrap: anywhere; }'));
  assert.ok(data.html.includes('.aks-doc-changes, .aks-updates .aks-doc-new-notice {'));
  assert.ok(data.html.includes('.aks-doc-changes[open] > summary::before { transform: rotate(45deg); }'));
  assert.ok(data.html.includes('.aks-doc-changes[open] > summary .aks-diff-show { display: none; }'));
  assert.ok(data.html.includes('.aks-doc-changes[open] > summary .aks-diff-hide { display: inline; }'));
  assert.ok(data.html.includes('--cp-accent: #ffea00;'));
  assert.ok(data.html.includes('scrollbar-color: var(--cp-accent) var(--cp-diff-scroll-track);'));
  assert.ok(data.html.includes('.aks-diff-scroll::-webkit-scrollbar-thumb'));
  assert.equal((data.html.match(/class="aks-diff-expand"/g) || []).length, 11);
  assert.ok(data.html.includes("dialog.showModal()"));
  assert.ok(data.html.includes("active.placeholder.replaceWith(active.viewer)"));
  assert.ok(data.html.includes('dialog.aks-diff-dialog[open]'));
  assert.ok(data.html.includes('aria-label="Close changes"'));
  for (const script of data.html.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
    assert.doesNotThrow(() => new (require('node:vm').Script)(script[1]));
  }
  assert.equal(data.digest_docs_html.includes('aks-doc-changes'), false);
  assert.equal(data.digest_docs_html.includes('<details'), false);
  const digestChanges = JSON.parse(data.digest_docs_changes_json);
  assert.equal(digestChanges.version, 1);
  assert.equal(digestChanges.items.length, 11);
  for (const change of digestChanges.items) {
    assert.ok(change.url.startsWith('https://learn.microsoft.com/'));
    assert.equal(change.status, 'modified');
    assert.match(change.patch, /^--- /);
    assert.ok(change.additions + change.deletions > 0);
    assert.ok(data.digest_docs_html.includes(change.url));
    assert.ok(!data.digest_docs_html.includes(change.patch));
  }
  assert.equal((data.digest_docs_html.match(/Detected:/g) || []).length, 11);
  assert.ok(data.html.includes('class="aks-tracker-overview"'));
  assert.ok(data.html.includes('id="weekly-digest"'));
  assert.equal((data.html.match(/\[email-subscribers-form id="2"\]/g) || []).length, 1);
  assert.match(data.html, /<section class="aks-digest-signup"[\s\S]*?\[email-subscribers-form id="2"\][\s\S]*?class="aks-weekly-digest-link"[\s\S]*?<\/section>/);
  assert.equal((data.html.match(/class="aks-weekly-digest-link"/g) || []).length, 1);
  assert.match(data.html, /updated: \d{2}\/\d{2}\/\d{4}, \d{2}:\d{2}:\d{2} UTC/);
  assert.ok(data.html.includes('Always check the linked Microsoft sources'));
  assert.equal(data.digest_docs_html.includes('aks-tracker-overview'), false);
  const trackerLinks = [...data.html.matchAll(/<a class="aks-tab-link(?: active)?" href="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(trackerLinks, ['#aks-tab-docs', '#aks-tab-releases', '#aks-tab-retirements', '#aks-tab-cve']);
  const digestAnchorScript = [...data.html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
    .map(match => match[1]).find(script => script.includes('function restoreDigestTab()'));
  assert.ok(digestAnchorScript);
  // Simulate the existing WordPress hash handler hiding every panel on #weekly-digest.
  const elements = trackerLinks.map(href => ({ id: href.slice(1), href, active: false, style: { display: 'none' } }));
  const links = elements.map(element => ({ getAttribute: () => element.href,
    classList: { toggle: (_, active) => { element.linkActive = active; } } }));
  const panels = elements.map(element => ({ id: element.id, style: element.style,
    classList: { toggle: (_, active) => { element.active = active; } } }));
  const location = { hash: '#weekly-digest' };
  const listRow = {};
  const submitRow = {};
  const fields = {
    querySelector: () => ({ closest: () => submitRow }),
    insertBefore: (list, submit) => { assert.equal(list, listRow); assert.equal(submit, submitRow); moved = true; }
  };
  submitRow.parentElement = fields;
  const form = { querySelector: selector => selector === '.es-form-field-container'
    ? fields : { closest: () => listRow } };
  let moved = false;
  require('node:vm').runInNewContext(digestAnchorScript, {
    window: { location, addEventListener: () => {} },
    document: { readyState: 'complete', querySelector: selector => selector.startsWith('.aks-digest-signup') ? form : ({
      querySelectorAll: selector => selector.includes('link') ? links : panels
    }) }
  });
  assert.equal(moved, true);
  assert.equal(elements[0].style.display, 'block');
  assert.equal(elements[0].linkActive, true);
  assert.ok(elements.slice(1).every(element => element.style.display === 'none' && !element.active));
  assert.equal(location.hash, '#weekly-digest');
  assert.ok(data.html.includes('class="aks-tabs"'));
  assert.ok(data.html.includes('id="aks-tab-releases"'));
  assert.ok(data.html.includes('id="aks-tab-cve"'));
  assert.ok(data.html.includes('AKS fixture release'));
  assert.ok(data.cve_section_html.includes('fixture-version'));
  assert.ok(data.html.includes('https://learn.microsoft.com/en-us/azure/application-network/overview'));
  assert.ok(data.html.includes('https://az-icons.com/images/azure-linux/icon.svg'));
  for (const html of [data.html, data.digest_docs_html]) {
    assert.ok(html.includes('https://az-icons.com/images/azure-support-center-blue/icon.svg'));
    assert.ok(html.includes('https://az-icons.com/images/aks-automatic/icon.svg'));
    assert.ok(html.includes('alt="AKS Automatic"'));
    assert.ok(html.includes('alt="AKS Support Articles"'));
  }
  assert.ok(data.html.includes('https://raw.githubusercontent.com/PixelRobots/azure-aks-tracker/main/wordpress-plugin/aks-cve-tracker/assets/agent-grid.svg'));
  assert.ok(data.html.includes('alt="Azure Agent Grid"'));
  assert.match(data.html, /data-product="AKS Automatic"/);
  assert.equal(result.stdout.includes('Processing AKS repository'), false);

  const productionEnv = {
    ...process.env, DOCS_SOURCE: 'snapshots', DOCS_PREVIEW_ONLY: '',
    SNAPSHOT_CHANGES_PATH: input, DOCS_PREVIEW_OUTPUT_DIR: '',
    GITHUB_TOKEN: 'fixture-not-used', OpenAIKey: '', AZURE_OPENAI_APIURI: '',
    DOCS_PREVIEW_REQUIRE_AI: 'false', CVE_ONLY: '', CVE_REFRESH_VHD: ''
  };
  const rejected = spawnSync('pwsh', ['-NoProfile', '-Command', command], {
    encoding: 'utf8', timeout: 120000, env: productionEnv
  });
  assert.notEqual(rejected.status, 0);
  assert.ok((rejected.stdout + rejected.stderr).includes('non-synthetic'));

  recordHealth(repo, { errors: 0, unreached: 0, now });
  commit('Complete collection heartbeat');
  fs.writeFileSync(input, JSON.stringify(build({ production: true })));
  const actual = spawnSync('pwsh', ['-NoProfile', '-Command', command], {
    encoding: 'utf8', timeout: 120000, env: productionEnv
  });
  assert.equal(actual.status, 0, actual.stdout + actual.stderr);
  const production = JSON.parse(fs.readFileSync(path.join(output, 'production.json'), 'utf8').replace(/^\uFEFF/, ''));
  assert.equal(production.digest_docs_count, 11);
  assert.equal((production.html.match(/<details class="aks-doc-changes">/g) || []).length, 11);
  assert.equal(/View PR|View change/.test(production.html + production.digest_docs_html), false);
  assert.ok(fs.existsSync(path.join(repo, 'snapshot-docs-summary-cache.json')));

  const cveOnly = spawnSync('pwsh', ['-NoProfile', '-Command', command], {
    encoding: 'utf8', timeout: 120000, env: { ...productionEnv, CVE_ONLY: 'true', SNAPSHOT_CHANGES_PATH: '' }
  });
  assert.equal(cveOnly.status, 0, cveOnly.stdout + cveOnly.stderr);
  const cve = JSON.parse(fs.readFileSync(path.join(output, 'production.json'), 'utf8').replace(/^\uFEFF/, ''));
  assert.equal(cve.cve_only, true);
  assert.ok(cve.cve_section_html.includes('fixture-version'));
}));
