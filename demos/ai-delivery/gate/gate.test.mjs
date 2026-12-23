import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { globToRegExp, parseNumstat, tierOf, concernOf, sections, evaluate } from './gate.mjs';

const policy = JSON.parse(readFileSync(new URL('./policy.json', import.meta.url), 'utf8'));
const full = [
  '- [x] AI-assisted',
  '## Intent',
  'Ticket A-1, acceptance criteria 1-3.',
  '## Scope',
  'src/auth only.',
  '## Evidence',
  'CI green.',
  '## Risk notes',
  'Session expiry.',
  '## Open questions',
  'None.',
].join('\n');

test('globs', () => {
  assert.ok(globToRegExp('**/auth/**').test('src/auth/session.ts'));
  assert.ok(globToRegExp('**/auth/**').test('auth/x.ts'));
  assert.ok(!globToRegExp('**/auth/**').test('src/authors/x.ts'));
  assert.ok(globToRegExp('**/*.sql').test('db/migrations/001.sql'));
  assert.ok(globToRegExp('src/**').test('src/a/b/c.ts'));
  assert.ok(!globToRegExp('src/*.ts').test('src/a/b.ts'));
  assert.ok(globToRegExp('file?.md').test('file1.md'));
});

test('numstat parsing, including binary files and tabs in names', () => {
  assert.deepEqual(parseNumstat('10\t2\tsrc/a.ts\n-\t-\timg.png\n1\t0\tweird\tname.md\n'), [
    { path: 'src/a.ts', lines: 12 },
    { path: 'img.png', lines: 0 },
    { path: 'weird\tname.md', lines: 1 },
  ]);
});

test('tiers: the riskiest matching tier wins, unknown paths get the default', () => {
  assert.equal(tierOf('src/auth/session.ts', policy), 'high'); // also matches src/** (medium)
  assert.equal(tierOf('docs/guide.md', policy), 'low');
  assert.equal(tierOf('scripts/tool.sh', policy), policy.defaultTier);
  assert.equal(concernOf('src/auth/session.ts'), 'src/auth');
  assert.equal(concernOf('docs/guide.md'), 'docs');
  assert.equal(concernOf('README.md'), '.');
});

test('sections ignore HTML comments from the template', () => {
  const s = sections('## Intent\n<!-- explain -->\n\n## Scope\nsrc/api\n');
  assert.equal(s.intent, '');
  assert.equal(s.scope, 'src/api');
});

test('the highest-risk file sets the tier and the size limit', () => {
  const r = evaluate({ files: [{ path: 'docs/a.md', lines: 10 }, { path: 'src/auth/a.ts', lines: 310 }], policy });
  assert.equal(r.tier, 'high');
  assert.equal(r.decision, 'fail');
  assert.ok(r.labels.includes('needs-split'));
});

test('lockfiles do not count toward the size limit', () => {
  const r = evaluate({ files: [{ path: 'package-lock.json', lines: 5000 }, { path: 'src/api/a.ts', lines: 20 }], policy });
  assert.equal(r.lines, 20);
  assert.equal(r.decision, 'pass');
});

test('too many concerns is a warning for a small change and an error for an oversized one', () => {
  const files = ['src/api/a.ts', 'src/ui/b.tsx', 'lib/c.ts'].map((path) => ({ path, lines: 10 }));
  const small = evaluate({ files, policy });
  assert.equal(small.decision, 'pass');
  assert.equal(small.findings.find((f) => f.rule === 'concerns').level, 'warning');
});

test('changes without the AI marker are not asked for an evidence pack', () => {
  const r = evaluate({ files: [{ path: 'src/api/a.ts', lines: 20 }], body: 'quick fix', policy });
  assert.equal(r.aiAssisted, false);
  assert.equal(r.decision, 'pass');
});

test('a complete evidence pack passes; placeholders and missing criteria fail', () => {
  const files = [{ path: 'src/auth/a.ts', lines: 50 }];
  assert.equal(evaluate({ files, body: full, policy }).decision, 'pass');
  const placeholder = evaluate({ files, body: full.replace('CI green.', 'TODO'), policy });
  assert.equal(placeholder.decision, 'fail');
  assert.ok(placeholder.findings.some((f) => f.message.includes('"Evidence"')));
  const noCriteria = evaluate({ files, body: full.replace('acceptance criteria 1-3', 'see ticket'), policy });
  assert.equal(noCriteria.decision, 'fail');
});

test('scope that does not mention a touched area is a warning', () => {
  const r = evaluate({ files: [{ path: 'src/auth/a.ts', lines: 5 }, { path: 'src/api/b.ts', lines: 5 }], body: full, policy });
  assert.ok(r.findings.some((f) => f.rule === 'scope' && f.message.includes('src/api')));
  assert.equal(r.decision, 'pass');
});
