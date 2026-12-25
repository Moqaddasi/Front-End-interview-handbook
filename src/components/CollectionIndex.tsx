import Link from "next/link";
import { COLLECTIONS, docHref, getDocs, type Collection } from "@/lib/content";
import Ledger from "./Ledger";

export default function CollectionIndex({ collection }: { collection: Collection }) {
  const col = COLLECTIONS[collection];
  const docs = getDocs(collection);
  const tiles = docs.map((d) => ({
    href: docHref(d),
    label: d.number ? `${collection === "handbook" ? "فصل" : "بخش"} ${d.number.toLocaleString("fa-IR")}` : "",
    title: d.title,
    ids: d.questions.map((q) => q.id),
  }));
  const other: Collection = collection === "handbook" ? "guide" : "handbook";
  return (
    <>
      <section className="top" id="main">
        <div className="top-in">
          <h1>{col.title}</h1>
          <p className="sub">{col.blurb}</p>
          <Ledger tiles={tiles} />
        </div>
      </section>
      <div className="page-in">
        <p>
          شروع از{" "}
          <Link href={docHref(docs[0])}>{docs[0].title}</Link> را پیشنهاد می‌کنیم. بخش دیگر سایت:{" "}
          <Link href={`${COLLECTIONS[other].href}/`}>{COLLECTIONS[other].title}</Link>.
        </p>
      </div>
    </>
  );
}
