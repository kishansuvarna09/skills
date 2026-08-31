#!/usr/bin/env node
// briefcheck: validate a manager brief before it is acted on.
//
// Usage:
//   node briefcheck.mjs <brief.md>
//   cat brief.md | node briefcheck.mjs
//
// Exits 1 on any failure, 0 when the brief is complete. The two rules that
// matter most are TOPIC-DUPLICATE and QUESTION-UNCHECKED: together they are
// what stops manager guessing, and what stops it asking twice about one topic.
//
// A limit worth stating: this checks that `checked:` is filled in, not that the
// search actually happened. It forces the evidence to be named, which is as far
// as a script can reach without reading the tool log.

import { readFileSync } from "node:fs";

const CATEGORIES = [
  "bug",
  "feature",
  "enhancement",
  "doc-update",
  "explain",
  "unclear",
];
const CONFIDENCES = ["high", "medium", "low"];

// Routes this repo can actually take. Grow this when a skill is added that
// manager should hand off to, and grow the routing table in SKILL.md with it.
const ROUTES = ["none", "humanize"];

const HEADER_FIELDS = ["category", "confidence", "route", "code-changed"];

/** Split the brief into its `## ` sections, keeping line numbers. */
function parse(source) {
  const lines = source.split(/\r?\n/);
  const header = [];
  const sections = new Map();
  let current = null;

  lines.forEach((raw, i) => {
    const line = { n: i + 1, text: raw, trimmed: raw.trim() };
    const heading = raw.match(/^##\s+(.+?)\s*$/);
    if (heading) {
      current = heading[1].toLowerCase();
      sections.set(current, []);
      return;
    }
    if (current === null) header.push(line);
    else sections.get(current).push(line);
  });

  return { lines, header, sections };
}

/** Question blocks are `### topic: <slug>` followed by their own fields. */
function parseQuestions(sectionLines) {
  const blocks = [];
  let block = null;

  for (const line of sectionLines) {
    const topic = line.trimmed.match(/^###\s*topic:\s*(.*)$/i);
    if (topic) {
      block = { n: line.n, slug: topic[1].trim(), fields: new Map() };
      blocks.push(block);
      continue;
    }
    if (!block) continue;
    const field = line.trimmed.match(/^-\s*([a-z-]+):\s*(.*)$/i);
    if (field) {
      block.fields.set(field[1].toLowerCase(), {
        value: field[2].trim(),
        n: line.n,
      });
    }
  }
  return blocks;
}

function check(name, source) {
  const problems = [];
  const fail = (n, id, message) => problems.push({ n, id, message });

  const { header, sections } = parse(source);

  // ------------------------------------------------------------ header fields
  const fields = new Map();
  for (const line of header) {
    const m = line.trimmed.match(/^-\s*([a-z-]+):\s*(.*)$/i);
    if (m) fields.set(m[1].toLowerCase(), { value: m[2].trim(), n: line.n });
  }

  if (!header.some((l) => /^#\s+Brief:\s*\S/.test(l.trimmed))) {
    fail(1, "NO-RESTATEMENT", "missing `# Brief: <one sentence>` heading");
  }

  for (const key of HEADER_FIELDS) {
    const got = fields.get(key);
    if (!got) fail(1, "MISSING-FIELD", `header is missing \`${key}:\``);
    else if (!got.value) fail(got.n, "EMPTY-FIELD", `\`${key}:\` is empty`);
  }

  const category = fields.get("category");
  if (category && category.value && !CATEGORIES.includes(category.value)) {
    fail(
      category.n,
      "BAD-CATEGORY",
      `category \`${category.value}\` is not one of ${CATEGORIES.join(", ")}`,
    );
  }

  const confidence = fields.get("confidence");
  if (confidence && confidence.value && !CONFIDENCES.includes(confidence.value)) {
    fail(
      confidence.n,
      "BAD-CONFIDENCE",
      `confidence \`${confidence.value}\` is not one of ${CONFIDENCES.join(", ")}`,
    );
  }

  const route = fields.get("route");
  if (route && route.value && !ROUTES.includes(route.value)) {
    fail(
      route.n,
      "UNKNOWN-ROUTE",
      `route \`${route.value}\` is not a skill this repo ships (${ROUTES.join(", ")})`,
    );
  }

  const changed = fields.get("code-changed");
  if (changed && changed.value && changed.value !== "no") {
    fail(
      changed.n,
      "CODE-CHANGED",
      "manager changes no code, so `code-changed:` must be `no`",
    );
  }

  // ---------------------------------------------------------------- evidence
  const evidence = sections.get("evidence") || [];
  const evidenceBullets = evidence.filter((l) => /^[-*]\s+\S/.test(l.trimmed));
  if (!sections.has("evidence")) {
    fail(1, "NO-EVIDENCE", "missing `## Evidence` section");
  } else if (evidenceBullets.length === 0) {
    fail(1, "NO-EVIDENCE", "`## Evidence` has no entries");
  }
  for (const line of evidenceBullets) {
    const parts = line.trimmed.replace(/^[-*]\s+/, "").split("::");
    if (parts.length < 2) {
      fail(
        line.n,
        "EVIDENCE-UNSOURCED",
        "evidence needs `<claim> :: <file, symbol, output, or confirmed absence>`",
      );
    } else if (!parts.slice(1).join("::").trim()) {
      fail(line.n, "EVIDENCE-UNSOURCED", "evidence source is empty after `::`");
    }
  }

  // --------------------------------------------------------------- questions
  const questions = parseQuestions(sections.get("questions") || []);
  const seen = new Map();

  for (const q of questions) {
    if (!q.slug) {
      fail(q.n, "TOPIC-MISSING", "`### topic:` has no slug");
    } else {
      const key = q.slug.toLowerCase();
      if (seen.has(key)) {
        fail(
          q.n,
          "TOPIC-DUPLICATE",
          `topic \`${q.slug}\` was already asked at line ${seen.get(key)}; merge them into one question`,
        );
      } else {
        seen.set(key, q.n);
      }
    }

    const checked = q.fields.get("checked");
    if (!checked || !checked.value) {
      fail(
        q.n,
        "QUESTION-UNCHECKED",
        `topic \`${q.slug || "?"}\` must name what was read or searched before asking`,
      );
    }

    const asked = q.fields.get("asked");
    if (!asked || !asked.value) {
      fail(q.n, "QUESTION-EMPTY", `topic \`${q.slug || "?"}\` has no question`);
    }

    const answer = q.fields.get("answer");
    if (!answer || !answer.value) {
      fail(
        q.n,
        "ANSWER-MISSING",
        `topic \`${q.slug || "?"}\` needs an \`answer:\`, or \`unanswered\``,
      );
    } else if (answer.value.toLowerCase() === "unanswered") {
      const assumption = q.fields.get("assumption");
      if (!assumption || !assumption.value) {
        fail(
          answer.n,
          "ASSUMPTION-MISSING",
          `topic \`${q.slug || "?"}\` went unanswered, so state the assumption you proceed on`,
        );
      }
    }
  }

  // -------------------------------------------------------------- acceptance
  const acceptance = sections.get("acceptance") || [];
  const acceptanceBullets = acceptance.filter((l) =>
    /^[-*]\s+\S/.test(l.trimmed),
  );
  if (!sections.has("acceptance")) {
    fail(1, "NO-ACCEPTANCE", "missing `## Acceptance` section");
  } else if (acceptanceBullets.length === 0) {
    fail(
      1,
      "NO-ACCEPTANCE",
      "`## Acceptance` needs at least one checkable statement of done",
    );
  }

  return { name, problems };
}

async function readStdin() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return Buffer.concat(chunks).toString("utf8");
}

const files = process.argv.slice(2).filter((a) => !a.startsWith("-"));
const results = [];

if (files.length === 0) {
  if (process.stdin.isTTY) {
    console.error("usage: node briefcheck.mjs <brief.md>   (or pipe on stdin)");
    process.exit(2);
  }
  results.push(check("<stdin>", await readStdin()));
} else {
  for (const file of files) {
    try {
      results.push(check(file, readFileSync(file, "utf8")));
    } catch (err) {
      console.error("briefcheck: cannot read " + file + ": " + err.message);
      process.exit(2);
    }
  }
}

let total = 0;
for (const result of results) {
  if (result.problems.length === 0) continue;
  const idWidth = Math.max(...result.problems.map((p) => p.id.length));
  const nWidth = Math.max(...result.problems.map((p) => String(p.n).length));
  for (const p of result.problems) {
    console.log(
      "  " +
        result.name +
        ":" +
        String(p.n).padEnd(nWidth) +
        "  " +
        p.id.padEnd(idWidth) +
        "  " +
        p.message,
    );
  }
  total += result.problems.length;
}

console.log(
  total === 0
    ? "brief complete. PASS"
    : total + " problem" + (total === 1 ? "" : "s") + ". FAIL",
);

process.exit(total > 0 ? 1 : 0);
