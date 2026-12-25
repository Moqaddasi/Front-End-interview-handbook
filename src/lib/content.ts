import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import GithubSlugger from "github-slugger";

export type Collection = "handbook" | "guide";
export type Level = "basic" | "mid" | "senior";

export interface QuestionMeta {
  id: string;
  level: Level;
  title: string; // plain text (markdown stripped)
  titleMd: string;
  companies: string[];
  collection: Collection;
  doc: string; // slug of the document it lives in
  heading: string; // nearest preceding h2, for context
}

export interface Doc {
  collection: Collection;
  slug: string;
  title: string;
  order: number;
  number?: number; // chapter number (handbook) or part number (guide)
  description?: string;
  body: string;
  questions: QuestionMeta[];
  headings: { depth: number; text: string; id: string }[];
}

const ROOT = path.join(process.cwd(), "content");

export const COLLECTIONS: Record<Collection, { title: string; short: string; href: string; blurb: string }> = {
  handbook: {
    title: "هندبوک",
    short: "هندبوک",
    href: "/handbook",
    blurb: "۱۵ فصل عمیق از JavaScript تا طراحی سیستم؛ هر فصل با توضیح، کد، تصویر تعاملی و سؤال‌های مصاحبه با پاسخ.",
  },
  guide: {
    title: "راهنمای مصاحبه",
    short: "راهنما",
    href: "/guide",
    blurb: "فرایند مصاحبه در شرکت‌های ایرانی و بین‌المللی، طراحی سیستم با RADIO، بانک سؤال، کدنویسی، UI، الگوریتم و رفتاری.",
  },
};

export function plain(md: string): string {
  // Code spans are literal: keep them out of the other rules, otherwise `<Link>` or `i<3` is
  // treated as an HTML tag and stripped (breaking heading slugs and question titles).
  const code: string[] = [];
  return md
    .replace(/`([^`]+)`/g, (_, c: string) => `\u0000${code.push(c) - 1}\u0000`)
    .replace(/:meta\[((?:\\.|[^\]])*)\]/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/\\([*_`[\]<>\\])/g, "$1")
    .replace(/\u0000(\d+)\u0000/g, (_, i: string) => code[Number(i)])
    .trim();
}

function parseAttrs(s: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of s.matchAll(/(\w+)="([^"]*)"/g)) out[m[1]] = m[2];
  return out;
}

function extract(collection: Collection, slug: string, body: string) {
  const questions: QuestionMeta[] = [];
  const headings: { depth: number; text: string; id: string }[] = [];
  const slugger = new GithubSlugger();
  const lines = body.split("\n");
  let h2 = "";
  let inCode = false;
  let qTitleNext = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^(`{3,})/.test(line)) inCode = !inCode;
    if (inCode) continue;
    const h = /^(#{1,6}) (.+)$/.exec(line);
    if (h) {
      if (qTitleNext) {
        qTitleNext = false; // question titles are not rendered as headings
      } else {
        const text = plain(h[2]);
        const id = slugger.slug(text);
        if (h[1].length <= 3) headings.push({ depth: h[1].length, text, id });
        if (h[1].length === 2) h2 = text;
      }
    } else if (line.trim()) {
      qTitleNext = false;
    }
    const q = /^:::question\{(.*)\}\s*$/.exec(line);
    if (q) {
      qTitleNext = true;
      const a = parseAttrs(q[1]);
      let j = i + 1;
      while (j < lines.length && !lines[j].trim()) j++;
      const t = /^#### (.+)$/.exec(lines[j] || "");
      const titleMd = t ? t[1] : "";
      questions.push({
        id: a.id,
        level: (a.level as Level) || "mid",
        title: plain(titleMd),
        titleMd,
        companies: a.companies ? a.companies.split(/[،,]\s*/).map((s) => s.trim()).filter(Boolean) : [],
        collection,
        doc: slug,
        heading: h2,
      });
    }
  }
  return { questions, headings };
}

const cache = new Map<Collection, Doc[]>();

export function getDocs(collection: Collection): Doc[] {
  const hit = cache.get(collection);
  if (hit && process.env.NODE_ENV === "production") return hit;
  const dir = path.join(ROOT, collection);
  const docs = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .map((file) => {
      const raw = fs.readFileSync(path.join(dir, file), "utf8");
      const { data, content } = matter(raw);
      const slug = file.replace(/\.md$/, "");
      const { questions, headings } = extract(collection, slug, content);
      return {
        collection,
        slug,
        title: String(data.title),
        order: Number(data.order ?? 0),
        number: data.chapter ?? data.part,
        description: data.description || undefined,
        body: content,
        questions,
        headings,
      } satisfies Doc;
    })
    .sort((a, b) => a.order - b.order);
  cache.set(collection, docs);
  return docs;
}

export function getDoc(collection: Collection, slug: string): Doc | undefined {
  return getDocs(collection).find((d) => d.slug === slug);
}

export function allDocs(): Doc[] {
  return [...getDocs("handbook"), ...getDocs("guide")];
}

export function allQuestions(): QuestionMeta[] {
  return allDocs().flatMap((d) => d.questions);
}

export function docHref(d: Pick<Doc, "collection" | "slug">) {
  return `${COLLECTIONS[d.collection].href}/${d.slug}/`;
}

export function docLabel(d: Doc) {
  if (d.collection === "handbook") return d.number ? `فصل ${fa(d.number)}` : "";
  return d.number ? `بخش ${fa(d.number)}` : "";
}

export function fa(n: number | string) {
  return String(n).replace(/\d/g, (c) => "۰۱۲۳۴۵۶۷۸۹"[Number(c)]);
}

/** Neighbours in reading order across both collections. */
export function neighbours(d: Doc) {
  const list = allDocs();
  const i = list.findIndex((x) => x.collection === d.collection && x.slug === d.slug);
  return { prev: i > 0 ? list[i - 1] : undefined, next: i < list.length - 1 ? list[i + 1] : undefined };
}
