#!/usr/bin/env node
// Runs every scenario from scenarios.mjs, prints Markdown tables and writes results.json next to this file.
// Usage: node demos/ai-delivery/sim/run.mjs
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { simulateMany, DEFAULTS } from './engine.mjs';
import {
  SEEDS,
  MITIGATIONS,
  SPEEDUPS,
  HEADLINE_SPEEDUP,
  SENSITIVITY,
  CROSSOVER_WAIT_HOURS,
  CROSSOVER_GRID,
} from './scenarios.mjs';

const fmt = (x, d = 1) => (x === null || Number.isNaN(x) ? '–' : x.toFixed(d));

function crossover(overrides) {
  for (const s of CROSSOVER_GRID) {
    const r = simulateMany({ ...overrides, aiSpeedup: s }, SEEDS);
    if (r.reviewWaitHoursP50.mean > CROSSOVER_WAIT_HOURS) return s;
  }
  return null; // review never became the constraint on this grid
}

const started = Date.now();
const results = { generatedAt: new Date().toISOString(), seeds: SEEDS, defaults: DEFAULTS, sweep: {}, headline: {}, sensitivity: {} };

// 1. Sweep: each mitigation across AI speedups.
for (const [key, m] of Object.entries(MITIGATIONS)) {
  results.sweep[key] = SPEEDUPS.map((s) => ({ speedup: s, ...simulateMany({ ...m.overrides, aiSpeedup: s }, SEEDS) }));
}

// 2. Headline: the pre-AI team, then every mitigation at the headline speedup.
results.headline.preAi = simulateMany({ aiSpeedup: 1 }, SEEDS);
for (const [key, m] of Object.entries(MITIGATIONS)) {
  results.headline[key] = simulateMany({ ...m.overrides, aiSpeedup: HEADLINE_SPEEDUP }, SEEDS);
}

// 3. Sensitivity: where does review become the constraint under each assumption?
for (const [key, v] of Object.entries(SENSITIVITY)) {
  results.sensitivity[key] = { label: v.label, crossover: crossover(v.overrides) };
}

const out = fileURLToPath(new URL('./results.json', import.meta.url));
writeFileSync(out, JSON.stringify(results, null, 2) + '\n');

console.log(`## Headline: AI writes features ${HEADLINE_SPEEDUP}x faster (${SEEDS} seeds, mean [min–max])\n`);
console.log('| Scenario | Features/week | Lead time p50 (days) | Lead time p90 | Review wait p50 (h) | Open changes at end | Escaped defects/feature | Incidents/week |');
console.log('| --- | --- | --- | --- | --- | --- | --- | --- |');
const row = (label, r) =>
  console.log(
    `| ${label} | ${fmt(r.featuresPerWeek.mean)} | ${fmt(r.leadTimeDaysP50.mean)} [${fmt(r.leadTimeDaysP50.min)}–${fmt(r.leadTimeDaysP50.max)}] | ${fmt(r.leadTimeDaysP90.mean)} | ${fmt(r.reviewWaitHoursP50.mean)} | ${fmt(r.openChangesAtEnd.mean, 0)} | ${fmt(r.escapedPerFeature.mean, 2)} | ${fmt(r.incidentsPerWeek.mean)} |`,
  );
row('Pre-AI team (1x)', results.headline.preAi);
for (const [key, m] of Object.entries(MITIGATIONS)) row(m.label, results.headline[key]);

console.log('\n## Sweep: median lead time (days) by AI speedup\n');
console.log(`| Scenario | ${SPEEDUPS.map((s) => `${s}x`).join(' | ')} |`);
console.log(`| --- | ${SPEEDUPS.map(() => '---').join(' | ')} |`);
for (const [key, m] of Object.entries(MITIGATIONS)) {
  console.log(`| ${m.label} | ${results.sweep[key].map((r) => fmt(r.leadTimeDaysP50.mean)).join(' | ')} |`);
}

console.log(`\n## Sensitivity: AI speedup at which the median review wait first exceeds ${CROSSOVER_WAIT_HOURS} h (no mitigations)\n`);
console.log('| Assumption | Crossover |');
console.log('| --- | --- |');
for (const v of Object.values(results.sensitivity)) console.log(`| ${v.label} | ${v.crossover === null ? 'not reached by 8x' : `${v.crossover}x`} |`);

console.log(`\nWrote ${out} in ${((Date.now() - started) / 1000).toFixed(1)} s.`);
