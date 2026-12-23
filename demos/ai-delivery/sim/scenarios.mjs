// The scenarios reported in the article. Kept separate from the engine so readers can see exactly what was run.

export const SEEDS = 20;

export const MITIGATIONS = {
  none: { label: 'AI speedup only', overrides: {} },
  wip: { label: 'Cap open changes', overrides: { wipCap: 8 } },
  routing: { label: 'Risk routing + evidence pack', overrides: { riskRouting: true, evidencePack: true } },
  aiPre: { label: 'AI pre-review', overrides: { aiPreReview: true } },
  small: { label: 'Small changes + evidence pack', overrides: { maxChangeLines: 200, evidencePack: true } },
  combined: {
    label: 'Cap + routing + evidence + AI pre-review',
    overrides: { wipCap: 8, riskRouting: true, evidencePack: true, aiPreReview: true },
  },
  all: {
    label: 'All of the above + small changes',
    overrides: { wipCap: 8, riskRouting: true, evidencePack: true, aiPreReview: true, maxChangeLines: 200 },
  },
};

// The AI speedup on writing time is the x-axis of the main chart.
export const SPEEDUPS = [1, 1.5, 2, 3, 4, 5, 6];

// The headline comparison uses one speedup past the crossover, and the pre-AI team as the reference.
export const HEADLINE_SPEEDUP = 4;

// Each variant changes one assumption, to see how far the crossover point moves.
export const SENSITIVITY = {
  default: { label: 'Default assumptions', overrides: {} },
  moreCode: { label: 'AI writes 30% more lines per feature', overrides: { linesFactor: 1.3 } },
  lessReview: { label: 'Review budget 15% of the day, not 20%', overrides: { reviewShare: 0.15 } },
  moreReview: { label: 'Review budget 25% of the day', overrides: { reviewShare: 0.25 } },
  fasterReview: { label: 'Reviewers read 300 lines/hour, not 200', overrides: { reviewLinesPerHour: 300 } },
  noPressure: { label: 'No rushed reviews after long waits', overrides: { pressure: null } },
  fewerDefects: { label: 'Half the defects (4 per 1,000 lines)', overrides: { defectsPerKloc: 4 } },
};

// The constraint has "moved to review" once a typical change waits more than a working day for its first review.
export const CROSSOVER_WAIT_HOURS = 8;
export const CROSSOVER_GRID = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 7, 8];
