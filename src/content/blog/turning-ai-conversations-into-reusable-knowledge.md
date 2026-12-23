---
title: 'Turning AI Conversations into Reusable Technical Knowledge'
description: 'We solve problems with AI every day, then lose the reasoning when the chat window closes. Why Daily Meeting notes cannot fill a Knowledge Base, why AI conversations might, and a plan for a tool that turns them into reviewed, searchable knowledge.'
pubDate: 2026-10-23
category: AI Agents
tags: [llm, coding-agents]
featured: false
draft: false
---

<div class="callout">

**How to read this article.** It starts from a proposal written inside a development team and follows one real task, **IMC-7087**, from a one-line status update to a reusable piece of knowledge. Claims carry labels:

- <span class="label opinion">Opinion</span>: my judgment, based on how our team works.
- <span class="label proposal">Proposal</span>: something I recommend building. **The tool described here does not exist yet.** Nothing in this article was measured.
- <span class="label illustrative">Illustrative</span>: an example or scenario made up to explain an idea.

The original notes for IMC-7087 refer to "configuration A", "test case X" and "condition Y". I keep those placeholders instead of inventing names.

</div>

## 1. The hidden knowledge in our daily AI conversations

A developer on our team picks up **IMC-7087**. The ticket asks for a new map layer: 保安林 (protection forest). It is not obvious where to start, so the developer opens an AI assistant and starts talking.

Over the next hours the conversation does real work. The developer explains the requirement and how they read it. Together with the AI they notice that the project already has a similar layer, 自然公園地区 (natural park area), and decide to follow its pattern. They look for where layers are registered. They establish that configuration A needs a change and the database does not. They implement the layer. Test case X fails because of condition Y. They fix the condition, run the tests again, and everything passes. The ticket closes.

<div class="callout illustrative">

<span class="label illustrative">Illustrative</span> A few weeks later, a teammate gets a ticket for another layer. They open a fresh AI chat. The AI knows nothing about IMC-7087, so the two of them start from zero: what is a layer in this project, where is it registered, does it need a migration? They will probably rediscover the 自然公園地区 pattern. They may also hit condition Y again, and spend an afternoon on a failure that was already understood.

</div>

Nobody did anything wrong. The first developer solved the problem. The second developer did the sensible thing and asked for help. The knowledge simply never left the first chat window.

That raises three questions this article tries to answer:

- If AI has already helped us solve a problem, why do we solve it again?
- What happens to the technical knowledge created inside these conversations?
- Can we turn those conversations into knowledge that other developers, and other AI sessions, can reuse?

The central idea is simple. **An AI conversation is not just a list of questions and answers.** A good one holds the context of a problem, the investigation, the decisions, the experiments that failed and the solution that worked. Today, most of that is thrown away when the tab closes.

## 2. What is a Knowledge Base, and why does AI need one?

### 2.1 What is a Knowledge Base?

A Knowledge Base is an organized collection of information that can be searched, retrieved and reused to answer questions or solve problems.

In a software project it might hold:

- the architecture and how components relate to each other;
- business requirements and the technical decisions made because of them;
- known issues and their root causes;
- solutions that have been tried and verified;
- coding conventions and implementation patterns;
- configuration and deployment procedures;
- lessons learned from earlier tasks.

A Knowledge Base is not a folder of documents. A shared drive with three hundred files is a storage location. It becomes a Knowledge Base when the right piece of information can be **found at the moment someone needs it**, and when the reader can tell whether it is still true.

For IMC-7087, the useful entry is not "the IMC-7087 chat log". It is something closer to: *"To add a layer, follow the 自然公園地区 pattern; register it in configuration A; no database change is needed; watch out for condition Y in test case X."*

### 2.2 Why does AI need one?

Modern AI assistants know a lot about programming in general: languages, frameworks, common patterns, typical bugs. What they do not know, unless someone tells them, is anything specific to *your* project:

- how the project is structured;
- why a component was built the way it was;
- which technical decisions the team has already made;
- which solutions have been tested and verified;
- which problems the team has already run into.

Ask a capable assistant "how do I add a layer?" with no project context and you get one of three outcomes. It investigates the codebase from scratch, which costs time. It works from whatever partial context you remembered to paste in. Or it suggests a reasonable-looking approach that does not match how this project actually registers layers.

### 2.3 Intelligence is not the same as context

It is tempting to think a smarter model will make this problem go away. <span class="label opinion">Opinion</span> It will not, because reasoning ability and access to project knowledge are different things. A senior engineer who joins your team today is still slower than a junior who has been on the project for a year, for exactly this reason.

A well-kept Knowledge Base gives the AI useful context, points it at previous solutions, and saves it from repeating investigations. It does **not** guarantee correct answers. The result is only as good as the knowledge behind it: whether it is accurate, relevant, up to date, and actually retrieved when it matters. A stale entry that says "no database change needed" after someone added a layer table would mislead the AI with great confidence.

## 3. The problem: we keep solving the same problems

### 3.1 Repeated problem-solving

Developers regularly investigate issues that they, or a teammate, have already investigated and solved. When the earlier investigation is hard to find, the team pays for it twice. The second developer in Chapter 1 is not slow; they are just missing the first developer's notes.

### 3.2 Technical knowledge is scattered

Even when the knowledge exists, it is spread across:

- AI conversations;
- source code and code reviews;
- issue trackers;
- project documentation;
- team discussions;
- individual developers' memories.

For IMC-7087, the ticket says *what* was needed, the commit shows *what changed*, and the code review may say *whether it looked right*. The *why* (why 自然公園地区 was the right model, why the database was left alone, what condition Y was about) lives only in the conversation and in one person's head.

### 3.3 Project knowledge is hard to preserve

Implementation details and technical decisions are often under-documented. That hurts most when a new developer joins, when someone maintains an old part of the system, or when responsibility moves from one person to another. The knowledge leaves with the context switch.

### 3.4 Knowledge gaps stay invisible

Suppose three developers, in three separate chats, ask some version of "where is layer configuration registered?" Each of them gets an answer and moves on. No one notices that the same question was asked three times.

<span class="label opinion">Opinion</span> A repeated question is a signal. It is no longer one person's problem; it is a gap in the team's shared knowledge, and probably in its documentation. A knowledge extraction system that groups similar questions could surface these gaps, so the team writes the missing page once instead of answering the same question forever.

## 4. The limitations of Daily Meeting data

Our team already collects data from **Daily Meetings** to build a Knowledge Base for AI. After using it for a while, the honest assessment is that it has not helped much with day-to-day development work.

That is not because the meetings are run badly. It is because of what a Daily Meeting is for. It is designed to:

- update status;
- share what each person is working on;
- report blockers;
- keep the team in sync.

It was never designed to record technical knowledge or the process of solving a problem. Here is what the Daily Meeting record for our case study looks like:

```text
IMC-7087
Layer: 保安林

Status:
Implementation in progress.
```

This tells the team who is working on what. It does not say:

- what the requirement actually means;
- how the existing implementation works;
- what the developer investigated;
- which solutions they tried;
- why some approaches failed;
- what the final solution was;
- how the solution was verified.

Put that record in a Knowledge Base and ask the AI "how do I add a layer?" There is nothing useful to retrieve.

> **Status is not the same as knowledge.**

This is not an argument for dropping Daily Meeting data. It does its job, which is communication. The point is narrower: a source built for coordination is not the right source for a *technical* Knowledge Base, and it should be complemented by sources that capture problem-solving in detail.

## 5. AI conversation logs as a source of technical knowledge

### 5.1 How software development has changed

The way our development team works has shifted from *person → person* to *person → AI → solution*. AI assistants and agents now take part in almost every step:

- analyzing requirements;
- reading and understanding code;
- planning an implementation;
- debugging;
- testing;
- code review;
- verification.

So AI conversations are no longer isolated, one-off questions. They have become part of how the work actually gets done.

### 5.2 What can AI conversations capture?

When developers talk to an AI, they do not just ask a question. They give it enough context to be useful, and in doing so they write down their own thinking. In a Daily Meeting, a developer says: *"I'm working on task X."* In a chat with an AI, the same developer might write:

- "I read the requirement like this, but I'm not sure about this part."
- "I think the current implementation has a problem here."
- "I tried approach A and it didn't work."
- "If I change it like B, does that affect other components?"
- "Why was this code designed this way?"
- "I'm stuck on this part."

<span class="label opinion">Opinion</span> Developers may share more with an AI than they say to colleagues in a meeting. Partly because the AI needs the detail to help, and partly because there is no social cost to saying "I don't understand this yet."

A useful conversation can contain:

- the problem context;
- how the requirement was interpreted;
- the developer's assumptions and open questions;
- the technical investigation;
- hypotheses about the root cause;
- experiments, including failed ones;
- alternative solutions;
- technical decisions;
- the final solution and how it was verified.

There is also a timing difference. A conversation starts *when the problem appears*. Many problems never reach a meeting at all: they were too fresh to explain, too small to mention, or already solved before the next stand-up. They often do leave a trace in an AI chat.

| | Daily Meeting record | AI conversation |
| --- | --- | --- |
| Original purpose | Communication | Doing the work, solving problems |
| Typical content | Status, summarized progress | Context, reasoning, attempts |
| When it is created | Once a day | Throughout the work, when problems arise |
| Technical detail | Low | Often high |
| Failed attempts | Rarely mentioned | Often visible |
| Knowledge gaps | Hard to detect | Can show up as repeated questions |

In short: **a Daily Meeting records the summarized result. An AI conversation can record the process that produced it.**

Not every conversation is valuable. Plenty of chats are "rename this variable" or "write a regex for dates", and many contain wrong turns that were never resolved. The value comes from finding the useful parts and extracting them, not from keeping everything.

### 5.3 The IMC-7087 conversation

Here is the same task as seen in the developer's AI conversation, condensed from the original notes:

```text
This requirement asks us to add the 保安林 layer.

The project already has a 自然公園地区 layer.
The implementation looks similar.

I'm looking for where that layer is registered.
...
I found that configuration A needs to be updated,
but the database does not need to change.
...
I implemented it following the 自然公園地区 pattern.

Test case X failed because of condition Y.

Fixed the condition and verified again.

The solution passes.
```

![Two columns. On the left, the Daily Meeting record for IMC-7087 reads: IMC-7087, Layer 保安林, Status: implementation in progress. It answers who is working on what, but not what the requirement means, which pattern to follow, what was tried and failed, what the fix was, or how it was verified. On the right, the AI conversation for the same task shows seven steps: the requirement to add the 保安林 layer; a similar existing layer, 自然公園地区; finding where layers are registered; a change to configuration A with no database change; building on the existing pattern; test X failing on condition Y; and the fix, re-verified and passing.](./images/knowledge-status-vs-conversation.svg "The same task, two sources. The status record is accurate and almost empty of reusable knowledge.")

Look at what is in there that the status record lacks:

1. **A reusable pattern.** New layers can follow 自然公園地区.
2. **A location.** Where layers are registered.
3. **A scope decision.** Configuration changes, no database change.
4. **A trap.** Test case X fails under condition Y, and the fix for it.
5. **Verification.** The solution was tested and passed.

Each of those is something the next developer would otherwise have to rediscover. Chapter 7 shows how they become a structured entry.

### 5.4 From individual knowledge to team knowledge

If useful AI conversations were preserved systematically, a team could:

- reuse previous solutions;
- spend less time repeating investigations;
- onboard new developers faster;
- keep a record of why implementation decisions were made;
- notice recurring technical problems;
- see where the documentation has gaps.

<span class="label opinion">Opinion</span> AI conversation logs are a promising *additional* source. They do not replace documentation, the code, the issue tracker or Daily Meeting data. They fill a specific hole: the reasoning between the ticket and the commit.

## 6. How AI uses a Knowledge Base to solve problems

Storing knowledge is half of the job. The other half is getting the right piece of it in front of the AI at the right time.

A common architecture for this is **Retrieval-Augmented Generation**: before the AI answers, the system *retrieves* relevant documents from an external store and *adds* them to the AI's input, so the answer is *generated* with that context. In plain terms:

1. A developer asks a question.
2. The system searches the Knowledge Base.
3. The most relevant entries are retrieved.
4. Those entries are given to the AI as extra context.
5. The AI uses that context to answer.
6. The developer reviews the answer and verifies it.

<div class="callout illustrative">

<span class="label illustrative">Illustrative</span> Back to the teammate with the new layer ticket. They ask: *"How do I add a new layer to this project?"*

**Without the Knowledge Base,** the AI starts exploring: it searches the code for "layer", reads several files, guesses at the registration mechanism, and may or may not consider whether a migration is needed.

**With the Knowledge Base,** the search returns the IMC-7087 entry. The AI's answer can start from it: follow the 自然公園地区 pattern, register the layer in configuration A, no database change was needed last time, and check condition Y before running test case X. The teammate still checks that this applies to their layer. They just do not start from zero.

</div>

It helps to separate two processes that are easy to blur together:

- **Knowledge creation:** collecting raw material and turning it into useful, trustworthy entries.
- **Knowledge retrieval:** finding the right entries and handing them to the AI when someone asks a question.

![Two lanes joined by a Knowledge Base in the middle. The top lane, knowledge creation, runs once after the work is done: the IMC-7087 conversation is filtered to drop noise and mask secrets, a structured entry is extracted, and a person reviews and approves it before it enters the Knowledge Base. The bottom lane, knowledge retrieval, runs every time someone asks: a question such as how to add a layer triggers a search by words and meaning against the Knowledge Base, the top entries become context, the AI drafts a plan, and the developer verifies it.](./images/knowledge-creation-vs-retrieval.svg "Creation happens once per conversation; retrieval happens on every related question. The proposed tool focuses on the top lane.")

Most of the attention in AI tooling goes to retrieval: better search, better ranking, bigger context windows. <span class="label opinion">Opinion</span> For a team like ours, the bottleneck is creation. Retrieval cannot return knowledge that was never written down. The tool proposed in this article focuses on creation, and produces entries that any retrieval setup can use.

## 7. Building an automated knowledge extraction pipeline

<span class="label proposal">Proposal</span> This chapter describes the architecture I think the tool should have. None of it is built.

The pipeline:

```text
AI conversation sources
  → Data collection
  → Filtering and sanitization
  → Knowledge extraction
  → Validation and deduplication
  → Knowledge storage and indexing
  → Search and retrieval
```

![A vertical pipeline of seven stages, with notes on what happens to the IMC-7087 conversation at each one. Conversation sources: the developer chooses to share the chat, opt-in only. Data collection: the export is imported and split into messages, with the source reference recorded. Filtering and sanitization: small talk is dropped, secrets and hostnames are masked, personal remarks are removed. Knowledge extraction: a model drafts one structured entry covering the problem, pattern, failed test, fix and verification. Validation and deduplication: the entry is linked to the existing 自然公園地区 pattern and a person approves, edits or rejects it. Storage and indexing: the entry is saved with a link to the source and indexed for keyword and meaning-based search. Search and retrieval: it is found by the next question about adding a layer. A dashed maintenance loop sends the entry back to review when configuration A changes.](./images/knowledge-extraction-pipeline.svg "The extraction pipeline, following IMC-7087 through each stage. Purple marks the stage where a person decides.")

### 7.1 Data collection

There are three ways conversations could come in:

- **User-controlled exports.** The developer exports a conversation and uploads it.
- **Official integrations.** Application programming interfaces (APIs) or export features offered by the AI platform, where they exist.
- **Authorized automated ingestion** from data sources the team has approved.

Start with manual exports. They are cheap to build, they keep the developer in control, and they are enough to answer the only question that matters at the start: *is the extracted knowledge useful?* For IMC-7087, that means the developer exports one conversation and hands it to the tool.

### 7.2 Filtering and sanitization

Raw conversations should never go straight into a Knowledge Base. They contain things that are not knowledge (greetings, "thanks", abandoned tangents), things that are sensitive (an access token pasted into a stack trace, an internal hostname, customer data in a log excerpt), and things that are personal ("I'm stuck", "I don't get this requirement").

The filtering step should:

- remove content that is irrelevant to the technical problem;
- detect and mask secrets and other sensitive values;
- separate meaningful technical discussion from ordinary conversation.

In the IMC-7087 conversation, the steps that survive are the requirement, the reference layer, the registration location, the configuration finding, the failed test and the fix. "I'm stuck on this part" is useful while working and not useful as team knowledge, so it goes.

### 7.3 Knowledge extraction

An AI model reads the filtered conversation and drafts a structured entry. A practical schema:

| Field | What it holds |
| --- | --- |
| Title | A short, searchable description of the problem or pattern |
| Project / component | Where in the system this applies |
| Problem | What needed to be done or what went wrong |
| Technical context | Relevant parts of the system and constraints |
| Investigation | What was looked at, in order |
| Attempted solutions | What was tried, including what failed and why |
| Root cause | Only when it was actually established |
| Final solution | What was done in the end |
| Verification status | Verified, partially verified, or unverified, and how |
| Source reference | Link to the original conversation |
| Last updated | When the entry was created or last confirmed |

The draft entry for IMC-7087 might look like this:

```yaml
title: Adding a new layer (example: 保安林) by following the 自然公園地区 pattern
component: layers
problem: Add the 保安林 layer requested in IMC-7087.
context: >
  The project already has a 自然公園地区 layer with a similar implementation.
  Layers are registered in configuration A.
investigation:
  - Identified 自然公園地区 as the closest existing layer.
  - Located where layers are registered.
  - Determined that configuration A must change.
  - Determined that no database change is needed.  # stated by the developer
attempts:
  - action: Implemented the layer following the 自然公園地区 pattern.
    result: Test case X failed because of condition Y.
root_cause: Condition Y (details in the source conversation).
solution: Corrected condition Y and re-ran the tests.
verification:
  status: verified
  evidence: Test case X and the existing suite passed after the fix.
source: conversation export for IMC-7087
last_updated: 2026-10-23
```

<span class="label illustrative">Illustrative</span> This entry is written by hand to show the shape. It is not tool output.

The extraction prompt has one job beyond summarizing: **keep confirmed facts apart from everything else.** A conversation contains the AI's guesses, the developer's assumptions, approaches that were abandoned without being tested, and suggestions that were never tried. An entry that reports "the database does not need to change" as fact, when it was only a guess, does more harm than no entry at all. Each claim should carry where it came from and whether it was checked.

### 7.4 Validation and deduplication

An AI-generated summary is a draft, not a fact. Before an entry is shared, the system should:

- detect duplicates (if there is already an entry for 自然公園地区, the IMC-7087 entry should link to it, not repeat it);
- flag conflicts (one entry says "no database change", another says a migration was required);
- track whether each solution was verified;
- keep the source reference;
- notice entries that may be out of date;
- let a person **review, edit, approve or reject** each entry.

The author of the conversation is the best reviewer. They know what was actually verified and what was a passing thought. For IMC-7087, review takes a couple of minutes: confirm the steps, fix the component name, approve.

### 7.5 Knowledge storage and retrieval

Approved entries need to live somewhere searchable. The options range from a structured database, to plain full-text search, to semantic search (finding entries by meaning, so "add a map overlay" can match "add a layer"), to a combination. I do not want to choose a stack before the proof of concept shows what the entries and questions actually look like. A folder of reviewed Markdown files with full-text search may be enough to start.

### 7.6 Continuous maintenance

Knowledge goes stale. If configuration A is restructured next quarter, the IMC-7087 entry becomes wrong while still sounding confident. The system should support updates and version history, and should flag entries that may need revalidation, for example when the files an entry refers to have changed since it was last confirmed.

## 8. How can we collect AI conversations automatically?

Manual export is the right start, but it does not scale: people forget, and the conversations that get exported will be the ones someone remembered, not necessarily the useful ones. Three approaches are worth comparing.

**Option A: user-controlled export.** Developers export selected conversations and upload them. It is simple, easy to validate during a proof of concept, and gives users direct control over what they share. It takes manual effort, and collection will be incomplete and inconsistent.

**Option B: official platform integrations.** Where the AI platform supports it, use authorized APIs, webhooks or export features. Before building anything, check what the platform actually offers: authentication, permissions, which data is available, and the usage policy. Do not assume an API gives access to every conversation in an organization; many do not.

**Option C: an authorized proxy or gateway.** Our team already routes AI traffic through a shared proxy. If the architecture and our policies allow it, that could be a natural point to capture permitted conversations. It is also the option with the most unknowns. A proxy sees the requests that pass through it, which is not necessarily the complete conversation a developer experienced, and capturing traffic at a proxy is exactly where consent and scope must be explicit. This needs a technical investigation and explicit authorization before anyone writes code.

| | A. User export | B. Platform integration | C. Proxy / gateway |
| --- | --- | --- | --- |
| Effort to build | Low | Medium | Medium to high |
| Effort for developers | Every conversation | Low after setup | None after setup |
| Developer control | Full, per conversation | Per integration | Needs explicit opt-in design |
| Completeness | Low | Depends on platform | Depends on what the proxy sees |
| Main unknown | Will people bother? | What the platform exposes | Feasibility and policy |

For IMC-7087, all three paths end in the same place: one conversation, with its source reference, entering the filtering stage. The rest of the pipeline does not care how it arrived.

### Recommended roadmap

1. **Phase 1, proof of concept.** Developers upload selected conversation exports. Measure whether the extracted knowledge is useful.
2. **Phase 2, semi-automated processing.** Automate filtering, extraction, validation, review and storage. Collection stays manual.
3. **Phase 3, automated collection.** Connect approved sources and add scheduled or event-driven ingestion, where technically supported and authorized.
4. **Phase 4, continuous improvement.** Detect recurring problems, stale entries and knowledge gaps. Use feedback to improve extraction and retrieval.

Move to the next phase only when the previous one has shown value. If Phase 1 entries are not useful, automating their collection just produces more entries that are not useful.

## 9. Privacy, security and trust

This needs saying plainly. The goal is:

> **Extract knowledge from AI-assisted development.**

Not:

> **Monitor developers through their AI conversations.**

The difference is not just wording. AI conversations are candid: they show confusion, wrong guesses, and "I don't understand this yet." That candor is what makes them valuable, and it disappears the moment developers suspect the chat is being watched. A tool that feels like surveillance will not only be rejected, it will make the conversations worse.

The principles I would treat as non-negotiable:

- **Consent and opt-in.** Developers choose which conversations to contribute. Nothing is collected by default.
- **Data minimization.** Keep the extracted knowledge, not the raw transcript, unless there is a clear reason and agreement to keep more.
- **Secrets and sensitive data.** Detect and remove credentials, personal data and customer data before anything is stored.
- **Access control.** Entries are visible to the team or organization that owns the project, and to nobody else.
- **Traceability.** Every entry links back to its source, so claims can be checked and removed.
- **Retention and deletion.** Clear rules for how long things are kept, and a way for a contributor to withdraw a conversation and the entries derived from it.
- **Review before sharing.** Nothing enters the shared Knowledge Base without a person approving it.
- **Policy compliance.** Follow the AI platform's terms and the organization's rules on data handling.
- **No personal metrics.** Knowledge gap detection works on *questions*, aggregated across the team. It should never become "who asked the most basic questions this week."

Start with user-controlled exports and explicit approval. Introduce automated collection only after the team has seen what the tool produces and agrees with how it handles their data.

## 10. From idea to tool: making technical knowledge reusable

### 10.1 Where things stand

<div class="callout proposal">

<span class="label proposal">Proposal</span> The tool does not exist yet. There is no repository, no product name and no release. What exists is the proposal this article is based on, one well-understood example (IMC-7087), and the plan below. When there is code to try, I will link it here.

</div>

### 10.2 The plan for building it

The plan is shaped by one rule: **prove the extracted knowledge is useful before automating anything.** Each milestone ends with a check, and the next one only starts if the check passes.

| Milestone | What gets built | Done when |
| --- | --- | --- |
| **0. Seed set** | Collect a small set of opt-in conversation exports, IMC-7087 first. For each, a developer writes by hand the entry they *wish* they had found. | A handful of real conversations with hand-written target entries to compare against. |
| **1. Import** | Read the export formats the team's assistants actually produce and normalize them into one message format, keeping the source reference. | Every seed conversation imports without manual cleanup. |
| **2. Filter and sanitize** | Remove noise; detect and mask secrets and sensitive values; show the author what was removed. | No secret from the seed set survives; authors agree nothing important was dropped. |
| **3. Extract** | Prompt a model to fill the schema from Chapter 7, marking each claim as verified, stated, or assumed, with a pointer to the supporting message. | Drafts are close to the hand-written entries, and the model does not upgrade assumptions to facts. |
| **4. Review** | A minimal review step (a command-line flow or a small web page) to approve, edit or reject drafts. | Reviewing an entry like IMC-7087 takes minutes, not an hour. |
| **5. Store and search** | Save approved entries as files with full-text search. Add semantic search only if real questions fail to find relevant entries. | Real questions ("how do I add a layer?") return the right entry. |
| **6. Evaluate** | Run the measurements in 10.5 on real work for a few weeks. | Enough evidence to decide whether Phase 2 is worth building. |

Things that must be validated before or during this plan, because I do not know the answers yet:

- which conversation export formats our AI assistants actually support, and what they include (for example, whether tool calls and file contents are in the export);
- whether the shared proxy logs contain complete conversations, and whether policy allows using them;
- where approved entries should live (a repository next to the code is one candidate) and who owns them;
- how well a model separates confirmed facts from assumptions on our real conversations;
- how much review effort developers will accept before the tool feels like paperwork.

### 10.3 Introducing the tool

With that plan in mind, here is what the first version of the tool is meant to be: **a way to turn AI conversations into structured, searchable, reusable technical knowledge.** Its initial features follow the pipeline. Walked through with IMC-7087, this is how it should work once built:

1. **Conversation import.** The developer who finished IMC-7087 exports the chat and imports it.
2. **Intelligent filtering.** The tool drops the small talk, masks any credentials or internal addresses it finds, and shows the developer what it removed.
3. **Knowledge extraction.** It drafts an entry like the one in Chapter 7: the 自然公園地区 pattern, configuration A, no database change, condition Y in test case X, verified.
4. **Review and approval.** The developer corrects whatever the draft got wrong, confirms which claims were actually verified, and approves.
5. **Search and reuse.** Weeks later, the teammate's question about adding a layer finds the entry, and their AI session starts with it as context.
6. **Knowledge maintenance.** When configuration A is restructured, the entry is flagged for revalidation instead of quietly going stale.

### 10.4 What it is meant to change

<span class="label opinion">Opinion</span> These are the intended benefits, not observed ones.

For an **individual developer**, the tool is a way to keep their own solved problems. Most of us have searched our chat history for "that thing I fixed in March" and failed.

For a **team**, it turns one person's investigation into shared knowledge: fewer repeated investigations, faster onboarding, a record of why decisions were made, and a list of the questions that keep coming up, which is a to-do list for the documentation.

Keep the first version small and focused. Deeper integrations with AI platforms and automatic collection come later, if the small version earns them.

### 10.5 Measuring success

The number of conversations collected is not a success metric. A pile of unread entries is the same problem as a pile of unread chat logs. What matters is whether the knowledge gets used and can be trusted.

| Metric | What it tells you | How to measure it |
| --- | --- | --- |
| Acceptance rate | Is extraction good enough to be worth reviewing? | Share of drafts approved with no or minor edits |
| Retrieval relevance | Does search find the right entry for real questions? | Developers rate the top results for questions they actually asked |
| Repeated investigation | Are we solving the same problems less often? | Recurring issues where an existing entry was found and used |
| Time to resolve recurring issues | Does the entry save real time? | Compare with similar tasks done without the entry |
| Developer satisfaction | Is it worth the effort? | Short periodic survey of contributors and readers |
| Freshness and verification | Can entries be trusted? | Share of entries verified, and share flagged as stale |

Each of these needs a baseline from before the tool exists. I have none of these numbers yet, and I will not claim any improvement until there are results to show.

## 11. Join us in building better knowledge for AI

We already create valuable technical knowledge every day, in conversations with AI. The developer who finished IMC-7087 knew how to add a layer, where it is registered, what not to change, and which test would trip. A one-line status update kept none of that. The chat kept all of it, and then nobody looked at it again.

A systematic way to collect, check and reuse that knowledge could save developers from repeating each other's work, and could make our AI assistants start from what the team already knows instead of from zero.

The tool is at the plan stage, which is the best time to get involved. If you:

- have AI conversations from your own work that could be a test case, the way IMC-7087 is;
- know what your AI assistant's export format or platform API really contains;
- have built extraction, review or search for a similar kind of knowledge;
- see a privacy or trust problem I have missed,

please reach out on [GitHub](https://github.com/hdquangsgt). Feedback on the plan is as useful now as code will be later.

**The goal is not to collect more conversations. The goal is to turn the useful knowledge created during AI-assisted development into knowledge that can be found, trusted and reused, by more than the one developer who happened to be in the chat.**
