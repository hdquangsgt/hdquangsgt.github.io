---
title: 'The New Bottlenecks of AI: Closing the Verification Gap'
description: 'Part 2 of 2. What engineering teams can do when AI writes code faster than they can verify it: work the constraint, route review by risk, make changes carry evidence, and test those ideas with a simulation and tools you can run.'
pubDate: 2026-10-26T08:00:00+07:00
category: Software Engineering
tags: [coding-agents, software-delivery, security]
featured: false
draft: false
slides: true
---

## Closing the Verification Gap

<p class="slide-kicker" data-layout="stacked">Recap</p>

**When AI writes code faster than you can trust it.**

[Part 1](/blog/the-new-bottlenecks-of-ai/) followed one idea: **when one part of a system speeds up, the bottleneck usually moves rather than disappears.** AI made writing code much cheaper. Review, testing, security and integration did not speed up with it, so generated changes queue in front of them, and a large cut in coding time becomes a much smaller cut in delivery time. This part is about the response: how to find and ease the constraint, what developers own when AI writes more of the code, and a simulation and working tools that test those ideas.

<div class="callout article-only">

**Part 2 of 2: the solutions.** [Part 1: Why Software Development Is Facing a Verification Gap](/blog/the-new-bottlenecks-of-ai/) explains the problem. This part can be read on its own; the recap above and the diagram below summarize it.

**How to read this article.** Claims carry labels. <span class="label documented">Documented</span> means stated in the report linked beside it, with its sample and publisher given. <span class="label opinion">Opinion</span> is my interpretation. <span class="label proposal">Proposal</span> is a practice I recommend, not an established standard. <span class="label illustrative">Illustrative</span> marks invented numbers and examples used only to explain an idea. <span class="label verified">Verified</span> marks something I ran myself: the callout says what was run and what it cannot show.

Survey figures come from **industry surveys published by companies that sell developer or code-quality tools**. They report what respondents say, not measured outcomes, so I never add or average their percentages. The simulation's numbers are the output of a model, not measurements of a real team.

**Last verified: October 25, 2026.**

</div>

![A pipeline from intent to generate, which is green and AI-accelerated, then a queue of waiting changes, then three amber stages, review, test and secure, under a bracket reading verification capacity may not grow at the same rate, and finally ship. A dashed arrow loops from test back to generate, labeled rework when a check fails. Two lines below contrast local progress, the time to write a change, with system progress, the time from intent to a safe release including queues and rework.](./images/bottleneck-verification-gap.svg "The gap from Part 1: changes queue in front of the stages that establish trust.")

## Work the Constraint, Then Find the Next One

<p class="slide-kicker">Easing the bottlenecks</p>

A bottleneck can't be removed for good. It can be eased until something else becomes the tightest point. So the useful question is not "how do we fix verification?" but "where do our changes wait *right now*, and what relieves that?"

![A loop of five steps. 1, measure the flow: where do changes wait? 2, find the constraint, in amber: the longest queue. 3, protect it: no wasted reviewer or test time. 4, pace the rest to it: don't generate faster than you verify. 5, elevate it: automate, add tools, add people. Arrows return to step 1, and the center reads: relieved? The bottleneck moves, so go back to step 1.](./images/bottleneck-constraint-loop.svg "Adapted from the five focusing steps of the Theory of Constraints.")

<div class="callout opinion">

<span class="label opinion">Opinion</span> AI rollouts tend to jump straight to step 5 for the *generation* stage, which wasn't the constraint, and skip step 4. If review is the constraint, generating more changes than review can absorb only makes the queue longer. Pacing generation to verification capacity is the cheapest mitigation available, and the one most often skipped.

</div>

## A Map of Bottlenecks and Levers

<p class="slide-kicker">Easing the bottlenecks</p>

Each bottleneck from [Part 1](/blog/the-new-bottlenecks-of-ai/) has its own levers. Some are process changes that cost almost nothing; others are tooling or platform work.

![A three-column table. Bottleneck, levers that ease it, and what each reduces. Unclear intent and missing context: acceptance criteria before delegating and context files, reducing rework. Review queue: smaller changes, a cap on open AI changes, risk routing and AI pre-review, reducing queue time. Reviewer understanding: summaries tied to the task and an overview, risky files, snippets workflow, reducing review effort. Testing and regressions: tests for critical behavior first and reviewing generated tests like code, reducing escaped defects. Security: scans on every change and threat models for the high-risk tier, reducing missed findings. Release and operations: flags, staged rollout, automated rollback and observability, reducing blast radius. Governance and adoption: a clear AI-use policy, labeled AI changes and training people to review, reducing audit gaps. Compute cost and capacity: right-sized models, budgets and cost per delivered feature, reducing surprise spend.](./images/bottleneck-mitigation-map.svg "Start with the row where your changes actually wait.")

<div class="callout opinion">

<span class="label opinion">Opinion</span> The roots from Part 1 are mostly outside a software team's control. No team can build a grid connection. What a team *can* control is its demand. It can use the smallest model that passes its checks on routine tasks, give agent runs a budget, and track cost per delivered feature, not per request. The industry-level fixes, such as grid connections, flexible demand and new generation, are what the IEA's *Powering Artificial Intelligence* report is about.

</div>

## Developers Are How the Bottleneck Gets Resolved

<p class="slide-kicker">Easing the bottlenecks</p>

If AI writes more of the code, are developers still needed? The constraint this series has followed answers that. The scarce work is no longer typing. It is deciding what correct means, checking it, protecting the system and answering for the result. That is developer work, and AI makes more of it, not less.

![Two stacked bars of engineer time. Before AI, writing takes 79 percent and checking and fixing 21 percent: review, fixing findings and incidents. With AI writing four times faster, writing takes 56 percent and checking and fixing 44 percent. Below, four role cards: 1, specify acceptance criteria and context before the agent starts; 2, verify by owning the tests that decide correctness and proving fail then pass; 3, guard layers, public APIs and patterns; 4, prove by leaving evidence a client can check, and signing it.](./images/bottleneck-dev-role.svg "Time shares are model output from the simulation on slide 16, not survey data.")

<div class="callout opinion">

<span class="label opinion">Opinion</span> Cutting developers because AI writes code removes the very capacity that has become the constraint. The simulation can't settle headcount: in it, a smaller team is simply a smaller team. What it does show is that, with AI, verification takes nearly half of engineering time. The next three slides answer three practical questions about that half: how to know AI code is correct, how to keep the architecture intact, and how to prove both to a client.

</div>

## Q1: How Do We Know AI-Generated Code Is Correct?

<p class="slide-kicker">Easing the bottlenecks</p>

Not by reading green check marks. An agent that writes both a fix and the test that judges it is marking its own homework. The developer owns the **oracle**: the acceptance criteria, and the tests that encode them. The proof comes from running old and new code against old and new tests.

![A two-by-two grid. Columns: old tests, and new tests including the repro test. Rows: old code before the fix, and new code. R0, old code with old tests, is the baseline: the behaviour users have today. R1, old code with new tests, must fail: the repro test fails on old code, so it really detects the bug. R2, new code with new tests, must pass, which is necessary but never sufficient. R3, new code with old tests, must still pass: the original tests, even ones the change edited, run against the new code. R1 and R2 prove the issue is resolved; R0 and R3 prove existing users are unaffected.](./images/bottleneck-four-runs.svg "Four runs, each in its own git worktree. The demo on slide 8 automates them.")

<div class="callout proposal">

<span class="label proposal">Proposal</span> What the developer does, for every AI-generated change:

1. **Write the acceptance criteria first**, so the result is checked against intent, not its own description.
2. **Write or review the repro test yourself**, and require it to fail on the old code (R1). A test that passes before the fix proves nothing.
3. **Run the original tests against the new code** (R3). If the change edited a test, the edit needs a reason.
4. **Read the diff against the criteria**, focusing on the riskiest files ([Part 1](/blog/the-new-bottlenecks-of-ai/), slide 12). For critical paths, add a property-based or mutation test.

</div>

## Q2: How Do We Keep AI Changes From Eroding the Architecture?

<p class="slide-kicker">Easing the bottlenecks</p>

Agents optimise for the task in front of them. They will happily import across a layer boundary, rename a public function or add a second way of doing something the codebase already does. Each change looks fine on its own; together they erode the structure. So the structure has to be written down where a machine can check it, and owned by people who can judge exceptions.

![Left, three layers: api, db and lib, with green arrows marking the allowed dependencies api to db and db to lib. A dashed amber arrow from db back to api is labeled: added by the AI fix, blocked. Right, four purple cards for what a developer sets up and owns. Dependency rules in the repo: architecture.json says which layer may import which, and CI checks every change. Public API diff: a removed or renamed export fails the record until a developer justifies it. Decisions as agent context: architecture decision records and conventions go into the agent's context. Owners on the boundaries: CODEOWNERS routes boundary changes to the people who own them.](./images/bottleneck-architecture-guard.svg "The check is mechanical. Deciding the rules, and when to break them, is not.")

<div class="callout proposal">

<span class="label proposal">Proposal</span> Make the architecture **executable**: dependency rules checked in CI (often called fitness functions), a diff of public functions on every change, and architecture decision records fed to the agent as context. Then put developers in **CODEOWNERS** for each boundary. The rules catch the violation; the owner decides whether it is a mistake or a deliberate change that needs a new decision record.

</div>

## Q3: A Client Asks for Evidence, Not Just Fixes

<p class="slide-kicker">Easing the bottlenecks</p>

A client recently sent our team this request, paraphrased: *"You are fixing the issues raised by our AI code review and security scan. Please leave a record (証跡) showing that you checked that existing users are not affected and that each problem is actually resolved. There are many issues and reviewing them is hard, so we want to share the load and reduce the risk."*

The client is not asking for more fixes. It is asking developers to **take over part of the verification** and hand back evidence that is quicker to check than the code.

![Left, a list of findings from an AI review and security scan, labeled high, medium or low. They flow into one evidence record per finding with four sections: 1, resolved, with a repro test that fails before and passes after and a re-scan showing the finding gone; 2, no impact, with the original tests passing on new code and the affected features listed; 3, architecture, with no new layer violations and public functions unchanged; 4, developer sign-off, with root cause, user impact, residual risk, name and date. Records then split: for high severity the client reads the full record and then the diff; for medium and low the client reads the summary and samples records.](./images/bottleneck-evidence-flow.svg "The client reviews evidence instead of every line, and spends its attention on high-severity items.")

<div class="callout proposal">

<span class="label proposal">Proposal</span> One record per finding, with section headings in both languages so the client can read it directly. Sections 1 to 3 are generated by running the checks. Section 4 is written and signed by the developer who owns the fix, and the record cannot be marked ready without it. A summary table sorted by severity lets the client read the high-severity records in full and sample the rest. That shares the load, as the request asks, without asking the client to trust anyone blindly.

</div>

## Demo: The Evidence Record Catches What Green Tests Miss

<p class="slide-kicker">Easing the bottlenecks</p>

I built the record generator and ran it on a small order service with one AI-reported finding: SQL injection in the order-history query. There were two attempts at the fix.

| Attempt | Its own tests | Original tests on new code | Architecture | Verdict 判定 |
| --- | --- | --- | --- | --- |
| 1. AI agent's fix, as submitted | 5 of 5 pass | **3 of 4 pass**: "lists newest orders first" fails | db now imports api; `findOrders` renamed | **BLOCKED** |
| 1. Same, with a sign-off pasted in | 5 of 5 pass | 3 of 4 pass | same | **BLOCKED** |
| 2. Developer-owned fix, unsigned | 5 of 5 pass | 4 of 4 pass | intact | DRAFT |
| 2. Developer-owned fix, signed | 5 of 5 pass | 4 of 4 pass | intact | **READY FOR CLIENT REVIEW** |

The AI's fix removed the injection and every test it shipped was green, but it had dropped the newest-first sort and **edited that test to match**. Only the original test, run against the new code, exposed it.

<div class="callout verified">

<span class="label verified">Verified</span> Real output of `npm run demo:evidence` ([records](https://github.com/hdquangsgt/hdquangsgt.github.io/tree/main/demos/ai-delivery/evidence/demo-output)). The fixture is small and made up, and the developer's notes in it are illustrative. The developer's sign-off covers what tests can't see.

</div>

## Shrink the Change Before Anyone Reviews It

<p class="slide-kicker">Easing the bottlenecks</p>

Agents make it as easy to produce a 20-file change as a 2-file one. Review difficulty doesn't scale that gently. A large change that mixes several concerns invites skimming, and when it fails, everything has to be reverted together.

![Left: one agent change of 21 files and 1,400 lines mixing four concerns, ending in an amber box: the reviewer skims, then approves, and a failure rolls back everything. An arrow labeled split leads right to the same work as a stack of four green changes: a refactor with no behavior change, a schema change with migration and rollback, an endpoint with tests mapped to criteria 1 to 3, and UI wiring behind a flag. Each piece is reviewed with focus and shipped or reverted on its own.](./images/bottleneck-batch-size.svg "Illustrative sizes. The total work is the same; the review and rollback units are smaller.")

<div class="callout proposal">

<span class="label proposal">Proposal</span> Ask agents for **one concern per change**. Keep behavior-preserving refactors separate from behavior changes. Put a **limit on open AI-generated changes** per team, so generation can't run ahead of review. This is the step 4 lever from the loop, and it costs nothing to adopt. The simulation on slide 16 found a catch: every extra change pays the review context cost again. So split together with an evidence pack and a cap, not on its own.

</div>

## Make the Agent Bring Its Evidence

<p class="slide-kicker">Easing the bottlenecks</p>

A reviewer's time disappears into reconstructing intent: what was this for, what did it touch, what was checked? An agent can write that down at almost no cost. Require it, so review starts from evidence instead of a bare diff.

![A mock pull request titled add token refresh to session API, tagged AI-assisted and risk tier high. Sections: intent, a ticket with criteria 1 to 4 mapped to tests; scope, six files in the auth folder, nothing outside it and the public API unchanged; evidence, build and type check passing, 14 tests added and passing, no new static analysis findings and no new dependencies; risk notes, it touches session expiry and the token reuse path is new; open questions, whether refresh should be blocked for revoked devices. A side panel explains what each section changes for the reviewer.](./images/bottleneck-evidence-pack.svg "An illustrative pull-request template. All values are invented.")

<div class="callout proposal">

<span class="label proposal">Proposal</span> Add these five sections to the pull-request template for AI-assisted changes. Two rules keep the template honest. **CI re-runs every check the agent claims to have run**, and the claim is never accepted on its own. **The risk tier comes from the files touched**, not from the agent's own judgment. Labeling AI-assisted changes also supports traceability: Qodo reports that 90% of engineering leaders feel confident reporting AI's impact, yet only 45% can trace AI activity to code changes ([Qodo, 2026](https://www.qodo.ai/state-of-ai-code-quality-report/)).

</div>

## Spend Review Where a Mistake Would Hurt

<p class="slide-kicker">Easing the bottlenecks</p>

Reviewing every change equally is how queues grow and approvals get superficial. Instead, classify the change by what it touches.

![A two-by-two matrix. The horizontal axis is blast radius, from local to wide. The vertical axis is harder to undo. Bottom left, local and easy to undo: gates plus quick review, for example copy changes, internal scripts and isolated UI tweaks. Bottom right, wide but easy to undo: gates plus owner review plus regression tests, for example shared libraries and common user flows. Top left, local but hard to undo: targeted tests plus senior review, for example a migration on one table or a one-off data fix. Top right, wide and hard to undo, in purple: deep review, threat model, staged rollout and human sign-off, for example auth, payments, permissions, infrastructure and schema changes.](./images/bottleneck-risk-matrix.svg "Classify by what the change touches, not by who or what wrote it. Examples are illustrative.")

<div class="callout opinion">

<span class="label opinion">Opinion</span> The quadrant should come from the *change*, not the author. An AI-written change to the payment flow gets the same deep review as a human-written one. A human-written typo fix doesn't need a threat model.

</div>

## Use AI to Verify, Not Only to Generate

<p class="slide-kicker">Easing the bottlenecks</p>

If generation is automated and verification is manual, the gap only widens. AI can take some of the load off the constraint, as long as its findings are weighted correctly.

![The spec feeds a green generator agent, which produces a change with evidence. The change goes to two checks in parallel: deterministic checks, meaning tests, types and scans, labeled evidence, and a dashed AI reviewer with an independent prompt, labeled suggestions. Both feed a purple box: a human decides. Four rules below: keep it independent, since the reviewer sees the spec and diff but not the generator's reasoning; rank its weight, since tests and scanners are evidence and AI findings are leads; point it at the queue, with summaries, per-file risk ranking and missing-test hints; and keep a person accountable for intent, architecture, security and the release.](./images/bottleneck-ai-verifier.svg "Deterministic checks are evidence. AI review findings are leads. A person decides.")

<div class="callout proposal">

<span class="label proposal">Proposal</span> Start AI pre-review on the **low-risk tier**, where it can speed up the queue cheaply. Track how many of its findings were real and how many real issues it missed. Widen its use only if those numbers hold up on your own changes. It should help reviewers focus on the riskiest files first, in line with the trust-calibration work in [Part 1](/blog/the-new-bottlenecks-of-ai/), slide 12. It should never replace them.

</div>

## The New Advantage: A Delivery System That Can Absorb AI Output

<p class="slide-kicker">Easing the bottlenecks</p>

![A proposed delivery flow. Intent, a spec with acceptance criteria, and context, the repository, architecture and policy, both feed a green box where the agent drafts the change, labeled as AI-assisted and traced to the task. Automated gates follow: build, tests, static analysis, dependencies and secrets, with a dashed arrow back to the agent when a check fails. Changes are then routed by risk: low risk gets automated gates and a quick review, and high risk, in purple, gets deep review and a threat model. Both lead to a staged rollout with observability, rollback and a named human owner. A side panel lists metrics to measure the flow, and a dashed loop turns incidents and escapes into new tests and context.](./images/bottleneck-delivery-system.svg "A proposal, not a standard. Purple marks where a person decides.")

<div class="callout proposal">

<span class="label proposal">Proposal</span> This slide puts the levers from this part into one flow. What will separate teams is less the tools they have than the delivery systems those tools feed into:

1. **Define success before delegating:** give the agent acceptance criteria it can be checked against, plus real context about the repository, architecture and policies.
2. **Keep changes small** and make each one carry its evidence (slides 9 and 10).
3. **Automate the repeatable checks**, and use AI on the verification side as well (slide 12).
4. **Route review by risk** (slide 11), and keep people accountable for intent, architecture, security and the release.
5. **Make AI-assisted changes traceable**, and **measure the whole pipeline**, not only the coding stage.

No single practice fixes everything. Scale each control to how critical the system is.

</div>

## A Mitigation Roadmap

<p class="slide-kicker">Easing the bottlenecks</p>

You don't need all of this at once. Start with the cheap levers that tell you where the constraint is, then invest where the measurements point.

![Three columns of four cards. Now, the first 30 days: baseline lead time, review wait, change failure rate and rework; write acceptance criteria before delegating to an agent; cap change size and label AI-assisted changes; turn on secret and dependency scanning in CI. Next, one to three months: risk tiers with review rules per tier; an evidence pack in the pull-request template; AI pre-review on the low-risk tier, measured; tests for critical paths before more generation. Later, three to twelve months: shared context files and architecture notes for agents; staged rollout, flags and automated rollback; review tooling that shows risk per file; incidents feeding back into tests and context. A dashed arrow returns from the end to the start, labeled re-measure after each step: the constraint will move.](./images/bottleneck-roadmap.svg "My suggested order, not a standard. Skip what you already have.")

<div class="callout opinion">

<span class="label opinion">Opinion</span> Everything in the first column is mostly free, and it makes the constraint visible. Everything after that should be justified by what the baseline shows. Expect the constraint to move as you go. That's the sign the work is paying off, not that it failed.

</div>

## Putting the Claims to the Test

<p class="slide-kicker">Testing the ideas</p>

Up to here, the series has argued from surveys and diagrams. To check whether the argument holds together, I built a simulation of an 8-person team that writes and reviews its own code. It models defects, review that catches less in large changes, rework, and incidents that pull people off new work. I then made AI write code faster and changed nothing else.

![Two line charts against how much faster AI writes code, from 1 to 6 times, with the region from 3 times onward shaded as review is the constraint. Left, median lead time in days: with AI speedup only, it falls from 4.7 at 1 times to about 3.3 at 2 times, then climbs to 28 days at 6 times. With a cap on open changes it keeps falling, to 2.2, and with combined mitigations to 1.8. Right, features delivered per week: AI speedup only rises from about 9 to 21 and then flattens, while the cap reaches 25 and combined mitigations 28.](./images/bottleneck-sim-sweep.svg "Simulated, mean of 20 runs per point. Past about 3×, faster writing makes delivery slower unless something else changes.")

<div class="callout verified">

<span class="label verified">Verified</span> I ran this: 20 seeded runs per point, reproducible with `npm run demo:sim`. The numbers are the model's output under its stated assumptions, **not measurements of a real team**. Every assumption, and why I chose it, is in the [demo README](https://github.com/hdquangsgt/hdquangsgt.github.io/tree/main/demos/ai-delivery). The engine is one dependency-free file with 11 tests.

</div>

<div class="takeaway">

Under these assumptions, the bottleneck really does move. Past roughly 3× faster writing, reviews queue for days, median lead time *rises* from 3 to 28 days, and throughput flattens at the team's review capacity. Slide 4 of [Part 1](/blog/the-new-bottlenecks-of-ai/) drew this; here a model produces it.

</div>

## What Each Practice Actually Changes

<p class="slide-kicker">Testing the ideas</p>

The same simulated team with AI writing code 4× faster, with each practice from slides 2 to 14 switched on alone and then in combination:

![Three small bar charts with eight rows each. Median lead time in days: pre-AI 4.7, AI speedup only 9.6, cap on open changes 2.6, risk routing with evidence 2.8, AI pre-review 6.8, small changes with evidence 10.8, combined without forced splitting 2.0, combined with small changes 2.1. Escaped defects per feature: 0.83, 0.91, 0.81, 0.82, 0.65, 0.67, 0.56 and 0.41. Features per week: 8.8, 21.6, 21.3, 23.3, 22.1, 20.2, 23.3 and 20.3.](./images/bottleneck-sim-headline.svg "Simulated, mean of 20 runs at 4× faster writing. The thin line on lead time is the range across runs.")

- **Cap open changes:** the cheapest fix. Lead time drops from 9.6 to 2.6 days at the same throughput, because blocked engineers review instead.
- **Routing + evidence pack:** raises review capacity and gives the highest throughput of any single practice.
- **AI pre-review:** mostly improves quality, with about 30% fewer escaped defects.
- **Small changes:** on their own they *overload* review, because each change pays the context cost again. Combined with the other practices, they give the fewest escaped defects (0.41 against 0.91), at 13% less throughput than without splitting. This changed my advice on slide 9.
- **Combined:** a 2-day lead time, 38% fewer escaped defects and more throughput than AI alone.

## How Much Should You Trust the Model?

<p class="slide-kicker">Testing the ideas</p>

A simulation is only as good as its assumptions, so I changed them one at a time.

![A dot plot of the AI speedup at which a typical change first waits more than a day for review. Default assumptions: 3 times. AI writes 30 percent more lines per feature: 2.5 times. Review budget 15 percent of the day: 2 times. Review budget 25 percent: 4.5 times. Reviewers read 300 lines an hour: 4 times. No rushed reviews: 3 times. Half the defects: 3 times.](./images/bottleneck-sim-sensitivity.svg "Each row changes one assumption. Review capacity and speed move the crossover most.")

- **Robust:** every variant has a crossover past which faster writing makes lead time worse. That is queueing: when work arrives faster than a stage can process it, the queue in front of it grows without limit.
- **Not robust:** *where* it falls, from 2× to 4.5×, depending mostly on review time and review speed.
- **Not modelled:** reviewers learning, specialization, bursty work, design and requirements.

<div class="callout opinion">

<span class="label opinion">Opinion</span> Black Duck's respondents save about 8 hours a week, closer to 1.25× than 3×. Most teams are probably left of the crossover; teams that hand whole features to agents may be past it. Only your own review queue can tell you which.

</div>

## A Change Gate You Can Run Today

<p class="slide-kicker">Testing the ideas</p>

The second demo is a working tool. `gate.mjs` reads a git diff and the pull-request description, sets a risk tier from the paths touched, enforces size limits, and checks the evidence pack. Its real output on the large agent change from slide 9, then on the split version:

```text
Change gate: FAIL
  risk tier   high (5 files, 1230 lines, AI-assisted)
  labels      risk:high, ai-assisted, needs-split, needs-evidence
  ✗ [size] 1230 changed lines; the limit for a high-risk change is 300. Split it, for example
    by concern: src/auth (690), src/api (300), src/ui (180), db/migrations (60).
  ✗ [concerns] Touches 4 areas; a reviewable change usually has at most 2.
  ✗ [evidence] Missing the "Intent" section.  (and the four other sections)

# The auth piece alone, split out, with its evidence pack:
Change gate: PASS
  risk tier   high (2 files, 170 lines, AI-assisted)
  review      2 reviewers: deep review by a code owner, threat model in Risk notes, staged rollout
```

<div class="callout verified">

<span class="label verified">Verified</span> Shortened output from `npm run demo:gate` ([full output](https://github.com/hdquangsgt/hdquangsgt.github.io/blob/main/demos/ai-delivery/gate/demo-output.md)). The gate has 10 tests; its GitHub workflow has **not** been run on GitHub yet. It doesn't read code, so it can't judge correctness.

</div>

## Try It on Your Own Numbers

<p class="slide-kicker">Testing the ideas</p>

The simulator also runs in your browser. Set your team's review time, how fast your reviewers read, and how much faster AI writes your code, then switch practices on and off: **[open the AI Delivery Simulator](/demos/ai-delivery-simulator/)**.

To adopt the tools, copy these files from [`demos/ai-delivery`](https://github.com/hdquangsgt/hdquangsgt.github.io/tree/main/demos/ai-delivery) into your repository:

| File | Goes to | What it does |
| --- | --- | --- |
| `gate.mjs` | `tools/change-gate/` | The gate itself: Node 22+, no dependencies |
| `policy.json` | `tools/change-gate/` | Your risky paths, size limits and review rules per tier |
| `pull_request_template.md` | `.github/` | The five evidence-pack sections and the AI-assisted checkbox |
| `change-gate.workflow.yml` | `.github/workflows/` | Runs the gate on every pull request, applies labels, fails on errors |
| `evidence/evidence.mjs`, `rules.mjs` | `tools/evidence/` | Builds the 証跡 record from slide 7 for one finding; swap `rules.mjs` for your real scanner |

<div class="callout proposal">

<span class="label proposal">Proposal</span> Start in report-only mode: apply labels, but don't fail the check, for two weeks. Compare review queue time for changes that would have failed against changes that would have passed. That is your own evidence, which beats both my model and the vendor surveys.

</div>

## Before You Scale AI Coding, Ask These Questions

<p class="slide-kicker">Conclusion</p>

<div class="checklist">

1. <strong>Can we state what "done" means before the agent starts?</strong><span>Without acceptance criteria, nobody can verify the result, human or machine.</span>
2. <strong>Where do changes wait today?</strong><span>If review or QA already has a queue, more generated changes will make it longer.</span>
3. <strong>Which rungs of the correctness ladder do our checks actually cover?</strong><span>Build and lint are not functional, regression or security evidence.</span>
4. <strong>Do we route review effort by risk?</strong><span>Equal review for every change wastes attention where it matters least.</span>
5. <strong>Can we tell which changes were AI-assisted, and trace an incident back to them?</strong><span>Traceability is how you learn, not how you blame.</span>
6. <strong>Do we have a baseline for lead time, change failure rate and rework?</strong><span>Without one, any claim of improvement is a guess.</span>

</div>

If questions 2 and 6 have no answer yet, invest in the delivery system before you invest in more generation.

## Growth Depends on the Whole Tree

<p class="slide-kicker">Conclusion</p>

![A balanced green tree with a full canopy, spreading branches, a trunk and deep roots. Labels on the right: leaves, teams can absorb and govern the change; branches, verification scales with generation; trunk, AI creation, still growing; roots, power, chips and capital that keep up. A note says the goal is not equal size but enough capacity in each layer for the demand the trunk creates.](./images/bottleneck-tree-balanced.svg "Compare with slide 3 of Part 1. The trunk did not shrink; the rest of the tree caught up.")

1. The trunk, AI creation, is growing fastest. You can't understand the tree by looking only at its fastest-growing part.
2. In the wider industry, the roots are physical: power, grids, memory chips and capital.
3. In software, the branches are where pressure is building: **verification, testing, security, integration and governance.**
4. The answer is not to generate less. It is to strengthen the parts of the system that turn output into dependable results.

<p class="pull-question">The next stage of AI progress depends not only on how fast we can create, but on how reliably the whole system can verify, integrate and turn that output into value.</p>

<div class="callout">

**Part 2 of 2.** ← [Back to Part 1: Why Software Development Is Facing a Verification Gap](/blog/the-new-bottlenecks-of-ai/)

</div>

### Sources

Sources cited in this part. The figures recapped from Part 1 are sourced at the end of [Part 1](/blog/the-new-bottlenecks-of-ai/). Survey figures are self-reported and come from different populations; they are not comparable with each other. Last checked October 25, 2026.

- International Energy Agency, [*Powering Artificial Intelligence: Strategies for integrating data centres into electricity systems*](https://www.iea.org/reports/powering-artificial-intelligence/executive-summary), 2026. Source of the industry-level fixes on slide 3.
- Black Duck with UserEvidence, [*The State of AI-Powered Software Development*](https://www.blackduck.com/resources/analyst-reports/state-of-ai-powered-software-development.html), survey of 831 respondents, March 2026, released June 2026. Vendor-sponsored.
- Qodo, [*2026 State of AI Code Quality*](https://www.qodo.ai/state-of-ai-code-quality-report/), research by Censuswide, August 2026, released September 2026. Vendor-published.
- N. Ford, R. Parsons and P. Kua, *Building Evolutionary Architectures* (O'Reilly, 2017). Source of "fitness functions": automated checks that an architecture keeps the properties it was designed for, as used on slide 6.
- E. M. Goldratt and J. Cox, *The Goal: A Process of Ongoing Improvement* (North River Press, 1984). The origin of the Theory of Constraints, whose five focusing steps slide 2 adapts.
- L. Gullstrand Heander, A. Sergeyuk, I. Zakharov, E. Söderberg, N. Mukhortov, [*Trust-Calibrated Code Review: A Participatory Design Study of Review Workflows for LLM-Generated Multi-File Changes*](https://doi.org/10.4230/LIPIcs.ESEM.2026.89), ESEM 2026, LIPIcs vol. 394 ([preprint](https://arxiv.org/abs/2606.01969)). Described in JetBrains Research's [Our Framework for Reviewing AI-Generated Code](https://blog.jetbrains.com/research/2026/10/review-ai-generated/), October 2026.
