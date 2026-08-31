# Skills

My agent skills, kept as a Claude Code plugin so they install once and update on `git pull`.

Structure and conventions are borrowed from [mattpocock/skills](https://github.com/mattpocock/skills), which is worth reading if you want the reasoning behind writing skills this way.

## Install

Add this repo as a marketplace, then install the plugin:

```
/plugin marketplace add kishansuvarna09/skills
/plugin install kishan-skills@kishansuvarna09
```

To get editable copies in a project instead of a managed plugin, use the installer:

```bash
npx skills@latest add kishansuvarna09/skills
```

Pick one route. Both at once leaves every skill installed twice.

## Skills

| Skill | Invocation | What it does |
| --- | --- | --- |
| [`humanize`](./skills/humanize/SKILL.md) | model or `/humanize` | Writes and rewrites prose that reads like a person wrote it, gated by a checkable slop scanner |
| [`manager`](./skills/manager/SKILL.md) | `/manager` | Triages a request into a category, gathers the evidence, asks only what the repo cannot answer, and hands off without touching code |

### humanize

Two branches: draft new content, or clean up text that already exists. Both end at the same gate.

The gate is [`slopcheck.mjs`](./skills/humanize/slopcheck.mjs), a zero-dependency scanner that flags em dashes, the `not just X, but Y` construction, slop vocabulary, canned openers, stacked hedges, and a dozen more patterns. Hard hits fail the run; judgement hits get reported for a human to settle. Code fences, inline code, and URLs are skipped, so a banned word inside an example does not trip it.

Run it on anything, skill or no skill:

```bash
node skills/humanize/slopcheck.mjs README.md
cat draft.md | node skills/humanize/slopcheck.mjs
```

The patterns a regex cannot see (rhythm, list symmetry, document shape) live in [`PATTERNS.md`](./skills/humanize/PATTERNS.md) and are checked by reading.

Every markdown file in this repo passes its own gate. That is the test that the rules are livable:

```bash
node skills/humanize/slopcheck.mjs README.md CLAUDE.md skills/*/*.md
```

### manager

`/manager` is the front door. It reads a request, works out whether it is a bug, a feature, an enhancement, a doc update, or a question, and hands off. It writes no code: `Edit` and `NotebookEdit` are removed from the tool pool by its frontmatter, so the restriction is mechanical rather than a promise.

The output is a brief, checked by [`briefcheck.mjs`](./skills/manager/briefcheck.mjs):

```bash
node skills/manager/briefcheck.mjs brief.md
```

Two of its rules carry the weight. `QUESTION-UNCHECKED` fails any question that does not name what was read or searched in the repo first, so the skill cannot ask you something the code already answers. `TOPIC-DUPLICATE` fails a topic asked twice. Together they are why `/manager` gathers evidence before it opens its mouth.

`unclear` is one of the six categories on purpose. A request that evidence and one round of questions cannot settle gets reported as unsettled, rather than guessed at.

## License

MIT
