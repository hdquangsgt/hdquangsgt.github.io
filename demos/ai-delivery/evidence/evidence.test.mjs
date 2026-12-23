import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseTap, parseImports, parseExports, archViolations, parseNotes, isTestFile, buildRecord, renderRecord } from './evidence.mjs';
import { scan } from './rules.mjs';
import { buildFixture, FINDING, DEV_NOTES } from './fixture.mjs';

test('TAP parsing keeps test names and treats any failure as a failure', () => {
  const tap = ['TAP version 13', '# Subtest: a', 'ok 1 - a', 'not ok 2 - b', 'ok 3 - c # SKIP slow', 'ok 4 - tests/x.test.mjs', '  ok 1 - b'].join('\n');
  const r = parseTap(tap);
  assert.equal(r.get('a'), true);
  assert.equal(r.get('b'), false);
  assert.equal(r.get('c'), true);
  assert.equal(r.has('tests/x.test.mjs'), false);
});

test('imports, exports and test files', () => {
  assert.deepEqual(parseImports("import { a } from '../db/x.mjs';\nimport '../lib/y.mjs';\nconst z = 1;"), ['../db/x.mjs', '../lib/y.mjs']);
  assert.deepEqual([...parseExports('export function a() {}\nexport async function b() {}\nexport const c = 1;\nfunction d() {}')], ['a', 'b', 'c']);
  assert.ok(isTestFile('tests/a.mjs') && isTestFile('src/a.test.mjs') && !isTestFile('src/a.mjs'));
});

test('architecture rules: only allowed directions pass', () => {
  const arch = { layers: { api: 'src/api/', db: 'src/db/' }, allowed: { api: ['db'], db: [] } };
  const ok = archViolations({ 'src/api/a.mjs': "import { x } from '../db/b.mjs';" }, arch);
  const bad = archViolations({ 'src/db/b.mjs': "import { y } from '../api/a.mjs';" }, arch);
  assert.equal(ok.length, 0);
  assert.deepEqual(bad, [{ file: 'src/db/b.mjs', imports: 'src/api/a.mjs', from: 'db', to: 'api' }]);
});

test('notes need the three sections and a sign-off line', () => {
  assert.equal(parseNotes(DEV_NOTES).signedBy.startsWith('Developer A'), true);
  assert.equal(parseNotes('## Root cause\nx').signedBy, null);
});

test('rule scan finds interpolated SQL and not parameterised SQL', () => {
  assert.equal(scan("db.query(`SELECT * FROM t WHERE c = '${c}'`)", 'sql-string-concat').length, 1);
  assert.equal(scan("db.query('SELECT * FROM t WHERE c = ?', [c])", 'sql-string-concat').length, 0);
});

test('end to end: the AI fix is blocked, the developer fix is ready only once signed', () => {
  const { dir, cleanup } = buildFixture();
  try {
    const ai = buildRecord({ repo: dir, base: 'main', head: 'ai-fix', finding: FINDING, notes: DEV_NOTES });
    assert.equal(ai.verdict, 'BLOCKED');
    assert.equal(ai.resolved.ok, true, 'the finding itself is fixed');
    assert.deepEqual(ai.unaffected.submitted, { passing: 5, total: 5 }, "the AI's own tests all pass");
    assert.deepEqual(ai.unaffected.regressions, ['lists newest orders first'], 'the original test catches the regression');
    assert.deepEqual(ai.unaffected.editedTests, ['tests/orders.test.mjs']);
    assert.equal(ai.architecture.newViolations.length, 1);
    assert.ok(renderRecord(ai).includes('3 of 4 pass'));

    const draft = buildRecord({ repo: dir, base: 'main', head: 'dev-fix', finding: FINDING });
    assert.equal(draft.verdict, 'DRAFT: awaiting developer sign-off');

    const dev = buildRecord({ repo: dir, base: 'main', head: 'dev-fix', finding: FINDING, notes: DEV_NOTES });
    assert.equal(dev.verdict, 'READY FOR CLIENT REVIEW');
    assert.deepEqual(dev.resolved.repro.map((t) => [t.before, t.after]), [['fail', 'pass']]);
    assert.equal(dev.unaffected.regressions.length, 0);
    assert.equal(dev.architecture.ok, true);
  } finally {
    cleanup();
  }
});

test('a new test that already passes on the old code does not count as proof', () => {
  const { dir, cleanup } = buildFixture();
  try {
    // dev-fix compared with itself: no failing-first test exists, so the fix is not proven.
    const r = buildRecord({ repo: dir, base: 'dev-fix', head: 'dev-fix', finding: { ...FINDING }, notes: DEV_NOTES });
    assert.equal(r.resolved.ok, false);
    assert.equal(r.verdict, 'BLOCKED');
  } finally {
    cleanup();
  }
});
