import { allDocs, docHref } from "@/lib/content";
import Practice, { type Item } from "@/components/Practice";

export const metadata = { title: "تمرین" };

export default function Page() {
  const items: Item[] = allDocs().flatMap((d) =>
    d.questions.map((q) => ({
      id: q.id,
      title: q.title,
      level: q.level,
      companies: q.companies,
      collection: d.collection,
      docTitle: d.title,
      section: q.heading,
      href: `${docHref(d)}#q-${q.id}`,
    })),
  );
  const companies = [...new Set(items.flatMap((i) => i.companies))].sort((a, b) => a.localeCompare(b, "fa"));
  return <Practice items={items} companies={companies} />;
}
