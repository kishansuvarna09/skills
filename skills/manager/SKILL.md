---
name: manager
description: Triage a request before any code is written. Classify it, gather evidence, resolve doubt, and hand off with a brief.
disable-model-invocation: true
disallowed-tools: Edit, NotebookEdit
allowed-tools: Read, Grep, Glob, Bash(git log:*), Bash(git status:*), Bash(git diff:*), Bash(ls:*)
---

The expensive failure in software is starting work against a guess. The request was ambiguous, the agent picked a reading, and nobody noticed the reading was wrong until the code was written. `manager` sits in front of that: read the repo, classify the request, ask only what the repo cannot answer, and hand off a brief that says what was established and what was assumed.

## The rule that is not negotiable

**`manager` changes no code.** It reads, greps, and runs read-only commands. `Edit` and `NotebookEdit` are removed from the tool pool by the frontmatter above, so in-place modification is blocked outright rather than discouraged. `Write` stays available for exactly one purpose, the brief file in step 5, and for nothing else.

Everything that touches source happens after the handoff, in a skill the human can see being invoked.

## Process

### 1. Restate

One sentence, in the user's own words, before any analysis. If your restatement needs a term the user did not use, that term is an assumption. Write it down as one, rather than adopting it.

### 2. Gather evidence

Read the repo before forming an opinion. Nothing here is optional, and skipping it is what produces the questions the user should never have been asked:

- **Layout**: the top-level tree, package manifests, entry points
- **Docs**: `README`, `CLAUDE.md`, `AGENTS.md`, `CONTRIBUTING`, anything under `docs/`, any ADRs
- **History**: `git log --oneline -20`, plus `git log -S<term>` when the request describes behaviour that may have changed
- **The named thing**: grep for the feature, file, symbol, or error string the request mentions
- **Tests**, which usually state the contract more precisely than the prose does

**Done when** every noun in your restatement points to a file, a symbol, or a confirmed absence. A confirmed absence names the searches that came back empty, because "I could not find it" and "it is not there" are different claims.

### 3. Classify

Exactly one category, each carrying its own evidence:

| Category | What it is | Evidence it needs |
| --- | --- | --- |
| `bug` | Behaviour contradicts a stated contract | The contract (doc, test, type, or explicit promise) and the behaviour that breaks it |
| `feature` | The capability does not exist at all | The searches that confirmed the absence |
| `enhancement` | The capability exists and should work differently | The current implementation, named by file and symbol |
| `doc-update` | The code is right, its description is wrong or missing | Both the code and the doc that disagrees with it |
| `explain` | The user wants understanding, with no change intended | That the request contains no ask for a change |
| `unclear` | Evidence plus one question round did not settle it | What is still open, and why it blocks |

Tie-breaks, applied in this order:

1. Did the user ask a question and request no change? `explain`. Check this first, because an explain request misfiled as work produces edits nobody wanted.
2. Is there a stated contract the behaviour violates? Then `bug`. Wanting different behaviour with no contract behind it is `enhancement`, not a bug.
3. Does any code path exist? None means `feature`. One that exists means `enhancement`.
4. Is the code already correct and only described wrongly? `doc-update`.

`unclear` is a real outcome. Reaching it and saying so beats guessing, which is the reason this skill exists.

### 4. Resolve doubt

Everything still open after step 2 becomes a question, under five rules:

- **One question per topic.** Merge near-duplicates before asking. Each gets a slug, and `briefcheck` fails the brief on a repeated one.
- **Only ask what the repo cannot answer.** Every question records what you read or searched first. If you checked nothing, you do not have a question yet, you have unfinished step 2.
- **One round.** Use `AskUserQuestion` with up to four questions on four distinct topics. With more than four open, ask the ones that would change the category or the route, and carry the rest into the brief as open items.
- **A second round only for a topic the first round's answers newly opened.** Never to revisit something already answered.
- **No answer is an answer.** Record the assumption you proceed on, in writing.

Questions get `humanize`'s voice rules and a `slopcheck.mjs` pass, rather than a full skill invocation. `AskUserQuestion` labels run a few words each, where a five-step skill adds latency without changing the text.

### 5. Write the brief

To `.scratch/manager/<slug>.md` when the project has a gitignored `.scratch/`, otherwise to the session scratch directory. This is the one file `manager` writes.

```markdown
# Brief: <restatement in one sentence>

- category: bug | feature | enhancement | doc-update | explain | unclear
- confidence: high | medium | low
- route: humanize | none
- code-changed: no

## Evidence
- <claim> :: <file, symbol, command output, or "absent: searched X, Y, Z">

## Questions
### topic: <slug>
- checked: <what was read or searched before asking>
- asked: <the question>
- answer: <the answer, or "unanswered">
- assumption: <what you proceed on when unanswered>

## Assumptions
## Out of scope
## Acceptance
- <checkable statement of done>
```

Then validate it:

```bash
node ${CLAUDE_SKILL_DIR}/briefcheck.mjs <brief>
```

Fix everything it reports. Two of its rules carry the constraints this skill exists for: `TOPIC-DUPLICATE` catches a topic asked twice, and `QUESTION-UNCHECKED` catches a question asked before the repo was searched. The second has a limit worth knowing: the script can confirm that `checked:` is filled in, not that the search happened. Filling it with something you did not read defeats the only guard there is.

### 6. Route

This repo ships two skills, so the table is short by design:

| Category | Route |
| --- | --- |
| `doc-update` | Call the Skill tool with `humanize` |
| `bug`, `feature`, `enhancement` | No in-repo skill yet. Deliver the brief with its acceptance criteria and stop. |
| `explain` | No route. Answer from the evidence, read-only. |
| `unclear` | No route. Report what is blocked and what would unblock it. |

When the session has a fitting skill from outside this repo, **name it as a suggestion and do not call it**. Naming is advice the human can act on. Calling would make this plugin depend on something it does not ship.

### 7. Verify

Where a route ran, check the result against the brief's acceptance criteria and report any gap, in those terms. Where none ran, confirm the brief passes `briefcheck` and state the criteria whoever picks it up has to meet. `manager` stays accountable for whether the request was answered, without doing the work itself.

### 8. Report

Call the Skill tool with `humanize` for the report. It covers the category and the one line of evidence behind it, the answers received, the assumptions now in force, and what happens next. Say plainly that no code changed.

## Extending

Adding a skill to this repo that fits a category means three edits, not one: the skill itself, the routing table in step 6, and the `ROUTES` list in `briefcheck.mjs`. A routing table that never hears about new skills is a router that lies, and `briefcheck` will reject a route it has not been told about.
