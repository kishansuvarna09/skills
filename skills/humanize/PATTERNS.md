# Patterns a regex cannot catch

The mechanical patterns live in `slopcheck.mjs` and are deliberately absent here. This file holds the rest: tells that live in the shape of a paragraph, the balance of a list, or the relationship between a heading and the text under it. The script will pass a draft riddled with every one of them.

Read each entry as *what it is* → *why it reads as machine-written* → *how to fix it*. Check the whole set against the draft, not a sample.

## Rhythm and sentence shape

**Metronomic rhythm**. Every sentence lands within a few words of the same length, so the prose has no pulse. A person writing at speed produces wild variation: a long clause-stacked sentence, then three words. → Take any six-sentence run and check the longest against the shortest. If the ratio is under two, break one sentence in three and let a short one land.

**Triad filler**. Adjectives and clauses arriving in threes, because three sounds finished: `fast, reliable, and scalable`. The third item almost never carries information; it is there for cadence. → Keep the one that a reader could act on, cut the other two. If all three matter, that is a list, not a sentence.

**Abstraction ladder**. A paragraph that opens abstract, stays abstract, and never touches a concrete noun. Often signalled by a topic sentence that could sit in any document about anything. → Delete the topic sentence and promote its example. If there is no example, the paragraph has no content and should go.

## List and emphasis shape

**Symmetric bullets**. Every bullet built the same way: bold lead, colon, one sentence of near-identical length. Real lists are ragged, because real items differ in weight. → Vary the construction, let some run two sentences and some run four words, or turn the list back into prose if the items were never parallel to begin with.

**Bold scatter**. Bolding spread across phrases that carry no more weight than their neighbours, which leaves nothing emphasised. → Bold only what a skimmer must not miss. Two or three per screen, not two or three per paragraph.

**Listicle reflex**. Reaching for a bulleted list because lists look organised, when the items have a real argument connecting them that bullets sever. The inverse also counts: nine parallel facts crammed into a paragraph the reader has to parse. → Match the form to the content. Connected reasoning is prose; parallel items are a list.

## Document shape

**Five-paragraph shape**. Opening promise, three body sections of equal weight, closing recap. It is an essay template, and it is visible from across the room. → Delete the recap. Start where the content starts, usually one or two sentences into the current draft.

**Symmetric sections**. Every section padded or trimmed to roughly the same length regardless of how much there is to say. → Let importance set the length. A section with one real point is allowed to be one sentence long.

**Heading echo**. The first sentence under a heading restates the heading in longer words. Costs a line and teaches the reader that headings are decoration. → Cut it and start on the substance.

**Unrequested uplift**. A closing paragraph that turns encouraging: what this means for the future, an invitation to reach out, a note about the journey ahead. Nobody asked for it. → End on the last real point. A document is allowed to just stop.

## Substance

**Explaining the obvious**. Prose that narrates what the adjacent code block, screenshot, or table already shows. → Cut it, and instead say what the artifact does not show: why this approach, what it costs, what breaks.

**Voiceless attribution**. Hedged consensus standing in for a position: *it is generally considered good practice*, *many teams find*. Nobody is speaking, so nobody is accountable. → Name who thinks it and link them, or own the opinion in your own voice.

## Before and after

Examples sit in code blocks so the scanner skips them.

**README paragraph.**

```text
BEFORE
Our library provides a robust, seamless solution for handling
authentication in modern applications. Whether you are building a
small side project or an enterprise-grade platform, our flexible API
empowers developers to implement secure auth flows with ease.

AFTER
Handles OAuth2, magic links, and session cookies in about 40 lines of
setup. Sessions are stored in Postgres, so there is no Redis to run.
It has been in production at two companies for a year. Node 20+.
```

The rewrite is shorter because the original had three facts in it and 48 words.

**PR description.**

```text
BEFORE
This PR significantly improves the performance of the data pipeline by
leveraging a more efficient caching strategy. It also includes various
refactors that enhance code maintainability and readability. Overall,
these changes make the codebase more robust going forward.

AFTER
Caches the account lookup that ran once per row, which was 94% of the
pipeline's query time on the nightly job. Wall clock on the 2M-row
fixture drops from 31 min to 4 min.

The lookup moved into `AccountCache` so the batch job and the webhook
handler share one implementation. No behaviour change beyond timing.
```

The before could describe any PR ever opened. The after could only describe this one.

**Release note.**

```text
BEFORE
We are excited to announce version 2.0, a game-changing release packed
with powerful new features that will transform your workflow and
unlock new possibilities for your team.

AFTER
2.0 drops Node 18 and makes `--strict` the default.

Two breaking changes: `parse()` now throws on unknown keys instead of
ignoring them, and the `legacy` export is gone. The migration is
usually one line; see MIGRATING.md for the two cases where it is not.
```

Excitement is the writer's, not the reader's. The reader wants to know what breaks.
