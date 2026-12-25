import { Fragment, type ComponentType } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkDirective from "remark-directive";
import remarkRehype from "remark-rehype";
import rehypeSlug from "rehype-slug";
import rehypeShiki from "@shikijs/rehype";
import { toJsxRuntime, type Components } from "hast-util-to-jsx-runtime";
import { remarkHandbook } from "./remark-handbook";
import { rehypeBidi, rehypeCodeFrame, rehypeLinks, rehypeTables } from "./rehype-handbook";
import Question from "@/components/Question";
import Viz from "@/components/Viz";

const LANGS = ["js", "jsx", "ts", "tsx", "css", "html", "http", "bash", "json"] as const;

function processor() {
  return unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkDirective)
    .use(remarkHandbook)
    .use(remarkRehype)
    .use(rehypeSlug)
    .use(rehypeShiki, {
      themes: { light: "github-light", dark: "github-dark" },
      defaultColor: false,
      langs: [...LANGS],
      fallbackLanguage: "text",
      addLanguageClass: true,
    })
    .use(rehypeCodeFrame)
    .use(rehypeTables)
    .use(rehypeLinks)
    .use(rehypeBidi);
}

type AnyProps = Record<string, unknown>;

const components = {
  "x-question": Question as unknown as ComponentType<AnyProps>,
  "x-viz": Viz as unknown as ComponentType<AnyProps>,
} as unknown as Components;

export async function renderMarkdown(md: string, ctx: { collection: string; doc: string }) {
  const p = processor();
  const mdast = p.parse(md);
  const hast = await p.run(mdast, { data: ctx } as never);
  return toJsxRuntime(hast as never, { Fragment, jsx: jsx as never, jsxs: jsxs as never, components });
}
