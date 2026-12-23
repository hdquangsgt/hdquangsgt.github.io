// A small, deterministic simulation of a software team that writes and reviews its own changes.
// It exists to test one idea from the article: when AI speeds up writing code, the constraint moves to
// verification, and verification-side practices relieve it. Every number in DEFAULTS is an assumption;
// see ../README.md for where each one comes from and how sensitive the results are to it.
//
// Pure ES module with no dependencies, so the same code runs in Node (tests, CLI) and in the browser.

export const DEFAULTS = Object.freeze({
  seed: 1,
  days: 120, // simulated working days
  warmupDays: 20, // excluded from metrics so the pipeline starts from a realistic state
  hoursPerDay: 8,
  engineers: 8, // everyone writes code and reviews code

  // Writing
  aiSpeedup: 1, // divides the hours needed to write a feature
  authorHoursMedian: 24, // hours to write one feature without AI
  authorHoursSigma: 0.6, // log-normal spread
  linesMedian: 250, // lines changed per feature without AI
  linesFactor: 1, // multiplies lines per feature; 1 means AI writes no more code than a person (conservative)
  linesSigma: 0.7,
  tierMix: [0.5, 0.35, 0.15], // share of features that are low, medium and high risk

  // Defects and checks
  defectsPerKloc: 8, // defects introduced before any check, per 1,000 changed lines
  gateCatch: 0.45, // share of defects caught by automated tests and static analysis
  reworkHoursPerDefect: 1,

  // Human review
  reviewShare: 0.2, // share of each day an engineer normally spends on review
  reviewContextHours: 1, // fixed cost to understand what a change is for
  reviewLinesPerHour: 200,
  reviewCatch: 0.6, // share of remaining defects a reviewer catches on a small change
  sizeThreshold: 200, // above this many lines, catch rate falls as (threshold / lines) ^ 0.5
  rereviewFactor: 0.3, // a re-review after rework takes this share of the first review
  pressure: { waitHours: 16, catchFactor: 0.8, timeFactor: 0.7 }, // rushed review after a long wait; null disables

  // Production
  incidentProb: 0.3, // chance an escaped defect causes an incident
  incidentHours: [4, 8, 24], // engineer hours per incident, by risk tier
  incidentDelayHours: [8, 80], // incidents surface between these many hours after merge

  // Mitigations (all off by default)
  maxChangeLines: null, // split each feature into changes of at most this many lines
  splitOverheadHours: 0.5, // extra writing time per additional change
  wipCap: null, // max changes waiting for or in review/rework; blocked engineers review instead
  riskRouting: false, // light review for low risk, deep review for high risk
  evidencePack: false, // intent, scope and checks written up with the change
  aiPreReview: false, // an AI reviewer flags defects before a human looks
  aiPreCatch: 0.3,
  aiFalsePositives: 0.5, // mean false findings per change
  falsePositiveHours: 0.25,
});

// Review multipliers when risk routing is on, by tier: [time, catch rate].
const ROUTING = [
  [0.4, 0.7],
  [1, 1],
  [1.6, 1.3],
];

export function createRng(seed) {
  // mulberry32: tiny, fast and good enough for a simulation that must be reproducible.
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const normal = () => {
    const u = Math.max(next(), 1e-12);
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * next());
  };
  return {
    next,
    logNormal: (median, sigma) => median * Math.exp(sigma * normal()),
    poisson: (mean) => {
      const limit = Math.exp(-mean);
      let k = 0;
      let p = next();
      while (p > limit) {
        k++;
        p *= next();
      }
      return k;
    },
    binomial: (n, p) => {
      let k = 0;
      for (let i = 0; i < n; i++) if (next() < p) k++;
      return k;
    },
    pick: (weights) => {
      let r = next();
      for (let i = 0; i < weights.length; i++) {
        r -= weights[i];
        if (r < 0) return i;
      }
      return weights.length - 1;
    },
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
  };
}

export function percentile(values, p) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((x, y) => x - y);
  const i = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[i];
}

export function simulate(overrides = {}) {
  const c = { ...DEFAULTS, ...overrides };
  const rng = createRng(c.seed);
  const H = c.hoursPerDay;
  const totalHours = c.days * H;
  const warmup = c.warmupDays * H;

  const features = [];
  const queue = []; // changes waiting for a reviewer, oldest first
  const reworkPool = []; // changes waiting for someone to fix findings
  const incidents = []; // { at, hours }
  let open = 0; // changes submitted and not yet merged
  let changeSeq = 0;

  const time = { author: 0, review: 0, rework: 0, incident: 0, idle: 0 };
  const stats = { escaped: 0, caughtByGate: 0, caughtByAi: 0, caughtByReview: 0, incidentCount: 0, waits: [] };
  const window = { escaped: 0, incidents: 0, incidentHours: 0 };

  const engineers = Array.from({ length: c.engineers }, () => ({ task: null, paused: null, feature: null, reviewCredit: 0 }));

  function newFeature(now) {
    const tier = rng.pick(c.tierMix);
    const lines = Math.max(10, Math.round(rng.logNormal(c.linesMedian * c.linesFactor, c.linesSigma)));
    const pieces = c.maxChangeLines ? Math.max(1, Math.ceil(lines / c.maxChangeLines)) : 1;
    const hours =
      rng.logNormal(c.authorHoursMedian, c.authorHoursSigma) / c.aiSpeedup + (pieces - 1) * c.splitOverheadHours;
    const f = { start: now, end: null, tier, lines, pieces, hours, worked: 0, submitted: 0, merged: 0 };
    features.push(f);
    return f;
  }

  function submit(f, now) {
    const lines = Math.round(f.lines / f.pieces);
    let defects = rng.poisson((lines / 1000) * c.defectsPerKloc);
    const gate = rng.binomial(defects, c.gateCatch);
    defects -= gate;
    stats.caughtByGate += gate;
    let fix = gate * c.reworkHoursPerDefect;
    if (c.aiPreReview) {
      const ai = rng.binomial(defects, c.aiPreCatch);
      defects -= ai;
      stats.caughtByAi += ai;
      fix += ai * c.reworkHoursPerDefect + rng.poisson(c.aiFalsePositives) * c.falsePositiveHours;
    }
    const ch = { id: changeSeq++, feature: f, tier: f.tier, lines, defects, reviewed: false, left: fix, enqueued: now };
    f.submitted++;
    open++;
    if (fix > 0) reworkPool.push(ch);
    else queue.push(ch);
  }

  function reviewPlan(ch) {
    let hours = (c.evidencePack ? c.reviewContextHours * 0.5 : c.reviewContextHours) + ch.lines / c.reviewLinesPerHour;
    let catchRate = c.reviewCatch * Math.min(1, Math.sqrt(c.sizeThreshold / ch.lines));
    if (c.evidencePack) catchRate *= 1.1;
    if (c.riskRouting) {
      hours *= ROUTING[ch.tier][0];
      catchRate *= ROUTING[ch.tier][1];
    }
    return { hours, catchRate };
  }

  function startReview(e, now) {
    const ch = queue.shift();
    if (ch.reviewed) {
      ch.left = Math.max(0.25, reviewPlan(ch).hours * c.rereviewFactor);
      ch.catchRate = 0;
    } else {
      const plan = reviewPlan(ch);
      const waited = now - ch.enqueued;
      if (now >= warmup) stats.waits.push(waited);
      if (c.pressure && waited > c.pressure.waitHours) {
        plan.hours *= c.pressure.timeFactor;
        plan.catchRate *= c.pressure.catchFactor;
      }
      ch.left = plan.hours;
      ch.catchRate = Math.min(0.95, plan.catchRate);
    }
    e.task = { kind: 'review', change: ch };
  }

  function finishReview(ch, now) {
    if (!ch.reviewed) {
      ch.reviewed = true;
      const caught = rng.binomial(ch.defects, ch.catchRate);
      if (caught > 0) {
        ch.defects -= caught;
        stats.caughtByReview += caught;
        ch.left = caught * c.reworkHoursPerDefect;
        reworkPool.push(ch);
        return;
      }
    }
    merge(ch, now);
  }

  function merge(ch, now) {
    open--;
    const f = ch.feature;
    f.merged++;
    if (f.merged === f.pieces) f.end = now;
    stats.escaped += ch.defects;
    if (now >= warmup) window.escaped += ch.defects;
    for (let i = 0; i < ch.defects; i++) {
      if (rng.next() < c.incidentProb) {
        incidents.push({ at: now + rng.int(c.incidentDelayHours[0], c.incidentDelayHours[1]), hours: c.incidentHours[ch.tier] });
      }
    }
  }

  for (let now = 0; now < totalHours; now++) {
    const measuring = now >= warmup;
    // Review time is a budget credited each morning. Unused credit carries over for one day, so a budget of
    // 1.2 hours a day really averages 1.2 hours even though the simulation moves in whole hours.
    if (now % H === 0) {
      const daily = c.reviewShare * H;
      for (const e of engineers) e.reviewCredit = Math.min(e.reviewCredit + daily, 2 * daily);
    }
    const offset = now % engineers.length; // rotate who picks first, so no engineer is always favoured

    for (let k = 0; k < engineers.length; k++) {
      const e = engineers[(k + offset) % engineers.length];
      const blocked = c.wipCap !== null && open >= c.wipCap;
      const canReview = e.reviewCredit >= 1 || blocked;

      // Review time is a daily budget: an unfinished review waits for tomorrow's budget.
      if (e.task && e.task.kind === 'review' && !canReview) {
        e.paused = e.task;
        e.task = null;
      }

      if (!e.task) {
        const due = incidents.findIndex((i) => i.at <= now);
        if (due >= 0) {
          const inc = incidents.splice(due, 1)[0];
          stats.incidentCount++;
          if (measuring) window.incidents++;
          e.task = { kind: 'incident', left: inc.hours };
        } else if (reworkPool.length > 0) {
          e.task = { kind: 'rework', change: reworkPool.shift() };
        } else if (e.paused && canReview) {
          e.task = e.paused;
          e.paused = null;
        } else if (!e.paused && queue.length > 0 && queue[0].enqueued <= now && canReview) {
          startReview(e, now);
        } else if (!blocked || (e.feature && e.feature.worked < e.feature.hours && !pieceDue(e.feature))) {
          if (!e.feature) e.feature = newFeature(now);
          e.task = { kind: 'author' };
        }
      }

      const t = e.task;
      if (!t) {
        if (measuring) time.idle++;
        continue;
      }
      if (measuring) time[t.kind]++;

      if (t.kind === 'incident') {
        if (--t.left <= 0) e.task = null;
      } else if (t.kind === 'rework') {
        t.change.left -= 1;
        if (t.change.left <= 0) {
          t.change.enqueued = now + 1;
          queue.push(t.change);
          e.task = null;
        }
      } else if (t.kind === 'review') {
        if (!blocked) e.reviewCredit -= 1;
        t.change.left -= 1;
        if (t.change.left <= 0) {
          finishReview(t.change, now + 1);
          e.task = null;
        }
      } else {
        const f = e.feature;
        f.worked += 1;
        while (f.submitted < f.pieces && f.worked >= (f.hours * (f.submitted + 1)) / f.pieces) {
          if (c.wipCap !== null && open >= c.wipCap) break;
          submit(f, now + 1);
        }
        if (f.submitted === f.pieces) e.feature = null;
        e.task = null; // re-decide every hour, so reviews and incidents can interleave with writing
      }
    }
  }

  function pieceDue(f) {
    return f.submitted < f.pieces && f.worked >= (f.hours * (f.submitted + 1)) / f.pieces;
  }

  const done = features.filter((f) => f.end !== null && f.start >= warmup);
  const completedInWindow = features.filter((f) => f.end !== null && f.end >= warmup).length;
  const weeks = (c.days - c.warmupDays) / 5;
  const leadDays = done.map((f) => (f.end - f.start) / H);
  const measured = Object.values(time).reduce((a, b) => a + b, 0) || 1;

  return {
    config: c,
    featuresPerWeek: completedInWindow / weeks,
    leadTimeDaysP50: percentile(leadDays, 50),
    leadTimeDaysP90: percentile(leadDays, 90),
    reviewWaitHoursP50: percentile(stats.waits, 50),
    openChangesAtEnd: open,
    escapedPerFeature: completedInWindow ? window.escaped / completedInWindow : 0,
    incidentsPerWeek: window.incidents / weeks,
    timeShare: Object.fromEntries(Object.entries(time).map(([k, v]) => [k, v / measured])),
    caught: { gate: stats.caughtByGate, ai: stats.caughtByAi, review: stats.caughtByReview, escaped: stats.escaped },
  };
}

// Run the same configuration over several seeds and report the mean and range of each headline metric.
export function simulateMany(overrides = {}, seeds = 20) {
  const runs = Array.from({ length: seeds }, (_, i) => simulate({ ...overrides, seed: (overrides.seed ?? 1) + i * 7919 }));
  const keys = ['featuresPerWeek', 'leadTimeDaysP50', 'leadTimeDaysP90', 'reviewWaitHoursP50', 'openChangesAtEnd', 'escapedPerFeature', 'incidentsPerWeek'];
  const summary = {};
  for (const k of keys) {
    const vals = runs.map((r) => r[k]).filter((v) => v !== null);
    summary[k] = {
      mean: vals.reduce((a, b) => a + b, 0) / vals.length,
      min: Math.min(...vals),
      max: Math.max(...vals),
    };
  }
  const shares = {};
  for (const k of Object.keys(runs[0].timeShare)) shares[k] = runs.reduce((s, r) => s + r.timeShare[k], 0) / runs.length;
  summary.timeShare = shares;
  return summary;
}
