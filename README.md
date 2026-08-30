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
node skills/humanize/slopcheck.mjs README.md CLAUDE.md skills/humanize/*.md
```

## License

MIT
