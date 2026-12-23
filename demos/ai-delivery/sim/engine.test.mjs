import { test } from 'node:test';
import assert from 'node:assert/strict';
import { simulate, simulateMany, createRng, percentile } from './engine.mjs';

test('same seed gives the same result; different seeds differ', () => {
  assert.deepEqual(simulate({ seed: 42 }), simulate({ seed: 42 }));
  assert.notDeepEqual(simulate({ seed: 42 }).featuresPerWeek, simulate({ seed: 43 }).featuresPerWeek);
});

test('random helpers behave', () => {
  const rng = createRng(7);
  const n = 20000;
  let sum = 0;
  for (let i = 0; i < n; i++) sum += rng.poisson(3);
  assert.ok(Math.abs(sum / n - 3) < 0.1, 'poisson mean');
  assert.equal(percentile([5, 1, 3], 50), 3);
  assert.equal(percentile([], 50), null);
});

test('engineer time adds up to 100%', () => {
  const r = simulate({ aiSpeedup: 4 });
  const total = Object.values(r.timeShare).reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(total - 1) < 1e-9);
});

test('with no defects there are no escapes and no incidents', () => {
  const r = simulate({ defectsPerKloc: 0, aiSpeedup: 3 });
  assert.equal(r.escapedPerFeature, 0);
  assert.equal(r.incidentsPerWeek, 0);
  assert.equal(r.caught.review, 0);
});

test('review time respects a fractional daily budget when review is saturated', () => {
  for (const share of [0.1, 0.15, 0.2]) {
    const r = simulateMany({ aiSpeedup: 6, reviewShare: share }, 5);
    assert.ok(Math.abs(r.timeShare.review - share) < 0.02, `share ${share} got ${r.timeShare.review}`);
  }
});

test('when review is saturated, more review budget means shorter waits', () => {
  const waits = [0.15, 0.2, 0.25].map((share) => simulateMany({ aiSpeedup: 4, reviewShare: share }, 10).reviewWaitHoursP50.mean);
  assert.ok(waits[0] > waits[1] && waits[1] > waits[2], waits.join(' > '));
});

test('a WIP cap bounds the number of open changes', () => {
  const r = simulateMany({ aiSpeedup: 6, wipCap: 8 }, 10);
  assert.ok(r.openChangesAtEnd.max <= 8 + 8, `max open ${r.openChangesAtEnd.max}`); // cap, plus one in-flight piece per engineer at most
  const uncapped = simulateMany({ aiSpeedup: 6 }, 10);
  assert.ok(uncapped.openChangesAtEnd.mean > 3 * r.openChangesAtEnd.mean);
});

test('below the crossover, speeding up writing raises throughput and lowers lead time', () => {
  const a = simulateMany({ aiSpeedup: 1 }, 10);
  const b = simulateMany({ aiSpeedup: 2 }, 10);
  assert.ok(b.featuresPerWeek.mean > a.featuresPerWeek.mean * 1.4);
  assert.ok(b.leadTimeDaysP50.mean < a.leadTimeDaysP50.mean);
});

test('past the crossover, speeding up writing makes lead time worse (the claim the article tests)', () => {
  const at2 = simulateMany({ aiSpeedup: 2 }, 10);
  const at5 = simulateMany({ aiSpeedup: 5 }, 10);
  assert.ok(at5.leadTimeDaysP50.mean > 2 * at2.leadTimeDaysP50.mean);
  assert.ok(at5.reviewWaitHoursP50.mean > 24);
});

test('AI pre-review lowers escaped defects', () => {
  const off = simulateMany({ aiSpeedup: 2 }, 10);
  const on = simulateMany({ aiSpeedup: 2, aiPreReview: true }, 10);
  assert.ok(on.escapedPerFeature.mean < off.escapedPerFeature.mean * 0.85);
});

test('splitting features into small changes lowers escaped defects but costs review time', () => {
  const big = simulateMany({ aiSpeedup: 2 }, 10);
  const small = simulateMany({ aiSpeedup: 2, maxChangeLines: 200 }, 10);
  assert.ok(small.escapedPerFeature.mean < big.escapedPerFeature.mean * 0.9);
  assert.ok(small.timeShare.review > big.timeShare.review);
});
