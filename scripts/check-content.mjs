#!/usr/bin/env node
// Validates the Markdown content before a build or a pull request.
//   node scripts/check-content.mjs
import fs from "node:fs";
import path from "node:path";

const root = path.join(process.cwd(), "content");
const vizSrc = fs.readFileSync(path.join(process.cwd(), "src/viz/engine.js"), "utf8");
const vizNames = new Set([...vizSrc.matchAll(/VIZ\["([\w-]+)"\]\s*=/g)].map((m) => m[1]));
const LEVELS = new Set(["basic", "mid", "senior"]);
const DIRECTIVES = new Set(["question", "tip", "warn", "note", "steps", "chips"]);

const errors = [];
const ids = new Map();
let files = 0;
let questions = 0;

for (const collection of ["handbook", "guide"]) {
  for (const file of fs.readdirSync(path.join(root, collection)).filter((f) => f.endsWith(".md")).sort()) {
    files++;
    const rel = `content/${collection}/${file}`;
    const text = fs.readFileSync(path.join(root, collection, file), "utf8");
    const err = (line, msg) => errors.push(`${rel}:${line}  ${msg}`);
    const fm = /^---\n([\s\S]*?)\n---\n/.exec(text)?.[1] ?? "";
    if (!/^title: .+/m.test(fm)) err(1, "missing frontmatter with a title");
    if (!/^order: \d+/m.test(fm)) err(1, "frontmatter needs a numeric `order`");
    const lines = text.split("\n");
    const stack = [];
    let fence = null;
    lines.forEach((line, i) => {
      const n = i + 1;
      const f = /^(`{3,}|~{3,})/.exec(line);
      if (f) {
        if (!fence) fence = f[1];
        else if (line.startsWith(fence)) fence = null;
        return;
      }
      if (fence) return;
      const open = /^:::(\w+)(.*)$/.exec(line);
      if (open) {
        const name = open[1];
        if (!DIRECTIVES.has(name)) err(n, `unknown container directive ":::${name}"`);
        stack.push({ name, n });
        if (name === "question") {
          questions++;
          const id = /id="([^"]+)"/.exec(open[2])?.[1];
          const level = /level="([^"]+)"/.exec(open[2])?.[1];
          if (!id) err(n, "question without id");
          else if (ids.has(id)) err(n, `duplicate question id "${id}" (also in ${ids.get(id)})`);
          else ids.set(id, `${rel}:${n}`);
          if (!LEVELS.has(level)) err(n, `question level must be one of basic|mid|senior, got "${level}"`);
          let j = i + 1;
          while (j < lines.length && !lines[j].trim()) j++;
          if (!/^#### /.test(lines[j] || "")) err(n, "question must start with a `#### title` line");
        }
        return;
      }
      if (/^:::\s*$/.test(line)) {
        if (!stack.pop()) err(n, "closing ::: without an opening directive");
        return;
      }
      const viz = /^::viz\[.*\]\{(.*)\}\s*$/.exec(line);
      if (viz) {
        const name = /name="([^"]+)"/.exec(viz[1])?.[1];
        if (!vizNames.has(name)) err(n, `unknown visualisation "${name}"`);
      }
    });
    if (fence) err(lines.length, "unclosed code fence");
    for (const s of stack) err(s.n, `":::${s.name}" is never closed`);
  }
}

if (errors.length) {
  console.error(errors.join("\n"));
  console.error(`\n✗ ${errors.length} problem(s)`);
  process.exit(1);
}
console.log(`✓ ${files} files, ${questions} questions, ${vizNames.size} visualisations — content looks good`);
