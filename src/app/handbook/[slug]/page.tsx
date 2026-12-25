import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getDoc, getDocs } from "@/lib/content";
import DocPage from "@/components/DocPage";

type P = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return getDocs("handbook").map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  const d = getDoc("handbook", slug);
  return { title: d?.title, description: d?.description };
}

export default async function Page({ params }: P) {
  const { slug } = await params;
  const doc = getDoc("handbook", slug);
  if (!doc) notFound();
  return <DocPage doc={doc} />;
}
