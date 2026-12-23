#!/usr/bin/env node
// Builds an evidence record (証跡) for one fix: proof that a finding is resolved, proof that existing behavior
// is unchanged, an architecture check, and the developer's signed judgment. Machine checks gather the
// evidence; a developer must still sign off before the record says it is ready for the client.
//
// Four test runs, each in its own git worktree:
//   R0  old code + old tests   the baseline: what passed before
//   R1  old code + new tests   new tests must FAIL here, or they don't prove anything about the fix
//   R2  new code + new tests   everything must pass
//   R3  new code + old tests   every test that passed in R0 must still pass, even if the change edited it
//
// Usage: node evidence.mjs --repo DIR --base REF --head REF --finding finding.json [--notes notes.md]
//                          [--arch architecture.json] [--out record.md] [--json]
// Node 22+ and git; no dependencies.

import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RULES, scan } from './rules.mjs';

export const isTestFile = (p) => /(^|\/)tests?\/.+\.m?js$|\.test\.m?js$/.test(p);
const isSource = (p) => /\.m?[jt]sx?$/.test(p) && !isTestFile(p);

// ---------- parsing ----------

/** Parse TAP from `node --test --test-reporter=tap` into Map<test name, passed>. */
export function parseTap(text) {
  const results = new Map();
  for (const line of text.split('\n')) {
    const m = /^\s*(not ok|ok) \d+ - (.+?)(?:\s+#\s*(?:SKIP|TODO)\b.*)?$/.exec(line);
    if (!m) continue;
    const name = m[2].trim();
    if (/\.m?js$/.test(name)) continue; // a file-level wrapper, not a test
    const pass = m[1] === 'ok';
    results.set(name, results.has(name) ? results.get(name) && pass : pass);
  }
  return results;
}

export function parseImports(src) {
  const out = [];
  const re = /^\s*import\s+(?:[^'";]*?\s+from\s+)?['"]([^'"]+)['"]/gm;
  let m;
  while ((m = re.exec(src))) out.push(m[1]);
  return out;
}

export function parseExports(src) {
  const out = new Set();
  const re = /export\s+(?:async\s+)?(?:function\*?|const|let|var|class)\s+([A-Za-z_$][\w$]*)/g;
  let m;
  while ((m = re.exec(src ?? ''))) out.add(m[1]);
  return out;
}

export function layerOf(path, arch) {
  for (const [name, prefix] of Object.entries(arch.layers)) if (path.startsWith(prefix)) return name;
  return null;
}

/** Imports that cross layers in a direction architecture.json does not allow. `files` is { path: source }. */
export function archViolations(files, arch) {
  const out = [];
  for (const [path, src] of Object.entries(files)) {
    const from = layerOf(path, arch);
    if (!from || !isSource(path)) continue;
    for (const spec of parseImports(src)) {
      if (!spec.startsWith('.')) continue;
      const target = posix.normalize(posix.join(posix.dirname(path), spec));
      const to = layerOf(target, arch);
      if (to && to !== from && !(arch.allowed[from] ?? []).includes(to)) out.push({ file: path, imports: target, from, to });
    }
  }
  return out;
}

/** Split developer notes into { heading: text } and find the Signed-off-by line. */
export function parseNotes(md) {
  const sections = {};
  let current = null;
  for (const line of (md ?? '').split('\n')) {
    const h = /^#{2,3}\s+(.+?)\s*$/.exec(line);
    if (h) {
      current = h[1].toLowerCase();
      sections[current] = '';
    } else if (current) sections[current] += line + '\n';
  }
  for (const k of Object.keys(sections)) sections[k] = sections[k].trim();
  const signed = /^Signed-off-by:\s*(.+)$/m.exec(md ?? '');
  return { sections, signedBy: signed ? signed[1].trim() : null };
}

export const REQUIRED_NOTES = ['Root cause', 'Impact on existing users', 'Residual risk'];

// ---------- git ----------

const git = (repo, ...args) => execFileSync('git', args, { cwd: repo, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const show = (repo, ref, path) => {
  try {
    return git(repo, 'show', `${ref}:${path}`);
  } catch {
    return null;
  }
};
const lsTree = (repo, ref) => git(repo, 'ls-tree', '-r', '--name-only', ref).split('\n').filter(Boolean);

function withWorktree(repo, ref, overlay, fn) {
  const dir = mkdtempSync(join(tmpdir(), 'evidence-'));
  git(repo, 'worktree', 'add', '--quiet', '--detach', dir, ref);
  try {
    if (overlay && overlay.paths.length) git(dir, 'checkout', overlay.ref, '--', ...overlay.paths);
    return fn(dir);
  } finally {
    git(repo, 'worktree', 'remove', '--force', dir);
    rmSync(dir, { recursive: true, force: true });
  }
}

function runTests(dir) {
  const files = git(dir, 'ls-files').split('\n').filter(isTestFile);
  if (!files.length) return { results: new Map(), files };
  // A parent `node --test` sets NODE_TEST_CONTEXT, which makes a child runner report to it instead of printing TAP.
  const { NODE_TEST_CONTEXT, ...env } = process.env;
  const run = spawnSync(process.execPath, ['--test', '--test-reporter=tap', ...files], { cwd: dir, encoding: 'utf8', env });
  return { results: parseTap(run.stdout), files };
}

// ---------- the record ----------

export function buildRecord({ repo, base, head, finding, notes = null, archPath = 'architecture.json' }) {
  const short = (ref) => git(repo, 'rev-parse', '--short', ref).trim();
  const baseFiles = lsTree(repo, base);
  const headFiles = lsTree(repo, head);
  const baseTests = baseFiles.filter(isTestFile);
  const headTests = headFiles.filter(isTestFile);
  const changes = git(repo, 'diff', '--name-status', base, head)
    .split('\n')
    .filter(Boolean)
    .map((l) => {
      const [status, ...p] = l.split('\t');
      return { status: status[0], path: p[p.length - 1] };
    });

  // Four runs.
  const r0 = withWorktree(repo, base, null, runTests).results;
  const r1 = withWorktree(repo, base, { ref: head, paths: headTests }, runTests).results;
  const r2 = withWorktree(repo, head, null, runTests).results;
  const r3 = withWorktree(repo, head, { ref: base, paths: baseTests }, runTests).results;

  // 1. Resolved?
  const newTests = [...r2.keys()].filter((n) => !r0.has(n));
  const repro = newTests.map((name) => ({ name, before: r1.has(name) ? (r1.get(name) ? 'pass' : 'fail') : 'did not run', after: r2.get(name) ? 'pass' : 'fail' }));
  const reproProves = repro.filter((t) => t.before !== 'pass' && t.after === 'pass');
  const ruleBefore = scan(show(repo, base, finding.file), finding.rule);
  const ruleAfter = scan(show(repo, head, finding.file), finding.rule);
  const ruleElsewhere = changes
    .filter((c) => c.status !== 'D' && c.path !== finding.file && isSource(c.path))
    .flatMap((c) => scan(show(repo, head, c.path), finding.rule).map((m) => ({ file: c.path, ...m })));
  const resolved = ruleBefore.length > 0 && ruleAfter.length === 0 && ruleElsewhere.length === 0 && reproProves.length > 0;

  // 2. Existing users unaffected?
  const baselinePassing = [...r0.entries()].filter(([, p]) => p).map(([n]) => n);
  const regressions = baselinePassing.filter((n) => r3.get(n) !== true);
  const failingNow = [...r2.entries()].filter(([, p]) => !p).map(([n]) => n);
  const editedTests = changes.filter((c) => c.status === 'M' && isTestFile(c.path)).map((c) => c.path);
  const deletedTests = changes.filter((c) => c.status === 'D' && isTestFile(c.path)).map((c) => c.path);
  const arch = JSON.parse(show(repo, head, archPath) ?? show(repo, base, archPath) ?? '{"layers":{},"allowed":{},"surfaces":{}}');
  const surfaces = [...new Set(changes.filter((c) => isSource(c.path)).flatMap((c) => Object.entries(arch.surfaces ?? {}).filter(([p]) => c.path.startsWith(p)).map(([, d]) => d)))];
  const unaffected = regressions.length === 0 && failingNow.length === 0 && deletedTests.length === 0;

  // 3. Architecture intact?
  const read = (ref, files) => Object.fromEntries(files.filter(isSource).map((p) => [p, show(repo, ref, p)]));
  const key = (v) => `${v.file} -> ${v.imports}`;
  const baseViolations = new Set(archViolations(read(base, baseFiles), arch).map(key));
  const newViolations = archViolations(read(head, headFiles), arch).filter((v) => !baseViolations.has(key(v)));
  const apiChanges = changes
    .filter((c) => c.status === 'M' && isSource(c.path))
    .map((c) => {
      const before = parseExports(show(repo, base, c.path));
      const after = parseExports(show(repo, head, c.path));
      return { file: c.path, removed: [...before].filter((e) => !after.has(e)), added: [...after].filter((e) => !before.has(e)) };
    })
    .filter((a) => a.removed.length || a.added.length);
  const removedExports = apiChanges.flatMap((a) => a.removed.map((r) => `${a.file}: ${r}`));
  const archIntact = newViolations.length === 0 && removedExports.length === 0;

  // 4. Developer judgment
  const parsed = parseNotes(notes);
  const missingNotes = REQUIRED_NOTES.filter((s) => !parsed.sections[s.toLowerCase()]);
  const signed = Boolean(parsed.signedBy) && missingNotes.length === 0;

  const blockers = [];
  if (!resolved) blockers.push('The fix is not proven: the finding is still present, or no new test fails on the old code and passes on the new.');
  if (regressions.length) blockers.push(`${regressions.length} existing test(s), in their original form, fail against the new code.`);
  if (failingNow.length) blockers.push(`${failingNow.length} test(s) fail on the new code.`);
  if (deletedTests.length) blockers.push('Existing test files were deleted.');
  if (newViolations.length) blockers.push(`${newViolations.length} new architecture violation(s).`);
  if (removedExports.length) blockers.push(`Public functions removed or renamed: ${removedExports.join(', ')}.`);
  const verdict = blockers.length ? 'BLOCKED' : signed ? 'READY FOR CLIENT REVIEW' : 'DRAFT: awaiting developer sign-off';

  return {
    finding,
    base: { ref: base, commit: short(base) },
    head: { ref: head, commit: short(head) },
    verdict,
    blockers,
    resolved: { ok: resolved, ruleBefore, ruleAfter, ruleElsewhere, repro },
    unaffected: { ok: unaffected, baselinePassing: baselinePassing.length, regressions, failingNow, editedTests, deletedTests, surfaces, submitted: { passing: [...r2.values()].filter(Boolean).length, total: r2.size } },
    architecture: { ok: archIntact, newViolations, apiChanges },
    developer: { signedBy: parsed.signedBy, missing: missingNotes, sections: parsed.sections },
    changes,
  };
}

// ---------- rendering ----------

const tick = (ok) => (ok ? '✅' : '❌');

export function renderRecord(r) {
  const f = r.finding;
  const L = [];
  L.push(`# Evidence record 証跡: ${f.id}, ${f.title}`, '');
  L.push(`**Verdict 判定: ${r.verdict}**`, '');
  L.push(`| | |`, `| --- | --- |`);
  L.push(`| Finding 指摘 | ${f.id} (${f.source}, severity ${f.severity}): ${RULES[f.rule]?.title ?? f.rule} in \`${f.file}\` |`);
  L.push(`| Change 変更 | \`${r.base.ref}\` (${r.base.commit}) → \`${r.head.ref}\` (${r.head.commit}), ${r.changes.length} file(s) |`);
  L.push(`| Signed off by 確認者 | ${r.developer.signedBy ?? '(not signed)'} |`, '');
  if (r.blockers.length) {
    L.push('**Blockers 差し戻し理由**', '');
    for (const b of r.blockers) L.push(`- ${b}`);
    L.push('');
  }

  L.push(`## 1. The issue is resolved 問題の解消 ${tick(r.resolved.ok)}`, '');
  L.push(`- Re-scan with rule \`${f.rule}\`: ${r.resolved.ruleBefore.length} match(es) before${r.resolved.ruleBefore[0] ? ` (line ${r.resolved.ruleBefore[0].line}: \`${r.resolved.ruleBefore[0].text}\`)` : ''}, ${r.resolved.ruleAfter.length} after.`);
  if (r.resolved.ruleElsewhere.length) L.push(`- ❌ The same pattern appears in other changed files: ${r.resolved.ruleElsewhere.map((m) => `${m.file}:${m.line}`).join(', ')}.`);
  L.push('- New tests, run on the old code and then on the new code (a test only proves the fix if it fails first):', '');
  L.push('| Test | Old code | New code |', '| --- | --- | --- |');
  for (const t of r.resolved.repro) L.push(`| ${t.name} | ${t.before} | ${t.after} |`);
  if (!r.resolved.repro.length) L.push('| (no new tests) | | |');
  L.push('');

  L.push(`## 2. No impact on existing users 既存ユーザーへの影響なし ${tick(r.unaffected.ok)}`, '');
  L.push(`- Affected features 影響範囲: ${r.unaffected.surfaces.length ? r.unaffected.surfaces.join('; ') : 'none mapped'}.`);
  L.push(`- Tests as submitted with the change: ${r.unaffected.submitted.passing} of ${r.unaffected.submitted.total} pass.`);
  L.push(`- Existing tests, **in their original version**, run against the new code: ${r.unaffected.baselinePassing - r.unaffected.regressions.length} of ${r.unaffected.baselinePassing} pass.`);
  for (const n of r.unaffected.regressions) L.push(`  - ❌ ${n}`);
  if (r.unaffected.editedTests.length) L.push(`- ⚠️ This change edits existing tests: ${r.unaffected.editedTests.map((p) => `\`${p}\``).join(', ')}. The line above uses the original versions, so an edited expectation cannot hide a behavior change.`);
  if (r.unaffected.failingNow.length) L.push(`- ❌ Failing on the new code: ${r.unaffected.failingNow.join(', ')}.`);
  L.push('');

  L.push(`## 3. Architecture is intact アーキテクチャへの影響 ${tick(r.architecture.ok)}`, '');
  if (r.architecture.newViolations.length) {
    for (const v of r.architecture.newViolations) L.push(`- ❌ \`${v.file}\` (${v.from}) imports \`${v.imports}\` (${v.to}); ${v.from} may not depend on ${v.to}.`);
  } else L.push('- No new dependency between layers that architecture.json does not allow.');
  if (r.architecture.apiChanges.length) {
    for (const a of r.architecture.apiChanges) {
      if (a.removed.length) L.push(`- ❌ \`${a.file}\` no longer exports ${a.removed.map((x) => `\`${x}\``).join(', ')}; callers outside this change may break.`);
      if (a.added.length) L.push(`- New exports in \`${a.file}\`: ${a.added.map((x) => `\`${x}\``).join(', ')}.`);
    }
  } else L.push('- Public functions of changed modules: unchanged.');
  L.push('');

  L.push(`## 4. Developer judgment 開発者による確認 ${tick(Boolean(r.developer.signedBy) && !r.developer.missing.length)}`, '');
  if (r.developer.missing.length) L.push(`- Missing: ${r.developer.missing.join(', ')}. The record stays a draft until a developer writes these and signs.`, '');
  for (const s of REQUIRED_NOTES) {
    const text = r.developer.sections[s.toLowerCase()];
    if (text) L.push(`**${s}**`, '', text, '');
  }

  L.push('## How this was produced 証跡の作成方法', '');
  L.push('Four test runs in separate git worktrees: old code + old tests (baseline), old code + new tests (must fail),');
  L.push('new code + new tests (must pass), and new code + old tests (existing behavior). Rule re-scan with `rules.mjs`,');
  L.push('architecture check against `architecture.json`. Generated by `demos/ai-delivery/evidence/evidence.mjs`.', '');
  return L.join('\n');
}

// ---------- CLI ----------

function args(argv) {
  const a = {};
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith('--')) continue;
    const next = argv[i + 1];
    a[argv[i].slice(2)] = next === undefined || next.startsWith('--') ? true : argv[++i];
  }
  return a;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const a = args(process.argv.slice(2));
  if (!a.base || !a.head || !a.finding) {
    console.error('Usage: node evidence.mjs --repo DIR --base REF --head REF --finding finding.json [--notes notes.md] [--out record.md] [--json]');
    process.exit(2);
  }
  const record = buildRecord({
    repo: a.repo ?? process.cwd(),
    base: a.base,
    head: a.head,
    finding: JSON.parse(readFileSync(a.finding, 'utf8')),
    notes: a.notes ? readFileSync(a.notes, 'utf8') : null,
    archPath: a.arch ?? 'architecture.json',
  });
  const md = renderRecord(record);
  if (a.out) writeFileSync(a.out, md);
  console.log(a.json ? JSON.stringify(record, null, 2) : md);
  process.exit(record.verdict.startsWith('BLOCKED') ? 1 : 0);
}
