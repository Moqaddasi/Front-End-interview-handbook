/* eslint-disable @typescript-eslint/no-explicit-any */
import { visit, SKIP } from "unist-util-visit";
import { toString } from "hast-util-to-string";

/**
 * Content directives used in /content:
 *
 *   :::question{id="js-1" level="basic|mid|senior" companies="Google، Meta"}
 *   #### Question title
 *   answer markdown…
 *   :::
 *
 *   ::viz[Title]{name="event-loop" caption="…"}
 *   :::tip[Title] … :::      (also :::warn and :::note)
 *   :::steps  (an ordered/unordered list whose items start with **label**)
 *   :meta[small grey text]
 */
const CALLOUTS = new Set(["tip", "warn", "note"]);

function data(node: any, hName: string, hProperties: Record<string, unknown> = {}) {
  node.data = { ...(node.data || {}), hName, hProperties };
}

export function remarkHandbook() {
  return (tree: any, file: any) => {
    const ctx = (file?.data || {}) as { collection?: string; doc?: string };
    let qIndex = 0;
    visit(tree, (node: any, index: number | undefined, parent: any) => {
      if (node.type === "containerDirective" && node.name === "question") {
        qIndex++;
        const a = node.attributes || {};
        const kids = node.children as any[];
        const hi = kids.findIndex((k) => k.type === "heading");
        const heading = hi >= 0 ? kids[hi] : null;
        const rest = kids.filter((_, i) => i !== hi);
        const title = { type: "paragraph", children: heading ? heading.children : [], data: { hName: "x-qtitle" } };
        const answer = { type: "paragraph", children: rest, data: { hName: "x-qanswer" } };
        node.children = [title, answer];
        data(node, "x-question", {
          qid: a.id,
          level: a.level || "mid",
          companies: a.companies || "",
          num: a.n || qIndex,
          collection: ctx.collection,
          doc: ctx.doc,
        });
        return;
      }
      if (node.type === "leafDirective" && node.name === "viz") {
        const a = node.attributes || {};
        const label = node.children?.length ? (node.children as any[]).map((c) => c.value ?? toString(c)).join("") : "";
        node.children = [];
        data(node, "x-viz", { name: a.name, caption: a.caption || "", label });
        return;
      }
      if (node.type === "containerDirective" && CALLOUTS.has(node.name)) {
        const kids = node.children as any[];
        if (kids[0]?.data?.directiveLabel) {
          kids[0].data = { hName: "p", hProperties: { className: ["cot"] } };
        }
        data(node, "aside", { className: ["co", node.name] });
        return;
      }
      if (node.type === "containerDirective" && node.name === "steps") {
        data(node, "div", { className: ["steps"] });
        for (const list of node.children as any[]) {
          if (list.type !== "list") continue;
          list.data = { hProperties: { className: ["flow"] } };
          for (const item of list.children as any[]) {
            const para = item.children?.[0];
            if (para?.type === "paragraph" && para.children?.[0]?.type === "strong") {
              const who = para.children.shift();
              who.data = { hName: "span", hProperties: { className: ["who"] } };
              const first = para.children[0];
              if (first?.type === "text") first.value = first.value.replace(/^\s+/, "");
              para.data = { hName: "div" };
              item.children = [who, ...item.children];
            }
          }
        }
        return;
      }
      if (node.type === "containerDirective" && node.name === "chips") {
        data(node, "div", { className: ["chips"] });
        return;
      }
      if (node.type === "textDirective") {
        if (node.name === "meta") {
          data(node, "span", { className: ["meta"] });
          return;
        }
        // Not one of ours (e.g. "10:30" or "a:b" in prose) – turn it back into text.
        const label = node.children?.length ? `[${(node.children as any[]).map((c) => c.value ?? "").join("")}]` : "";
        const text = { type: "text", value: `:${node.name}${label}` };
        if (parent && typeof index === "number") {
          parent.children.splice(index, 1, text);
          return [SKIP, index];
        }
      }
      if ((node.type === "leafDirective" || node.type === "containerDirective") && !["question", "viz", "steps", "chips", ...CALLOUTS].includes(node.name)) {
        // unknown block directive: render children as a plain div
        data(node, "div");
      }
    });
  };
}
