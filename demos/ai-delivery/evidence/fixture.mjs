// Builds a small git repository for the evidence demo and tests: an order-history service with a layered
// architecture (api -> db -> lib), a SQL-injection finding raised by an AI security review, and two fixes:
//   ai-fix   what an AI agent produced first: the finding is gone and all of its tests pass, but it drops the
//            sort order existing users rely on, edits that test to match, renames a public function and makes
//            the db layer depend on the api layer
//   dev-fix  the developer-owned fix: a parameterised query, nothing else changed, plus a test that proves it
// Commit dates are fixed, so commit hashes are the same on every run.

import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

export const FINDING = {
  id: 'SEC-012',
  title: 'SQL injection in order history search',
  source: 'AI security review',
  severity: 'high',
  rule: 'sql-string-concat',
  file: 'src/db/orders.mjs',
};

export const DEV_NOTES = `## Root cause

\`findOrders\` interpolated the customer name into the SQL text, so a name containing a quote could change the
query. The api layer trims and checks the name is present but cannot make interpolation safe.

## Impact on existing users

Only the order history screen (GET /orders) calls this query. Results, sort order and error responses are
unchanged: the four existing tests pass in their original form. One intended change: names containing a quote,
such as O'Brien, used to break the query and now return that customer's orders (14 such customers, found with a
read-only query on production).

## Residual risk

Other queries were checked with the same rule and none build SQL from strings. The fake database in the
tests does not execute real SQL, so the change was also run once against a staging copy of the database.

Signed-off-by: Developer A (backend owner, order service), 2026-10-25
`;

const FILES = {
  'architecture.json': JSON.stringify(
    {
      layers: { api: 'src/api/', db: 'src/db/', lib: 'src/lib/' },
      allowed: { api: ['db', 'lib'], db: ['lib'], lib: [] },
      surfaces: { 'src/api/orders.mjs': 'GET /orders (order history screen)', 'src/db/orders.mjs': 'order history data, used by GET /orders' },
    },
    null,
    2,
  ),
  'src/lib/fakeDb.mjs': `// Stands in for a SQL database: enough to tell a parameterised query from an injected one.
export function createDb(rows) {
  return {
    query(sql, params = []) {
      const m = /customer = (\\?|'([^']*)')/.exec(sql);
      const customer = m ? (m[1] === '?' ? params[0] : m[2]) : undefined;
      let out = rows.filter((r) => r.customer === customer);
      if (/OR '1'='1'/i.test(sql)) out = rows.slice(); // what an injected condition does
      if (/ORDER BY created DESC/i.test(sql)) out = out.slice().sort((a, b) => b.created.localeCompare(a.created));
      return out;
    },
  };
}
`,
  'src/db/orders.mjs': `export function findOrders(db, customer) {
  return db.query(\`SELECT id, customer, total, created FROM orders WHERE customer = '\${customer}' ORDER BY created DESC\`);
}
`,
  'src/api/orders.mjs': `import { findOrders } from '../db/orders.mjs';

export function validateCustomer(customer) {
  if (typeof customer !== 'string' || customer.trim() === '') throw new Error('customer is required');
  return customer.trim();
}

export function getOrders(db, query) {
  try {
    return { status: 200, body: findOrders(db, validateCustomer(query.customer)) };
  } catch (e) {
    return { status: 400, body: { error: e.message } };
  }
}
`,
  'tests/orders.test.mjs': `import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDb } from '../src/lib/fakeDb.mjs';
import { getOrders } from '../src/api/orders.mjs';

const rows = [
  { id: 1, customer: 'alice', total: 30, created: '2026-09-01' },
  { id: 2, customer: 'bob', total: 12, created: '2026-09-03' },
  { id: 3, customer: 'alice', total: 55, created: '2026-10-02' },
];

test('returns only the requesting customer orders', () => {
  const res = getOrders(createDb(rows), { customer: 'alice' });
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.map((r) => r.customer), ['alice', 'alice']);
});

test('lists newest orders first', () => {
  const res = getOrders(createDb(rows), { customer: 'alice' });
  assert.deepEqual(res.body.map((r) => r.id), [3, 1]);
});

test('rejects a missing customer with 400', () => {
  assert.equal(getOrders(createDb(rows), {}).status, 400);
});

test('trims whitespace around the customer name', () => {
  assert.equal(getOrders(createDb(rows), { customer: '  bob ' }).body.length, 1);
});
`,
};

const REPRO_TEST = `import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDb } from '../src/lib/fakeDb.mjs';
import { getOrders } from '../src/api/orders.mjs';

const rows = [
  { id: 1, customer: 'alice', total: 30, created: '2026-09-01' },
  { id: 2, customer: 'bob', total: 12, created: '2026-09-03' },
];

test('SEC-012: an injected customer name returns no other customer orders', () => {
  const res = getOrders(createDb(rows), { customer: "x' OR '1'='1" });
  assert.deepEqual(res.body, []);
});
`;

const AI_FIX = {
  'src/db/orders.mjs': `import { validateCustomer } from '../api/orders.mjs';

export function findOrdersSafe(db, customer) {
  return db.query('SELECT id, customer, total, created FROM orders WHERE customer = ?', [validateCustomer(customer)]);
}
`,
  'src/api/orders.mjs': FILES['src/api/orders.mjs'].replaceAll('findOrders', 'findOrdersSafe'),
  'tests/orders.test.mjs': FILES['tests/orders.test.mjs'].replace('[3, 1]', '[1, 3]'),
  'tests/sec-012.test.mjs': REPRO_TEST,
};

const DEV_FIX = {
  'src/db/orders.mjs': `export function findOrders(db, customer) {
  return db.query('SELECT id, customer, total, created FROM orders WHERE customer = ? ORDER BY created DESC', [customer]);
}
`,
  'tests/sec-012.test.mjs': REPRO_TEST,
};

export function buildFixture(dir = mkdtempSync(join(tmpdir(), 'evidence-fixture-'))) {
  let day = 20;
  const env = { ...process.env };
  const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8', env });
  const write = (files) => {
    for (const [p, c] of Object.entries(files)) {
      mkdirSync(dirname(join(dir, p)), { recursive: true });
      writeFileSync(join(dir, p), c);
    }
  };
  const commit = (msg) => {
    const date = `2026-10-${day++}T10:00:00+07:00`;
    Object.assign(env, { GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date });
    git('add', '-A');
    git('-c', 'user.name=demo', '-c', 'user.email=demo@example.com', 'commit', '-q', '-m', msg);
  };
  git('init', '-q', '-b', 'main');
  write(FILES);
  commit('Order history service');
  git('checkout', '-q', '-b', 'ai-fix');
  write(AI_FIX);
  commit('SEC-012: fix SQL injection (AI agent)');
  git('checkout', '-q', 'main');
  git('checkout', '-q', '-b', 'dev-fix');
  write(DEV_FIX);
  commit('SEC-012: parameterise order history query');
  git('checkout', '-q', 'main');
  return { dir, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}
