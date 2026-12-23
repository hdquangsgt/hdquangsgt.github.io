# AI delivery demos

Three demos for the article [The New Bottlenecks of AI, Part 2: Closing the Verification Gap](https://hdquangsgt.github.io/blog/the-new-bottlenecks-of-ai-part-2/):

1. **`sim/`**: a simulation that tests the article's central claim. When AI speeds up writing code, does the
   constraint move to review, and do the proposed practices relieve it?
2. **`evidence/`**: an evidence-record (証跡) generator. For one fix, it proves that a finding is resolved and that
   existing behavior is unchanged, checks the architecture, and requires a developer's signed judgment.
3. **`gate/`**: a working change gate for AI-assisted pull requests. It assigns a risk tier from the paths touched,
   enforces size limits, and checks the evidence pack. It ships with a pull-request template and a GitHub Actions
   workflow.

An interactive version of the simulator runs in the browser at
[/demos/ai-delivery-simulator/](https://hdquangsgt.github.io/demos/ai-delivery-simulator/).

Both demos need only Node 22+ and git. There are no dependencies.

```sh
npm run test:demos   # 28 tests for the engine, the evidence tool and the gate
npm run demo:sim     # runs every scenario, prints the tables, writes sim/results.json
npm run demo:gate    # builds a throwaway repo, runs the gate on five branches, writes gate/demo-output.md
npm run demo:evidence # builds a fixture repo, writes four evidence records to evidence/demo-output/
```

## 1. The simulation

### What it models

A team of 8 engineers who both write and review code, over 120 working days, measured after a 20-day warm-up.
The simulation advances one hour at a time.

- **Engineer priorities.** Each hour, an engineer works on the first item on this list that has work: incidents,
  then fixing review findings, then reviewing (within their daily review budget), then writing features.
- **Writing.** The AI speedup divides the time it takes to write a feature.
- **Defects and checks.** Each change carries defects in proportion to its size. CI catches some of them, AI
  pre-review catches some (when it is on), and human review catches some of what is left. Caught defects go back for
  rework and a short re-review.
- **Production.** Defects that escape can become incidents later. Incidents take engineers away from new work.

The engine is `sim/engine.mjs`, about 300 lines with no dependencies, and the same file runs in the browser. The
scenarios are in `sim/scenarios.mjs`. The same seed always gives the same result. Each figure is the mean of 20 runs
with different seeds.

### Assumptions (all of them)

| Parameter | Default | Why this value |
| --- | --- | --- |
| Hours to write a feature without AI | 24, log-normal σ 0.6 | Assumption: about three working days of focused work. |
| Lines changed per feature | 250, log-normal σ 0.7 | Assumption. Kept the same with AI (`linesFactor` 1), which is conservative: Black Duck's 2026 survey reports self-reported growth in code volume. |
| Defects introduced | 8 per 1,000 changed lines | Assumption, chosen so the pre-AI team has a plausible incident load (about 6% of engineer time). Halving it does not move the crossover (see sensitivity). |
| Caught by CI (tests and static analysis) | 45% | Assumption. |
| Review time | 1 h of context + 1 h per 200 lines | Commonly cited code-review guidance, from the SmartBear/Cisco study, recommends reading no faster than about 500 lines an hour and reviewing at most 200–400 lines at a time. 200 lines/hour with a fixed context cost is an assumption within that guidance. Review then takes about 9% of writing time. |
| Review catch rate | 60% of remaining defects at ≤ 200 lines, then × (200 / lines)^0.5 | The same guidance reports that detection falls in larger reviews. The shape of the fall-off is an assumption. |
| Review budget | 20% of each engineer's day | Assumption. This is the parameter that matters most; see sensitivity. |
| Rushed reviews | After a 16 h wait: 0.7× time, 0.8× catch rate | Assumption that models "superficial approval" under queue pressure. Turning it off does not move the crossover. |
| Incidents | 30% of escaped defects; 4 / 8 / 24 engineer hours by risk tier | Assumption. |
| Risk mix | 50% low, 35% medium, 15% high | Assumption. |

**Practices** (all off by default):

| Practice | Modelled as |
| --- | --- |
| Cap open changes | When this many changes are waiting, in review or in rework, no one starts new work. Blocked engineers review instead ("stop starting, start finishing"). |
| Risk routing | Low risk: 0.4× review time, 0.7× catch rate. High risk: 1.6× time, 1.3× catch rate. |
| Evidence pack | Halves the context cost of a review; +10% catch rate. |
| AI pre-review | Catches 30% of the defects left after CI. Raises 0.5 false findings per change on average, each costing 15 minutes. |
| Small changes | Features split into changes of at most 200 lines, with 30 minutes of extra writing per additional change. |

The effect sizes for the practices are assumptions, not measurements. If you know better numbers for your team,
change them in `engine.mjs` and run `npm run demo:sim` again.

### Results (`npm run demo:sim`, 20 seeds)

AI writes features 4× faster:

| Scenario | Features/week | Lead time p50 (days) | Review wait p50 (h) | Open changes at end | Escaped defects/feature | Incidents/week |
| --- | --- | --- | --- | --- | --- | --- |
| Pre-AI team (1×) | 8.8 | 4.7 | 0.0 | 2 | 0.83 | 2.2 |
| AI speedup only | 21.6 | 9.6 | 46.6 | 50 | 0.91 | 5.8 |
| Cap open changes | 21.3 | 2.6 | 0.0 | 7 | 0.81 | 5.1 |
| Risk routing + evidence pack | 23.3 | 2.8 | 2.4 | 9 | 0.82 | 5.7 |
| AI pre-review | 22.1 | 6.8 | 28.0 | 30 | 0.65 | 4.3 |
| Small changes + evidence pack | 20.2 | 10.8 | 53.9 | 133 | 0.67 | 4.0 |
| Cap + routing + evidence + AI pre-review | 23.3 | 2.0 | 0.0 | 4 | 0.56 | 4.0 |
| All of the above + small changes | 20.3 | 2.1 | 0.1 | 7 | 0.41 | 2.5 |

What the model shows, under its assumptions:

1. **The constraint moves.** Up to about 2×, faster writing shortens lead time. Past about 3×, reviews start to queue,
   and lead time goes *up* even though writing keeps getting faster. At 6× it reaches 28 days. Throughput stops
   rising at about 21 features a week, which is the team's review capacity.
2. **Pacing is the cheapest fix.** A cap on open changes keeps lead time near 2–3 days at every speedup, with almost
   no loss of throughput. Engineers who would have started new work review instead.
3. **Different practices fix different things.** Risk routing and the evidence pack raise review capacity. AI
   pre-review mostly lowers escaped defects. Combining them gives the best lead time and quality together.
4. **Small changes are a trade-off.** Splitting features lowers escaped defects (0.56 → 0.41 per feature when
   combined), but every extra change pays the review context cost again. On its own, splitting overloads review
   (133 changes stuck open). Pair it with the evidence pack and a cap, or don't use it.
5. **Below the crossover, the practices change little.** At 1×–2× they barely move throughput, as the Theory of
   Constraints predicts. Improving a stage that is not the constraint doesn't speed up the system. Quality benefits
   still apply.

**Sensitivity**: the AI speedup at which a typical change first waits more than a day for review:

| Assumption | Crossover |
| --- | --- |
| Default | 3× |
| AI writes 30% more lines per feature | 2.5× |
| Review budget 15% of the day | 2× |
| Review budget 25% of the day | 4.5× |
| Reviewers read 300 lines/hour | 4× |
| No rushed reviews | 3× |
| Half the defects | 3× |

The *shape* of the result holds in every variant: there is always a crossover past which lead time rises. *Where*
it falls depends mostly on review capacity and review speed. That's why the article tells you to measure your own
review queue instead of trusting any one number.

### What it does not show

- It is not evidence that any real team will see these numbers. It shows that the mechanism the article describes
  follows from a small set of plausible assumptions, and which assumptions the conclusion depends on.
- Real speedups are usually smaller than 3×. Black Duck's 2026 survey reports about 8 hours saved per week, which is
  closer to 1.25×. Teams that delegate whole features to agents may be further along the curve. Most teams today are
  probably on the left side of the chart.
- It leaves out several real effects: people get faster at reviewing AI code, reviewers specialize, work arrives in
  bursts, and engineers switch between tasks. It also has no model of design work or requirements.

## 2. The change gate

`gate/gate.mjs` reads `git diff --numstat` and the pull-request description, then:

1. **Risk tier.** Matches each file against the path globs in `policy.json`; the riskiest match wins. Lockfiles and
   build output are ignored.
2. **Size and concerns.** Fails a change that is larger than its tier allows, and suggests how to split it by area.
   Warns when a change touches more areas than `maxConcerns`.
3. **Evidence pack.** For changes ticked `AI-assisted`, it requires the Intent, Scope, Evidence, Risk notes and Open
   questions sections. It rejects empty or placeholder sections, and requires Intent to name the acceptance criteria.
4. **Output.** Prints the review rule for the tier and the labels to apply (`risk:high`, `ai-assisted`,
   `needs-split`, `needs-evidence`). It exits 1 when a rule fails.

```sh
node demos/ai-delivery/gate/gate.mjs --base origin/main --head HEAD --body pr.md
```

To adopt it:

1. Copy `gate.mjs` and `policy.json` to `tools/change-gate/` in your repository.
2. Copy `pull_request_template.md` to `.github/`.
3. Copy `change-gate.workflow.yml` to `.github/workflows/`.
4. Edit the globs in `policy.json` to match your repository.

`gate/demo-output.md` contains the real output on five sample branches. The workflow file is checked to be valid
YAML, but it has not been run on GitHub from this repository. Test it on a branch before relying on it.

What the gate does not do: it doesn't read code, so it can't tell whether a change is *correct*. It moves review
effort to where risk is, and makes missing evidence visible before a person spends time on the change.

## 3. The evidence record (証跡)

`evidence/evidence.mjs` answers two questions a client asks about every fix: *is the problem actually resolved?*
and *are existing users affected?* It answers them with evidence instead of a claim. For one finding and one fix, it
runs the project's tests four times, each in its own git worktree:

| Run | Code | Tests | Must | Proves |
| --- | --- | --- | --- | --- |
| R0 | old | old | (baseline) | what users have today |
| R1 | old | new | **fail** for each new test | the repro test detects the bug |
| R2 | new | new | pass | the fix works by its own tests |
| R3 | new | old | pass for everything that passed in R0 | existing behavior is unchanged, even if the change edited a test |

It also re-scans the file with the finding's rule (`rules.mjs`; replace it with your real scanner). It checks imports
against the layer rules in `architecture.json`, and diffs the public functions of every changed module. A record can
only be **READY FOR CLIENT REVIEW** once every check passes *and* a developer's notes cover root cause, impact on
existing users and residual risk, with a `Signed-off-by:` line. Section headings are in English and Japanese.

```sh
node demos/ai-delivery/evidence/evidence.mjs --repo . --base main --head fix/SEC-012 \
  --finding finding.json --notes notes.md --out evidence/SEC-012.md
```

`npm run demo:evidence` builds a fixture repository (`evidence/fixture.mjs`) with one SQL-injection finding and two
fixes, and writes the records to `evidence/demo-output/`. The AI agent's fix removes the injection and passes all 5
of its own tests. It still comes out **BLOCKED**, for three reasons: the original "lists newest orders first" test
fails against it (the agent had edited that test), the db layer now imports the api layer, and a public function was
renamed. The developer's fix passes every check and becomes ready only once it is signed.

Limits: the fixture is small and made up, and the developer's notes in it are illustrative. The tool sees what tests,
rules and imports can show. It can't see a behavior that no test covers, which is why the developer's written
judgment is a required part of the record, not an optional one.
