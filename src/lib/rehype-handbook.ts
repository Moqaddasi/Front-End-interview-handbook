/* eslint-disable @typescript-eslint/no-explicit-any */
import { visit, SKIP } from "unist-util-visit";
import { toString } from "hast-util-to-string";

const PERSIAN = /[؀-ۿ]/;

/** Wrap highlighted <pre> blocks in the "hl" frame and isolate Persian comments. */
export function rehypeCodeFrame() {
  return (tree: any) => {
    visit(tree, "element", (node: any, index: number | undefined, parent: any) => {
      if (node.tagName !== "pre" || !parent || typeof index !== "number") return;
      if (parent.properties?.className?.includes?.("hl")) return;
      const code = node.children?.find((c: any) => c.tagName === "code");
      const cls: string[] = [...(code?.properties?.className || []), ...(node.properties?.className || [])].map(String);
      const lang = (cls.find((c) => c.startsWith("language-")) || "").replace("language-", "");
      // Persian text inside code (mostly comments) reads right-to-left inside an isolate
      visit(node, "element", (span: any) => {
        if (span.tagName !== "span") return;
        const onlyText = span.children?.every((c: any) => c.type === "text");
        if (onlyText && PERSIAN.test(toString(span))) {
          span.properties = { ...(span.properties || {}), dir: "rtl" };
        }
      });
      node.properties = { ...(node.properties || {}), dir: "ltr", tabIndex: 0 };
      const frame = {
        type: "element",
        tagName: "div",
        properties: { className: ["hl"], dataLang: lang && lang !== "text" ? lang : undefined },
        children: [node],
      };
      parent.children[index] = frame;
      return SKIP;
    });
  };
}

/** Horizontal scroll wrapper for tables. */
export function rehypeTables() {
  return (tree: any) => {
    visit(tree, "element", (node: any, index: number | undefined, parent: any) => {
      if (node.tagName !== "table" || !parent || typeof index !== "number") return;
      if (parent.properties?.className?.includes?.("tw")) return;
      parent.children[index] = { type: "element", tagName: "div", properties: { className: ["tw"] }, children: [node] };
      return SKIP;
    });
  };
}

/**
 * Persian text with embedded Latin words needs bidi isolation, otherwise punctuation around
 * English terms jumps to the wrong side. Wrap every Latin run in prose with <bdi>.
 * Writers can therefore keep plain Markdown in /content.
 */
const RUN = /[0-9]*[A-Za-z][A-Za-z0-9_\-+#./@&'=:]*(?:[ ]+[0-9]*[A-Za-z0-9][A-Za-z0-9_\-+#./@&'=:]*)*/g;
const SKIP_TAGS = new Set(["code", "pre", "bdi", "kbd", "script", "style", "x-viz"]);

export function rehypeBidi() {
  return (tree: any) => {
    const walk = (node: any) => {
      if (!node.children) return;
      const out: any[] = [];
      for (const ch of node.children) {
        if (ch.type === "element") {
          if (!SKIP_TAGS.has(ch.tagName)) walk(ch);
          out.push(ch);
          continue;
        }
        if (ch.type !== "text" || !/[A-Za-z]/.test(ch.value) || !PERSIAN.test(collectText(node))) {
          out.push(ch);
          continue;
        }
        const v: string = ch.value;
        let last = 0;
        for (const m of v.matchAll(RUN)) {
          let run = m[0];
          // trailing ":" or "." usually belongs to the Persian sentence
          const trail = /[.:]+$/.exec(run)?.[0] ?? "";
          if (trail && run.length > trail.length) run = run.slice(0, -trail.length);
          const start = m.index!;
          if (start > last) out.push({ type: "text", value: v.slice(last, start) });
          out.push({ type: "element", tagName: "bdi", properties: {}, children: [{ type: "text", value: run }] });
          last = start + run.length;
        }
        if (last < v.length) out.push({ type: "text", value: v.slice(last) });
      }
      node.children = out;
    };
    walk(tree);
  };
}

function collectText(node: any): string {
  // whether the surrounding block contains Persian; cheap check on the parent only
  return toString(node);
}

/** Root-relative links written in Markdown ("/practice/") must respect BASE_PATH; external links open in a new tab. */
export function rehypeLinks() {
  const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
  return (tree: any) => {
    visit(tree, "element", (node: any) => {
      if (node.tagName !== "a") return;
      const href = String(node.properties?.href || "");
      if (href.startsWith("/") && !href.startsWith("//")) node.properties.href = base + href;
      else if (/^https?:\/\//.test(href)) {
        node.properties.target = "_blank";
        node.properties.rel = "noopener noreferrer";
      }
    });
  };
}
