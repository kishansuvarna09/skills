#!/usr/bin/env node
// slopcheck: scan prose for the mechanically detectable tells of AI writing.
//
// Usage:
//   node slopcheck.mjs <file...>
//   cat draft.md | node slopcheck.mjs
//
// Exits 1 when any hard hit remains, 0 otherwise. Judgement hits never fail the
// run; they are reported so a human decides.
//
// This file is the single source of truth for every regex-checkable pattern.
// Patterns that need judgement live in PATTERNS.md and are not repeated here.
//
// Suppress a false positive with an HTML comment on the line itself or above it:
//   <!-- slopcheck-disable-line -->
//   <!-- slopcheck-disable-next-line -->

import { readFileSync } from "node:fs";

const EM = "—"; // em dash
const EN = "–"; // en dash

// Every rule: { id, severity, label, re, dynamic?, scope?, guard? }
//   scope   "line" (default) tests the masked line; "sentence" only counts a
//           match sitting at a line start or just after a sentence boundary.
//   dynamic quotes the matched text in the report.
//   guard   extra predicate over the masked line; the hit counts only if true.
const RULES = [
  // ---------------------------------------------------------------- em dashes
  {
    id: "EM-DASH",
    severity: "hard",
    label: "em dash",
    re: new RegExp(EM, "g"),
  },
  {
    id: "EM-DASH",
    severity: "hard",
    label: "spaced en dash used as a pause",
    re: new RegExp("\\s" + EN + "\\s", "g"),
  },
  {
    id: "EM-DASH",
    severity: "hard",
    label: "double hyphen used as a pause",
    re: /\s--\s/g,
  },

  // ------------------------------------------------------------ banned shapes
  {
    id: "BANNED-SHAPE",
    severity: "hard",
    label: "not just X, but Y",
    re: /\b(?:not|n['’]t)\s+just\b[^.!?\n]{0,80}?\b(?:but|it['’]s|it is|they['’]re|they are)\b/gi,
  },
  {
    id: "BANNED-SHAPE",
    severity: "hard",
    label: "not merely",
    re: /\bnot\s+merely\b/gi,
  },
  {
    id: "BANNED-SHAPE",
    severity: "hard",
    label: "it's not about X, it's about Y",
    re: /\b(?:it['’]s|it is|this is|that['’]s)\s+not\s+about\b[^.!?\n]{0,80}\b(?:it['’]s|it is)\s+about\b/gi,
  },
  {
    id: "BANNED-SHAPE",
    severity: "hard",
    label: "X isn't a Y, it's a Z",
    re: /\b(?:is|are|was|were)(?:\s+not|\s*n['’]?t)\s+(?:a|an|just)\b[^.!?\n]{0,60},\s*(?:it['’]s|it is|they['’]re|they are)\s+(?:a|an)\b/gi,
  },
  {
    id: "BANNED-SHAPE",
    severity: "hard",
    label: "fragment antithesis (No X. Just Y.)",
    re: /(?:^|[.!?]\s+)No\s+[\w-]+(?:\s+[\w-]+){0,3}\.\s+Just\s+[\w-]+/g,
  },

  // ------------------------------------------------------------- banned vocab
  {
    id: "BANNED-VOCAB",
    severity: "hard",
    label: "slop vocabulary",
    dynamic: true,
    re: new RegExp(
      "\\b(?:" +
        [
          "leverag(?:e|es|ed|ing)",
          "utilis(?:e|es|ed|ing)",
          "utiliz(?:e|es|ed|ing)",
          "facilitat(?:e|es|ed|ing)",
          "streamlin(?:e|es|ed|ing)",
          "empower(?:s|ed|ing)?",
          "elevat(?:e|es|ed|ing)\\s+your",
          "harness(?:es|ed|ing)?\\s+the",
          "foster(?:s|ed|ing)?\\s+(?:a|an|the)",
          "delv(?:e|es|ed|ing)",
          "embark(?:s|ed|ing)?\\s+on",
          "underscor(?:e|es|ed|ing)",
          "showcas(?:e|es|ed|ing)",
          "seamless(?:ly)?",
          "robust",
          "cutting.edge",
          "game.chang\\w*",
          "revolutionar(?:y|ise|ize)",
          "transformative",
          "unparalleled",
          "best.in.class",
          "supercharg(?:e|es|ed|ing)",
          "tapestry",
          "testament to",
          "at the end of the day",
          "realm of",
          "landscape of",
          "ever.evolving",
          "deep div(?:e|es|ing)",
          "div(?:e|es|ing)\\s+into",
          "double.click(?:ing)?\\s+on",
          "unlock(?:s|ed|ing)?\\s+(?:the|new|your)",
          "navigat(?:e|es|ed|ing)\\s+the\\s+(?:complex|challeng\\w+|ever)",
        ].join("|") +
        ")\\b",
      "gi",
    ),
  },

  // ----------------------------------------------------------- banned openers
  {
    id: "BANNED-OPENER",
    severity: "hard",
    label: "slop opener",
    dynamic: true,
    scope: "sentence",
    re: new RegExp(
      "(?:" +
        [
          "Moreover",
          "Furthermore",
          "Additionally",
          "Notably",
          "Importantly",
          "It['’]s worth noting",
          "In conclusion",
          "Overall,",
          "In summary",
          "To summari[sz]e",
          "Ultimately,",
          "In today['’]s",
          "In an era",
          "When it comes to",
          "Let['’]s dive in",
          "Let['’]s explore",
          "Buckle up",
          "Picture this",
          "Have you ever wondered",
          "Here['’]s the thing",
          "The truth is",
          "Great question",
          "Certainly!",
          "Absolutely!",
        ].join("|") +
        ")",
      "gi",
    ),
  },

  // ----------------------------------------------------------- meta sentences
  {
    id: "META-SENTENCE",
    severity: "hard",
    label: "talking about the document instead of writing it",
    dynamic: true,
    re: /\bIn this (?:article|post|guide|blog|piece|section|chapter),?\s+(?:we|I)\s*['’]?(?:ll|will)\b|\bBy the end of this\b|\bI hope this helps\b|\bFeel free to\b/gi,
  },

  // ------------------------------------------------------------- hedge stacks
  {
    id: "HEDGE-STACK",
    severity: "hard",
    label: "stacked hedges",
    dynamic: true,
    re: /\b(?:may|might|could|can|would)\s+(?:potentially|possibly|arguably|often|sometimes|likely|generally|typically)\b|\b(?:potentially|possibly)\s+(?:help|helps|improve|improves|enable|enables|allow|allows)\b/gi,
  },

  // ---------------------------------------------------------- judgement calls
  {
    id: "EMOJI-HEADER",
    severity: "judgement",
    label: "emoji decorating a heading or bullet",
    re: /\p{Extended_Pictographic}/gu,
    guard: (line) => /^\s*(?:#{1,6}\s|[-*+]\s|\d+\.\s)/.test(line),
  },
  {
    id: "RHETORICAL-HEADING",
    severity: "judgement",
    label: "heading posed as a question",
    re: /^#{1,6}\s+.*\?\s*$/g,
  },
  {
    id: "TITLE-COLON",
    severity: "judgement",
    label: "Name: A Complete Guide heading",
    re: /^#{1,6}\s+.+:\s+(?:A|The)\s+(?:Complete|Comprehensive|Ultimate|Definitive|Practical)\b/g,
  },
  {
    id: "EMPTY-INTENSIFIER",
    severity: "judgement",
    label: "intensifier carrying no information",
    dynamic: true,
    re: /\b(?:truly|deeply|incredibly|remarkably|significantly|myriad|countless|numerous|a wide range of|a variety of)\b/gi,
  },
  {
    id: "FAKE-EVIDENCE",
    severity: "judgement",
    label: "claim with no source on the line",
    dynamic: true,
    re: /\b(?:studies show|research suggests|experts agree|it is widely (?:known|accepted))\b|\b\d+(?:\.\d+)?%/gi,
    guard: (line) => !/https?:|\[\d+\]|\(source|according to/i.test(line),
  },
  {
    id: "WHETHER-HEDGE",
    severity: "judgement",
    label: "addressing two audiences at once",
    re: /\bWhether you(?:['’]re| are)\b[^.!?\n]{0,60}\bor\b/gi,
  },
];

const ID_WIDTH = Math.max(...RULES.map((r) => r.id.length));

/** Blank out spans the rules must not see, preserving length and offsets. */
function mask(line) {
  const blank = (m) => " ".repeat(m.length);
  return line
    .replace(/<!--[\s\S]*?-->/g, blank)
    .replace(/`[^`\n]*`/g, blank)
    .replace(/\]\([^)\n]*\)/g, blank)
    .replace(/https?:\/\/\S+/g, blank);
}

/** Strip list, quote and emphasis markers so openers anchor correctly. */
function stripPrefix(line) {
  return line.replace(/^\s*(?:[>\-*+]\s+|\d+\.\s+|#{1,6}\s+|\*\*)+/, "");
}

function scan(name, source) {
  const lines = source.split(/\r?\n/);
  const hits = [];
  let suppressed = 0;
  let inFence = false;
  let fenceMark = "";
  let disableNext = false;

  lines.forEach((raw, i) => {
    const fence = raw.match(/^\s*(`{3,}|~{3,})/);
    if (fence) {
      if (!inFence) {
        inFence = true;
        fenceMark = fence[1][0];
      } else if (fence[1][0] === fenceMark) {
        inFence = false;
      }
      return;
    }
    if (inFence) return;

    const skipThisLine =
      disableNext || /<!--\s*slopcheck-disable-line\s*-->/.test(raw);
    disableNext = /<!--\s*slopcheck-disable-next-line\s*-->/.test(raw);

    const masked = mask(raw);
    if (!masked.trim()) return;

    const found = [];
    for (const rule of RULES) {
      if (rule.guard && !rule.guard(masked)) continue;
      const subject = rule.scope === "sentence" ? stripPrefix(masked) : masked;
      const re = new RegExp(rule.re.source, rule.re.flags);
      let m;
      while ((m = re.exec(subject)) !== null) {
        if (m[0] === "") {
          re.lastIndex += 1;
          continue;
        }
        if (rule.scope === "sentence") {
          const before = subject.slice(0, m.index);
          if (!/(?:^|[.!?]["')\]]?\s+)$/.test(before)) continue;
        }
        found.push({ rule, match: m[0].trim() });
      }
    }

    if (found.length === 0) return;
    if (skipThisLine) {
      suppressed += found.length;
      return;
    }
    hits.push({ line: i + 1, text: raw.trim(), found });
  });

  return { name, hits, suppressed };
}

function render(result) {
  const flat = [];
  for (const hit of result.hits) {
    for (const f of hit.found) {
      flat.push({ line: hit.line, line_text: hit.text, ...f });
    }
  }
  const hard = flat.filter((f) => f.rule.severity === "hard");
  const soft = flat.filter((f) => f.rule.severity === "judgement");

  const out = [];
  const section = (title, group) => {
    if (group.length === 0) return;
    out.push(title);
    for (const f of group) {
      const label = f.rule.dynamic
        ? f.rule.label + ': "' + f.match + '"'
        : f.rule.label;
      out.push(
        "  " +
          result.name +
          ":" +
          f.line +
          "  " +
          f.rule.id.padEnd(ID_WIDTH) +
          "  " +
          label,
      );
      out.push("    > " + f.line_text);
    }
    out.push("");
  };
  section("hard (must fix)", hard);
  section("judgement (fix, or keep and say why)", soft);

  return { text: out.join("\n"), hard: hard.length, soft: soft.length };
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
    console.error("usage: node slopcheck.mjs <file...>   (or pipe on stdin)");
    process.exit(2);
  }
  results.push(scan("<stdin>", await readStdin()));
} else {
  for (const file of files) {
    try {
      results.push(scan(file, readFileSync(file, "utf8")));
    } catch (err) {
      console.error("slopcheck: cannot read " + file + ": " + err.message);
      process.exit(2);
    }
  }
}

let hard = 0;
let soft = 0;
let suppressed = 0;
for (const result of results) {
  const r = render(result);
  if (r.text.trim()) console.log(r.text);
  hard += r.hard;
  soft += r.soft;
  suppressed += result.suppressed;
}

const total = hard + soft;
const note = suppressed > 0 ? ", " + suppressed + " suppressed" : "";
console.log(
  total +
    " hit" +
    (total === 1 ? "" : "s") +
    " (" +
    hard +
    " hard, " +
    soft +
    " judgement)" +
    note +
    ". " +
    (hard > 0 ? "FAIL" : "PASS"),
);

process.exit(hard > 0 ? 1 : 0);
