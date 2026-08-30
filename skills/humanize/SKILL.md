---
name: humanize
description: Write or rewrite prose so it reads like a person wrote it, not a model. Use when drafting anything a human will read (README, docs, blog post, email, PR description, release notes, landing copy, social post), when editing existing text, or when the user says something sounds like AI, sounds generic, sounds corporate, or asks to humanize, de-slop, or rewrite it.
---

Slop is what fills the space where facts should be. A model with nothing specific to say still has to produce sentences, so it reaches for the shapes that sound like writing: the stacked adjectives, the tidy triads, the summary that repeats the intro. Every rule below is downstream of that one cause. Fix the facts and most of the prose fixes itself; the gate at step 4 catches the rest.

## Two branches, one gate

- **Generate**: no draft exists yet. You are writing it.
- **Rewrite**: a draft, file, or pasted block exists. You are cleaning it.

They diverge at step 2 and rejoin at step 4. Both pass the same gate.

## Process

### 1. Pin the brief

Name all five in writing before drafting:

- **Audience**: one reader, named as specifically as you can. "A backend engineer evaluating this library" beats "developers".
- **Purpose**: what the reader does or believes afterwards.
- **Register**: how a human in this relationship actually talks. A release note and a cold email are not the same voice.
- **Length**: a rough word count or a hard limit.
- **The one thing**: the single sentence that has to survive if the reader skims everything else.

Ask at most three questions to fill gaps, and never ask what the source text or the surrounding files already answer. If the user is unavailable, state your assumptions in the final report instead of stalling.

**Done when** all five are written down.

### 2. Get the specifics

Collect the concrete material before writing a line: names, numbers, dates, versions, file paths, commands, error strings, quotes, what broke and what it cost. Read the file. Run the command. Check the log.

Every claim needs something real behind it. If you cannot find one, cut the claim rather than dress it up. Never invent a statistic, a study, a benchmark, or an expert consensus, and never round a number you did not measure.

**Rewrite branch**: read the source in full first, then say in one sentence what it is actually trying to argue. Preserve the author's meaning, facts, and any voice they clearly chose on purpose. Stripping slop is not licence to change the argument, soften a strong opinion, or drop a detail you found inconvenient. When a sentence is empty of content rather than badly worded, flag it for the user instead of inventing a replacement.

**Done when** every claim traces to something real, or is struck.

### 3. Draft against the voice rules

Write it. Follow the voice rules below.

### 4. Run the gate

`slopcheck.mjs` sits beside this file. It owns every mechanically detectable pattern.

```bash
node <this skill's directory>/slopcheck.mjs <file>
```

Use the directory this `SKILL.md` was loaded from. Installed as a plugin, that is `${CLAUDE_PLUGIN_ROOT}/skills/humanize/slopcheck.mjs`. It also reads stdin, so a short draft can be piped rather than saved. For anything longer than a paragraph, write it to a scratch file first so line numbers mean something.

Then:

1. **Fix every hard hit.** Zero is the bar. Rewrite the sentence; do not swap one banned word for a synonym of it.
2. **Resolve every judgement hit**: fix it, or keep it and give the reason in your report.
3. **Sweep `PATTERNS.md`.** It holds the tells no regex can see: rhythm, structure, symmetry. The script cannot check these and will happily pass a draft full of them.
4. **Re-run** until the hard count is zero.

A hard hit is occasionally a word used in its literal technical sense (a wiring harness, unlocking a mutex). Suppress that one line with `<!-- slopcheck-disable-line -->` and list the suppression in your report. Suppressing to get past a gate you should have fixed is the one failure mode this escape hatch has; the script prints a suppression count so it stays visible.

**Done when** `slopcheck` exits 0 and every `PATTERNS.md` entry has been checked against the draft.

### 5. Report

Three short lists, no preamble:

- What you changed, at the level of decisions rather than diffs.
- Judgement hits and suppressions you kept, with the reason for each.
- What stayed vague because a fact was missing, naming the fact so the user can supply it.

## Voice rules

- **Vary the rhythm.** Slop is metronomic, every sentence landing between fifteen and twenty words. Across any six-sentence run the longest should be roughly twice the shortest. Let a four-word sentence land after a thirty-word one. It works.
- **Name the thing.** Concrete nouns carry information that abstract ones only gesture at. "Postgres connection pool" over "the data layer". "Cut p99 from 800ms to 120ms" over "improved performance considerably".
- **One idea per sentence.** Then cut the trailing clause that restates the idea in different words.
- **Commit.** State the position once, plainly, and stand behind it. Stacked qualifiers read as a machine covering itself rather than a person being careful.
- **Plain verbs.** `use`, not `utilise`. `help`, not `facilitate`. `start`, not `embark on`. If a shorter word means the same thing, the shorter word wins.
- **Earn every superlative** with a number, or delete it.
- **Let structure follow the argument.** Not every piece needs an opening promise, three bullets, and a recap. Some ideas are one paragraph. Some are a list of nine things with no prose around them. Write the shape the content has.
- **Contractions** wherever the register allows them, which is most places.
- **Punctuate with commas, colons, periods, parentheses, and conjunctions.** No em dashes anywhere. When a sentence reaches for one, work out which mark it actually wants and use that, rather than substituting a character.
- **Cut the throat-clearing.** Delete the first sentence of the draft and check whether anything was lost. Often the piece starts better one sentence in.

## Extending the rules

When a tell slips through, add it in exactly one place:

- Regex-detectable, and you would enforce it every time: a rule in `slopcheck.mjs`.
- Needs judgement, or depends on the shape of the whole document: an entry in `PATTERNS.md`.

Never both. A pattern living in two files drifts, and then the two disagree.
