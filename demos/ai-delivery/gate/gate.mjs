#!/usr/bin/env node
// A change gate for AI-assisted pull requests. It reads a git diff and the pull-request description, then:
//   1. assigns a risk tier from the paths touched (the highest tier wins),
//   2. enforces a size limit per tier and flags changes that mix several concerns,
//   3. checks that an AI-assisted change carries its evidence pack,
// and prints a report, labels and the review rule that applies. It exits 1 when a rule fails.
//
// Usage: node gate.mjs --base origin/main [--head HEAD] [--body pr.md] [--policy policy.json] [--json] [--repo DIR]
// No dependencies: Node 22+ and git.

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const TIER_ORDER = ['low', 'medium', 'high'];

/** Convert a glob with `**`, `*` and `?` to a RegExp anchored to the whole path. */
export function globToRegExp(glob) {
  let re = '';
  for (let i = 0; i < glob.length; i++) {
    const ch = glob[i];
    if (ch === '*' && glob[i + 1] === '*') {
      const slash = glob[i + 2] === '/';
      re += slash ? '(?:.*/)?' : '.*';
      i += slash ? 2 : 1;
    } else if (ch === '*') re += '[^/]*';
    else if (ch === '?') re += '[^/]';
    else re += ch.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${re}$`);
}

const matches = (path, globs) => globs.some((g) => globToRegExp(g).test(path));

/** Parse `git diff --numstat` output into [{ path, lines }]. Binary files count as 0 lines. */
export function parseNumstat(text) {
  return text
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const [added, deleted, ...rest] = line.split('\t');
      const path = rest.join('\t');
      const n = (v) => (v === '-' ? 0 : Number(v));
      return { path, lines: n(added) + n(deleted) };
    });
}

export function tierOf(path, policy) {
  for (const tier of [...TIER_ORDER].reverse()) {
    if (matches(path, policy.tiers[tier].paths)) return tier;
  }
  return policy.defaultTier;
}

/** A "concern" is the first two path segments: src/auth, src/ui, docs, db/migrations... */
export const concernOf = (path) => path.split('/').slice(0, Math.min(2, path.split('/').length - 1)).join('/') || '.';

/** Split a Markdown body into { heading: content } for `##` and `###` headings. */
export function sections(body) {
  const out = {};
  let current = null;
  for (const line of body.split('\n')) {
    const m = /^#{2,3}\s+(.+?)\s*$/.exec(line);
    if (m) {
      current = m[1].trim().toLowerCase();
      out[current] = '';
    } else if (current) out[current] += line + '\n';
  }
  for (const k of Object.keys(out)) out[k] = out[k].replace(/<!--[\s\S]*?-->/g, '').trim();
  return out;
}

export function evaluate({ files, body = '', policy }) {
  const findings = [];
  const counted = files.filter((f) => !matches(f.path, policy.ignore ?? []));
  const lines = counted.reduce((s, f) => s + f.lines, 0);

  const byTier = {};
  for (const f of counted) (byTier[tierOf(f.path, policy)] ??= []).push(f);
  const tier = [...TIER_ORDER].reverse().find((t) => byTier[t]) ?? policy.defaultTier;
  const rule = policy.tiers[tier];

  const concerns = {};
  for (const f of counted) concerns[concernOf(f.path)] = (concerns[concernOf(f.path)] ?? 0) + f.lines;
  const concernList = Object.entries(concerns).sort((a, b) => b[1] - a[1]);

  if (lines > rule.maxLines) {
    findings.push({
      level: 'error',
      rule: 'size',
      message: `${lines} changed lines; the limit for a ${tier}-risk change is ${rule.maxLines}. Split it, for example by concern: ${concernList
        .map(([c, n]) => `${c} (${n})`)
        .join(', ')}.`,
    });
  }
  if (concernList.length > policy.maxConcerns) {
    findings.push({
      level: lines > rule.maxLines ? 'error' : 'warning',
      rule: 'concerns',
      message: `Touches ${concernList.length} areas (${concernList.map(([c]) => c).join(', ')}); a reviewable change usually has at most ${policy.maxConcerns}.`,
    });
  }
  if (tier === 'high' && byTier.high) {
    findings.push({
      level: 'info',
      rule: 'risk',
      message: `High risk because of: ${byTier.high.map((f) => f.path).join(', ')}.`,
    });
  }

  const ev = policy.evidence;
  const aiAssisted = body.toLowerCase().includes(ev.aiMarker.toLowerCase());
  if (aiAssisted) {
    const s = sections(body);
    for (const name of ev.sections) {
      const content = s[name.toLowerCase()];
      if (content === undefined) {
        findings.push({ level: 'error', rule: 'evidence', message: `Missing the "${name}" section.` });
      } else if (content === '' || ev.placeholders.includes(content.toLowerCase().replace(/[.\s]+$/, ''))) {
        findings.push({ level: 'error', rule: 'evidence', message: `The "${name}" section is empty or a placeholder.` });
      }
    }
    const intent = s.intent ?? '';
    if (intent && !intent.toLowerCase().includes(ev.intentMustReference)) {
      findings.push({ level: 'error', rule: 'evidence', message: 'Intent does not reference the acceptance criteria the change was checked against.' });
    }
    const scope = s.scope ?? '';
    const unlisted = counted.filter((f) => scope && !scope.includes(concernOf(f.path)) && !scope.includes(f.path)).map((f) => concernOf(f.path));
    if (scope && unlisted.length) {
      findings.push({ level: 'warning', rule: 'scope', message: `Scope does not mention: ${[...new Set(unlisted)].join(', ')}.` });
    }
  }

  const failed = findings.some((f) => f.level === 'error');
  const labels = [`risk:${tier}`];
  if (aiAssisted) labels.push('ai-assisted');
  if (findings.some((f) => f.rule === 'size' || f.rule === 'concerns')) labels.push('needs-split');
  if (findings.some((f) => f.rule === 'evidence')) labels.push('needs-evidence');

  return {
    decision: failed ? 'fail' : 'pass',
    tier,
    lines,
    files: counted.length,
    aiAssisted,
    reviewers: rule.reviewers,
    reviewDepth: rule.reviewDepth,
    labels,
    findings,
  };
}

export function report(r) {
  const icon = { error: '✗', warning: '!', info: '·' };
  const out = [
    `Change gate: ${r.decision.toUpperCase()}`,
    `  risk tier   ${r.tier} (${r.files} file${r.files === 1 ? '' : 's'}, ${r.lines} lines${r.aiAssisted ? ', AI-assisted' : ''})`,
    `  review      ${r.reviewers} reviewer${r.reviewers > 1 ? 's' : ''}: ${r.reviewDepth}`,
    `  labels      ${r.labels.join(', ')}`,
  ];
  for (const f of r.findings) out.push(`  ${icon[f.level]} [${f.rule}] ${f.message}`);
  return out.join('\n');
}

function args(argv) {
  const a = {};
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith('--')) continue;
    const key = argv[i].slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith('--')) a[key] = true;
    else a[key] = argv[++i];
  }
  return a;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const a = args(process.argv.slice(2));
  if (!a.base) {
    console.error('Usage: node gate.mjs --base <ref> [--head HEAD] [--body pr.md] [--policy policy.json] [--json] [--repo DIR]');
    process.exit(2);
  }
  const policyPath = a.policy ?? fileURLToPath(new URL('./policy.json', import.meta.url));
  const policy = JSON.parse(readFileSync(policyPath, 'utf8'));
  const diff = execFileSync('git', ['diff', '--numstat', `${a.base}...${a.head ?? 'HEAD'}`], { cwd: a.repo ?? process.cwd(), encoding: 'utf8' });
  const body = a.body ? readFileSync(a.body, 'utf8') : '';
  const result = evaluate({ files: parseNumstat(diff), body, policy });
  console.log(a.json ? JSON.stringify(result, null, 2) : report(result));
  process.exit(result.decision === 'fail' ? 1 : 0);
}
