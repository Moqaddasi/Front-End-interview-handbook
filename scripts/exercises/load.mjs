import { readFileSync } from "node:fs";

const banks = { C: "05-coding", U: "06-ui-coding", A: "07-algorithms" };
const questions = new Map();

for (const bank of Object.values(banks)) {
  const url = new URL(`../../content/guide/${bank}.md`, import.meta.url);
  const markdown = readFileSync(url, "utf8").replace(/\r\n/g, "\n");
  const starts = [...markdown.matchAll(/^:::question\{[^\n]*?\bn="([CUA]\d+)"[^\n]*$/gm)];
  for (const [i, match] of starts.entries()) {
    const section = markdown.slice(match.index, starts[i + 1]?.index ?? markdown.length);
    const blocks = [...section.matchAll(/^\x60{3}(?:js|jsx)\n([\s\S]*?)^\x60{3}[ \t]*$/gm)];
    if (questions.has(match[1]) || blocks.length !== 1) {
      throw new Error(`${bank} ${match[1]} باید دقیقاً یک قطعه‌کد قابل اجرا داشته باشد.`);
    }
    questions.set(match[1], blocks[0][1]);
  }
}

export function code(id) {
  if (!questions.has(id)) throw new Error(`Question ${id} was not found`);
  return questions.get(id);
}

export function ids(prefix) {
  return [...questions.keys()].filter((id) => id.startsWith(prefix));
}

export function evaluate(source, names, context = {}) {
  const keys = Object.keys(context);
  const load = new Function(...keys, `"use strict";\n${source}\nreturn { ${names.join(", ")} };`);
  return load(...Object.values(context));
}
