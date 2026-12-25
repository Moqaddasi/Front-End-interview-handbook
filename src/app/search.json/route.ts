import { allDocs, COLLECTIONS, docHref } from "@/lib/content";

export const dynamic = "force-static";

/** Small static index for the client-side search dialog. */
export function GET() {
  const entries: { t: string; s: string; h: string; k: "doc" | "h" | "q" }[] = [];
  for (const d of allDocs()) {
    const href = docHref(d);
    const src = COLLECTIONS[d.collection].short;
    entries.push({ t: d.title, s: src, h: href, k: "doc" });
    for (const h of d.headings) entries.push({ t: h.text, s: `${src} · ${d.title}`, h: `${href}#${h.id}`, k: "h" });
    for (const q of d.questions) entries.push({ t: q.title, s: `${src} · ${d.title}`, h: `${href}#q-${q.id}`, k: "q" });
  }
  return Response.json(entries);
}
