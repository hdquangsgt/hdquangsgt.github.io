---
title: 'The New Bottlenecks of AI: Why Software Development Is Facing a Verification Gap'
description: 'Part 1 of 2. A slide-based look at how AI shifts bottlenecks instead of removing them: from power and chips at the roots of the AI ecosystem to review, testing and security in software delivery.'
pubDate: 2026-10-25T09:00:00+07:00
updatedDate: 2026-10-26T08:00:00+07:00
category: Software Engineering
tags: [coding-agents, software-delivery, security]
featured: false
draft: false
slides: true
---

## The New Bottlenecks of AI

<p class="slide-kicker">The ecosystem</p>

**When building faster is no longer enough.**

AI keeps making it cheaper to produce text, code and whole products. The rest of the system doesn't automatically grow at the same rate. This two-part series follows one idea: **when one part of a system speeds up, the bottleneck usually moves rather than disappears.** This part, **the problem**, starts with the AI industry as a whole and spends most of its time on software development. There, code generation is accelerating while the work of proving that code is safe and correct is much harder to scale. [Part 2, the solutions](/blog/the-new-bottlenecks-of-ai-part-2/), turns to what teams can do to ease these bottlenecks and to the developers who do it, then tests those ideas with a simulation and working tools you can run.

![A wide container on the left holds many small green boxes labeled AI-generated changes. It narrows sharply into an amber neck labeled verify, integrate, adopt, with a note that the narrowest stage sets the pace. On the right, three check marks are labeled dependable outcomes.](./images/bottleneck-cover.svg "Generation widens; the neck does not widen by itself. A conceptual picture, not a measurement.")

<div class="callout article-only">

**Part 1 of 2: the problem.** [Part 2: Closing the Verification Gap](/blog/the-new-bottlenecks-of-ai-part-2/) covers the solutions.

**How to read this article.** Claims carry labels. <span class="label documented">Documented</span> means stated in the report linked beside it, with its sample and publisher given. <span class="label opinion">Opinion</span> is my interpretation. <span class="label proposal">Proposal</span> is a practice I recommend, not an established standard. <span class="label illustrative">Illustrative</span> marks invented numbers and examples used only to explain an idea.

Most of the software evidence comes from **industry surveys published by companies that sell developer or code-quality tools**. They report what respondents say, not measured outcomes. They use different populations and question wording, so I never add or average their percentages. The tree metaphor is a way of thinking, not an empirical model.

**Last verified: October 25, 2026.** The IEA figures were checked word for word against the report PDFs. The survey figures were checked against each publisher's report page or press release. The JetBrains Research blog post could not be loaded, so slide 12 relies on the peer-reviewed paper it describes.

</div>

## The Paradox of AI Progress

<p class="slide-kicker">The ecosystem</p>

Models now draft text, code, designs and multi-file changes faster than ever. Yet **output is not the same as dependable, affordable, end-to-end value.** Before generated output becomes value, it has to target the right problem, be verified, fit into real systems, run in production and be adopted by people who change how they work.

![Left, a green column of things AI makes cheaper: text, code, designs, multi-file changes and automated actions. Middle, an amber column of gates that still decide value: context, verification, integration, operation and adoption, each with a short description. Right, a green box labeled end-to-end value: reliable, affordable, actually used.](./images/bottleneck-output-vs-outcome.svg "The left column grows with every model release. The middle column grows with people, tooling and process.")

<div class="takeaway">

If AI keeps getting more capable, the next limit on growth is likely to be in the middle column, not the left.

</div>

## A Tree Is a Useful Way to See the AI Ecosystem

<p class="slide-kicker">The ecosystem</p>

- **Roots:** power, grid connections, chips and memory, data centres and capital.
- **Trunk:** foundation models, coding assistants, agents and AI-built software. This is where creation happens.
- **Branches:** integration, testing, security, data engineering, evaluation and operations. These connect products to real work.
- **Leaves:** organizations and people, who turn products into outcomes when they have the skills, data, trust and budget.

![A stylized tree. A small canopy of three amber leaves sits on short amber branches above an oversized green trunk labeled AI products and code. Shallow amber roots spread below a dashed ground line. Labels on the right: leaves are organizations and users; branches are complementary capabilities; trunk is AI products and product creation, growing fastest; roots are infrastructure and resources.](./images/bottleneck-ecosystem-tree.svg "Green is the layer AI is accelerating. Amber marks the layers that have to grow enough to support it.")

<div class="callout illustrative">

<span class="label illustrative">Illustrative</span> An AI coding tool can draft a change in minutes. Shipping it safely still takes system context, tests, review, security checks, deployment controls and monitoring. One layer moved fast; the change still has to pass through all the others.

</div>

<div class="callout opinion">

<span class="label opinion">Opinion</span> The layers overlap, and IT itself appears in several of them. Use the metaphor to reason about dependencies, not to sort companies into boxes.

</div>

## When the Trunk Grows Faster Than the Rest of the Tree

<p class="slide-kicker">The ecosystem</p>

Cheaper creation raises the *volume* of products, features and code changes. That volume lands on layers whose capacity grows at a different pace. Infrastructure is limited by power, chips, capital and construction lead times. Supporting work is limited by people, tooling and standards. Adoption is limited by skills, workflows and governance.

![Two horizontal bar panels with four layers each: infrastructure, creation, verification and adoption. Before: creation is 3, the shortest bar, so system throughput is about 3. After AI triples creation to 9, verification at 3.5 becomes the shortest bar, and system throughput is only about 3.5. A dashed amber line marks the shortest bar in each panel.](./images/bottleneck-uneven-capacity.svg "Illustrative capacities. Tripling creation raised throughput only from 3 to 3.5, and moved the constraint.")

<div class="takeaway">

Growth itself is not the problem. The problem is **uneven rates of capacity growth**: the whole system moves at the pace of its narrowest relevant layer.

</div>

## The Roots Are Physical, and They Grow Slowly

<p class="slide-kicker">The ecosystem</p>

The AI boom runs on power plants, transmission lines, memory chips and concrete. Each of these has lead times measured in years, not release cycles.

![A wide green box labeled AI capacity that can actually be deployed sits above a dashed ground line. Five amber root boxes hang below it. Capital: over 400 billion dollars of big-tech capex in 2025, with 75 percent more expected in 2026. Chips and memory: a high-bandwidth memory shortage expected to last to the end of 2027 or later. Electricity: data-centre demand roughly doubling from 485 terawatt-hours in 2025 to about 950 in 2030. Grid: about 20 percent of planned data centres at risk of delay. Lead times: 4 to 8 years to build transmission lines in advanced economies.](./images/bottleneck-roots-constraints.svg "Five roots, five IEA figures. All are estimates or projections tied to the date of each report.")

<div class="callout documented">

<span class="label documented">Documented</span> The IEA's April 2026 *Key Questions on Energy and AI* says: "The speed of the AI revolution is increasingly contrasting with the speed of the physical, social and economic systems that underpin it." It reports that bottlenecks in energy supply chains and advanced chip manufacturing "have tightened". It also expects a shortage of high-bandwidth memory "to persist through at least the end of 2027" ([IEA, 2026](https://www.iea.org/reports/key-questions-on-energy-and-ai/executive-summary)). The IEA's 2026 *Powering Artificial Intelligence* report describes the investment boom as "straining local grids and stretching the supply chains for key electrical equipment" ([IEA, 2026](https://www.iea.org/reports/powering-artificial-intelligence/executive-summary)).

</div>

Global averages understate the problem. Data centres used around 1.5% of the world's electricity in 2024, or 415 TWh ([IEA *Energy and AI*, 2025](https://www.iea.org/reports/energy-and-ai/executive-summary)). That is a modest share globally, but demand is concentrated where grids and permits are already tight. Communities are also pushing back against new projects, which adds a social root to the physical ones.

## The Bottleneck Moves Rather Than Disappearing

<p class="slide-kicker">The ecosystem</p>

> A bottleneck is not necessarily eliminated when one part of a system improves. It may shift to the next part whose capacity cannot keep pace with the demand that improvement creates.

![Three frames of a four-stage pipeline: write code, review, test and secure, release. Bar height shows capacity, and the narrowest stage is amber and labeled binding constraint. Frame 1, before AI coding: writing code is the constraint. Frame 2, AI speeds up writing: writing becomes a tall green bar and review becomes the constraint. Frame 3, review gets tooling: review recovers and test and secure becomes the constraint.](./images/bottleneck-moves.svg "Conceptual. Frame 3 is one possible next step, not a forecast.")

- **Local progress:** one task or layer gets faster or more capable.
- **System progress:** the whole workflow delivers more reliable value, end to end.

More compute enables more AI use, but puts more pressure on power and budgets. Faster generation shortens implementation, but adds more code to review. This pattern shows up across the AI ecosystem. It is most tangible in software development, where AI speeds up producing code while the processes that establish whether the code is safe and correct stay hard to scale.

## AI Has Changed the Economics of Writing Code

<p class="slide-kicker">Software development</p>

Coding assistants and agents now help generate code, debug, write tests and documentation, and make multi-file changes. Many teams report time savings, and it has become much easier to start, and often to finish, an implementation task.

![Seven stages in a row: clarify, implement, test, review, secure, deploy and maintain. Implement is green, with a bracket above it reading where AI acts most directly. A wide amber bracket under all seven stages reads: where it works becomes it is safe to ship and keep.](./images/bottleneck-sdlc-stages.svg "Implementation is one stage of seven. Delivery is decided by all of them together.")

<div class="callout opinion">

<span class="label opinion">Opinion</span> Software is not "solved", and AI does not always make developers more productive. Results depend on the task, the codebase, the team's practices and the strength of its controls. What has clearly changed is the cost of producing a change. The cost of trusting one has changed much less.

</div>

## More Output, and More Friction Downstream

<p class="slide-kicker">Software development</p>

The same survey that reports large productivity gains also reports where the work piled up.

![Three stat tiles on the left: 92 percent report improved productivity and release velocity; 90 percent encounter issues with AI-generated code; 30 percent have full governance for AI coding assistants. On the right, a bar chart of reported bottlenecks: manual review 52 percent, security testing 51 percent, code rework 48 percent and prompt iteration 41 percent. The first three bars are amber, marking verification work.](./images/bottleneck-blackduck-survey.svg "One survey, one population. Bottleneck percentages are shares of respondents with multiple answers allowed.")

<div class="callout documented">

<span class="label documented">Documented</span> In a March 2026 survey of 831 engineers and DevOps professionals, respondents reported reclaiming eight hours a week on average. 53% had grown total code volume by more than 25%, and 64% are concerned about AI introducing security defects ([Black Duck, 2026](https://www.blackduck.com/resources/analyst-reports/state-of-ai-powered-software-development.html)). Black Duck sells security tools, and about half of the respondents are senior leaders. Read these figures as reported perception, not measured cause.

</div>

<div class="takeaway">

Productivity went up. Review, security testing and rework became the most reported bottlenecks.

</div>

## Verification Does Not Speed Up on Its Own

<p class="slide-kicker">Software development</p>

A reviewer has to understand what changed, why, and how it interacts with the rest of the system. That gets harder when the change spans many files and the reviewer did not see the reasoning that produced it. Generation got faster; understanding did not.

![A pipeline from intent to generate, which is green and AI-accelerated, then a queue of waiting changes, then three amber stages, review, test and secure, under a bracket reading verification capacity may not grow at the same rate, and finally ship. A dashed arrow loops from test back to generate, labeled rework when a check fails. Two lines below contrast local progress, the time to write a change, with system progress, the time from intent to a safe release including queues and rework.](./images/bottleneck-verification-gap.svg "Changes queue in front of the stages that establish trust, and failed checks send work back.")

<div class="callout documented">

<span class="label documented">Documented</span> In JetBrains' *State of CI/CD in 2026*, 37% of respondents say the volume of AI-generated changes slows down reviews. 36% find it difficult to assess whether those changes are reliable. Smaller groups report unpredictable AI costs, difficulty tracking which changes AI made, and difficulty debugging issues AI introduced ([JetBrains, 2026](https://www.jetbrains.com/pages/state-of-cicd2026/)). The report's chart shows slightly different figures (36% and 35%); I quote the report text.

</div>

## "It Passes" Is Not "It Is Correct"

<p class="slide-kicker">Software development</p>

Verification is not one check. Each rung below asks a different question and needs different evidence, and the higher rungs are harder to automate.

![A five-rung ladder, bottom to top. Build, easy to automate: does it compile, type-check and lint, checked by CI, a type checker and a linter. Functional, needs a clear spec: does it do what was asked, checked by acceptance tests. Regression safety, needs coverage: does existing behavior still hold, checked by regression and integration tests. Security, tools plus judgment: any new vulnerability or unsafe access, checked by static analysis, dependency and secret scans and threat modeling. Maintainability, mostly judgment: can the team run and change it, checked by design review and ownership. An arrow on the left points up, labeled harder to automate.](./images/bottleneck-correctness-ladder.svg "Generated code tends to clear the bottom rung easily. The rungs above it are where review time goes.")

<div class="callout illustrative">

<span class="label illustrative">Illustrative</span> Code can compile and pass its tests while still breaking a requirement, mishandling an edge case or changing behavior that nobody covered. AI-generated tests sit on the same ladder. A passing test proves only what it checks, and **more tests are not proof of better tests.**

</div>

## Security and Regressions Raise the Cost of Trust

<p class="slide-kicker">Software development</p>

AI-generated code can contain the same defects as any other code. It doesn't need to be *worse* to cause a problem: more changes, arriving faster, mean more verification unless controls scale too.

![Three separate survey panels. Sonar, 1,100-plus developers, January 2026: 96 percent do not fully trust AI-generated code, 48 percent always verify it before committing, and 38 percent say reviewing AI code takes more effort. JetBrains State of CI/CD 2026: 37 percent say the volume of AI changes slows reviews, and 36 percent find it hard to assess whether AI changes are reliable. Qodo, 300 U.S. engineering leaders: 3.7 percent say existing processes are sufficient as agents take on more work. A note says not to add or average across panels.](./images/bottleneck-trust-gap.svg "The gap between not trusting AI code (96%) and always verifying it (48%) is the gap this deck is about.")

<div class="callout documented">

<span class="label documented">Documented</span> Sonar's respondents estimate that AI writes 42% of their committed code and expect that share to reach 65% by 2027. Both figures are self-reported ([Sonar, 2026](https://www.sonarsource.com/blog/state-of-code-developer-survey-report-the-current-reality-of-ai-coding/)). In Qodo's survey, run by Censuswide in August 2026, both developers and engineering leaders ranked reviewing and validating AI code as their top delivery bottleneck. It was the top choice of about a quarter of each group ([Qodo, 2026](https://www.qodo.ai/state-of-ai-code-quality-report/)). Qodo's "89% had an AI-related incident" figure is left out because the report doesn't define "incident".

</div>

## Agent-Sized Changes Need a Different Kind of Review

<p class="slide-kicker">Software development</p>

A line-by-line diff view works for a small human commit. It scales poorly to an agent's change across many files, where every line is presented with the same apparent confidence and there is no author to ask.

![Three panels left to right. 1, overview: what changed and why, against the original intent, shown as a grid of eight file boxes, 12 files and 640 lines, illustrative. 2, file-level risk: files ranked before reading, with auth session high, a database migration high, an orders API medium, a button component low and a README low. 3, snippet review: line by line only where the risk concentrates, with two highlighted lines labeled token refresh path.](./images/bottleneck-review-levels.svg "Zoom from the whole change to the risky lines, instead of reading every line with equal attention.")

<div class="callout documented">

<span class="label documented">Documented</span> A JetBrains Research and Lund University study, published at ESEM 2026, frames review of LLM-generated multi-file changes as *trust calibration*: "the capacity to allocate review effort proportionate to segment-level risk". It notes that such a change set "is typically larger and spans more files than a human-authored commit". From a participatory design study with 17 practitioners and a survey of 43, the authors propose an overview → file-level risk → snippet-level workflow ([Gullstrand Heander et al., 2026](https://doi.org/10.4230/LIPIcs.ESEM.2026.89)). It is a proposal backed by practitioner feedback, not a measured productivity result.

</div>

## The Bottleneck Spreads Across the Lifecycle

<p class="slide-kicker">Software development</p>

| Stage | What AI changes | What still limits flow |
| --- | --- | --- |
| Requirements and context | Faster drafting of specs and plans | Ambiguous intent, undocumented behavior, missing acceptance criteria. A better prompt cannot supply missing product knowledge. |
| Implementation | Much less effort per change | More changes, larger changes, arriving faster |
| Testing and QA | Tests are cheap to generate | Coverage of critical behavior, edge cases and integrations. Generated tests need review too. |
| Code review | Summaries and automated pre-review | Human attention. Long queues invite superficial approval. |
| Security and compliance | Scanners run on every change | Permissions, secrets, dependencies and regulation need risk-based judgment |
| Deployment and operations | Faster to prepare a release | Rollout controls, observability, incident response and rollback |
| Maintenance | Faster to explain unfamiliar code | Someone must understand and own the result. Rework can cancel early gains. |

<div class="takeaway">

The constraint shifts from **producing code** to **managing the flow of changes through a reliable delivery system**.

</div>

## Faster Coding, Smaller End-to-End Gain

<p class="slide-kicker">Software development</p>

Coding time is only one segment of lead time. If review, testing and security stay manual or understaffed, a big cut in coding time becomes a much smaller cut in delivery time.

![Two stacked bars of days for one feature. Before AI: clarify 2, code 5, queue 2, review 1, test and secure 2, deploy 1, a total of 13 days. With AI: clarify 2, code 1.5, queue 3, review 1.5, test and secure 2, rework 0.5, deploy 1, a total of 11.5 days. The title reads: coding got 70 percent faster, the release got about 12 percent faster.](./images/bottleneck-lead-time.svg "Illustrative numbers for one feature, not data. Your segments will differ, which is why you measure them.")

<div class="callout illustrative">

<span class="label illustrative">Illustrative</span> In this example, coding drops from 5 days to 1.5. Lead time drops only from 13 days to 11.5, because changes wait longer for review, review takes longer on bigger changes, and some rework appears. With stronger verification capacity, the same coding gain could pass through almost entirely. This is about where the time goes, not a prediction that AI makes delivery slower.

</div>

## AI Amplifies the System It Lands In

<p class="slide-kicker">Software development</p>

![Two input boxes feed a green triangle labeled AI. Strong foundations, such as small batches, fast reliable tests, clear goals and a good internal platform, come out as strengths magnified: more throughput that holds up. Weak foundations, such as large batches, flaky tests, unclear priorities and overloaded manual gates, come out as dysfunction magnified: more change than the system can absorb safely.](./images/bottleneck-amplifier.svg "The same tool, two different systems, two different results. Example foundations are illustrative.")

<div class="callout documented">

<span class="label documented">Documented</span> DORA's 2025 research, drawing on nearly 5,000 technology professionals and more than 100 hours of qualitative data, concludes: "AI's primary role in software development is that of an amplifier. It magnifies the strengths of high-performing organizations and the dysfunctions of struggling ones." 90% of respondents report using AI at work. AI adoption shows a positive relationship with software delivery throughput and a continued negative relationship with delivery stability ([DORA, 2025](https://research.google/pubs/dora-2025-state-of-ai-assisted-software-development-report/)). These are relationships, not proof of cause.

</div>

Black Duck's survey points the same way. Teams with full governance were 55% more likely to report a major efficiency improvement, but only 30% had it.

## Measure the Pipeline, Not the Typing

<p class="slide-kicker">Software development</p>

Lines of code and the number of AI-generated pull requests measure activity. To know whether AI is improving delivery, measure the whole flow, before and after.

![A dashboard template marked template, no data, with eight empty tiles in four groups. Flow: lead time from approved requirement to safe release, and review queue time. Quality: change failure rate and defect escape rate. Effort: rework effort and test effectiveness. Risk and cost: security findings per release and cost per feature, end to end.](./images/bottleneck-metrics.svg "A template, not results. Every value is a dash because no measurement is reported here.")

<div class="callout proposal">

<span class="label proposal">Proposal</span> Also track how much developer time goes to useful engineering versus correcting avoidable errors. Take a baseline before expanding AI use. A worsening metric is a signal to investigate, not a verdict on AI. None of these numbers is guaranteed to move in either direction.

</div>


## The Gap, in Four Points

<p class="slide-kicker">Conclusion</p>

1. **The trunk is growing fastest.** AI keeps making creation cheaper, from text and designs to multi-file code changes. You can't understand the tree by looking only at its fastest-growing part.
2. **The roots are physical.** Across the industry, power, grids, memory chips and capital set limits measured in years, not release cycles.
3. **In software, the pressure lands on the branches.** Review, testing, security and integration don't speed up on their own. Generated changes queue in front of them, and a large cut in coding time becomes a much smaller cut in delivery time.
4. **AI amplifies the system it lands in.** Strong delivery systems turn faster generation into more throughput that holds up. Weak ones turn it into more change than they can absorb safely.

<p class="pull-question">If generating code is no longer the constraint, what does it take to verify, integrate and ship it at the same pace?</p>

<div class="callout">

**Next: Part 2 of 2.** [The New Bottlenecks of AI: Closing the Verification Gap](/blog/the-new-bottlenecks-of-ai-part-2/) takes up that question. It covers how to work a constraint that keeps moving, the levers for each bottleneck, what developers own when AI writes more of the code, and a simulation and working tools that put those ideas to the test.

</div>

### Sources

Survey figures are self-reported and come from different populations; they are not comparable with each other. Last checked October 25, 2026.

- International Energy Agency, [*Key Questions on Energy and AI*](https://www.iea.org/reports/key-questions-on-energy-and-ai/executive-summary), World Energy Outlook Special Report, April 2026. Source of the 2025 capex, HBM shortage and 485 → 950 TWh projection.
- International Energy Agency, [*Powering Artificial Intelligence: Strategies for integrating data centres into electricity systems*](https://www.iea.org/reports/powering-artificial-intelligence/executive-summary), 2026. Source of the grid and equipment strain.
- International Energy Agency, [*Energy and AI*](https://www.iea.org/reports/energy-and-ai/executive-summary), April 2025. Source of the 2024 baseline of 415 TWh, the ~20% of projects at risk of delay and the 4–8 year transmission lead times.
- Black Duck with UserEvidence, [*The State of AI-Powered Software Development*](https://www.blackduck.com/resources/analyst-reports/state-of-ai-powered-software-development.html), survey of 831 respondents, March 2026, released June 2026. Vendor-sponsored.
- JetBrains, [*The State of CI/CD in 2026*](https://www.jetbrains.com/pages/state-of-cicd2026/), October 2026.
- Qodo, [*2026 State of AI Code Quality*](https://www.qodo.ai/state-of-ai-code-quality-report/), research by Censuswide, August 2026, released September 2026. Vendor-published.
- Google Cloud / DORA, [*2025 State of AI-assisted Software Development*](https://research.google/pubs/dora-2025-state-of-ai-assisted-software-development-report/), September 2025.
- Sonar, [*State of Code Developer Survey report: The current reality of AI coding*](https://www.sonarsource.com/blog/state-of-code-developer-survey-report-the-current-reality-of-ai-coding/), January 2026. Vendor-published.
- L. Gullstrand Heander, A. Sergeyuk, I. Zakharov, E. Söderberg, N. Mukhortov, [*Trust-Calibrated Code Review: A Participatory Design Study of Review Workflows for LLM-Generated Multi-File Changes*](https://doi.org/10.4230/LIPIcs.ESEM.2026.89), ESEM 2026, LIPIcs vol. 394 ([preprint](https://arxiv.org/abs/2606.01969)). Described in JetBrains Research's [Our Framework for Reviewing AI-Generated Code](https://blog.jetbrains.com/research/2026/10/review-ai-generated/), October 2026.
