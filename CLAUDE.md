# Conventions for this repo

## Layout

One folder per skill under `skills/`, holding a `SKILL.md` plus whatever reference files and scripts that skill owns. Flat, with no bucket folders, until there are enough skills that the flat list stops being readable.

Adding a skill means three edits, and a skill is not finished until all three are done:

1. `skills/<name>/SKILL.md`
2. A row in the top-level `README.md` table, with the skill name linked to its `SKILL.md`
3. An entry in `.claude-plugin/plugin.json`'s `skills` array

A skill that `manager` should be able to hand off to needs two more, or the router will keep saying no skill exists: a row in the routing table in `skills/manager/SKILL.md`, and the skill's name in the `ROUTES` list in `skills/manager/briefcheck.mjs`.

`.claude-plugin/marketplace.json` makes this repo its own single-plugin marketplace, which is how it installs without being in Claude Code's official catalogue. After touching either manifest, run `claude plugin validate . --strict`.

## Invocation

Every skill is one of two kinds, and the choice is about who can reach it:

- **Model-invoked** is the default. Omit `disable-model-invocation`. The `description` is read by the model on every turn, so it carries the trigger branches ("Use when the user asks for..., mentions..., is drafting..."). You pay a line of permanent context in exchange for the model firing it on its own. Choose this when the model should reach the skill without being told.
- **User-invoked** sets `disable-model-invocation: true`. Only a human typing its name reaches it, and no other skill can call it. Zero context cost, but you have to remember it exists.

When a skill needs another skill, instruct the agent to call the Skill tool by name. That only works if the target is model-invoked.

## Rules over prose

A rule a script can check belongs in a script, where it is enforced the same way every run. A rule needing judgement belongs in prose, where a human or a model weighs it. Put each rule in exactly one of the two. When both files describe the same pattern they drift, and then they disagree.

`humanize` is the worked example: `slopcheck.mjs` owns every regex-checkable pattern and `PATTERNS.md` owns the rest, with no overlap.

## Writing

No em dashes anywhere in this repo, including code comments and commit messages. Where a sentence reaches for one, work out whether it wants a comma, a colon, a period, parentheses, or a conjunction, and use that. Do not do a blind character substitution.

Every markdown file here passes the `humanize` gate:

```bash
node skills/humanize/slopcheck.mjs README.md CLAUDE.md skills/*/*.md
```

This is a real constraint, not decoration. A skill that tells other people how to write has to survive its own rules, and running it on this repo is how the rules stay honest about false positives.
