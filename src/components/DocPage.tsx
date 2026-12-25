import Link from "next/link";
import { COLLECTIONS, docHref, docLabel, getDocs, neighbours, type Doc } from "@/lib/content";
import { renderMarkdown } from "@/lib/markdown";
import { Bidi } from "@/lib/bidi";
import Toolbar from "./Toolbar";
import DocProgress from "./DocProgress";
import RailSpy from "./RailSpy";

export default async function DocPage({ doc }: { doc: Doc }) {
  const content = await renderMarkdown(doc.body, { collection: doc.collection, doc: doc.slug });
  const { prev, next } = neighbours(doc);
  const col = COLLECTIONS[doc.collection];
  const label = docLabel(doc);
  const h2s = doc.headings.filter((h) => h.depth === 2);
  const ids = doc.questions.map((q) => q.id);
  return (
    <>
      <div className="doc-top">
        <div className="doc-top-in">
          <p className="kicker">
            <Link href={`${col.href}/`}>{col.title}</Link>
            {label ? <> · {label}</> : null}
          </p>
          <h1>
            <Bidi>{doc.title}</Bidi>
          </h1>
          {doc.description ? (
            <p className="sub">
              <Bidi>{doc.description}</Bidi>
            </p>
          ) : null}
          {ids.length > 0 && <DocProgress ids={ids} />}
        </div>
      </div>
      {ids.length > 0 && <Toolbar />}
      <div className="wrap">
        <aside className="rail" aria-label="فهرست این صفحه">
          {h2s.length > 0 && (
            <>
              <p className="rail-h">در این صفحه</p>
              <ol className="rail-toc">
                {h2s.map((h) => (
                  <li key={h.id} data-for={h.id}>
                    <a href={`#${h.id}`}>
                      <Bidi>{h.text}</Bidi>
                    </a>
                  </li>
                ))}
              </ol>
            </>
          )}
          {(["handbook", "guide"] as const).map((c) => (
            <div key={c} className="rail-group">
              <p className="rail-h">{COLLECTIONS[c].title}</p>
              <ol className="rail-docs">
                {getDocs(c).map((d) => (
                  <li key={d.slug} className={d.slug === doc.slug && c === doc.collection ? "cur" : undefined}>
                    <Link href={docHref(d)} aria-current={d.slug === doc.slug && c === doc.collection ? "page" : undefined}>
                      {d.number ? <span className="num">{d.number.toLocaleString("fa-IR")}</span> : null}
                      <Bidi>{d.title}</Bidi>
                    </Link>
                    {d.questions.length > 0 && <span className="cnt">{d.questions.length.toLocaleString("fa-IR")}</span>}
                  </li>
                ))}
              </ol>
            </div>
          ))}
          <RailSpy />
        </aside>
        <main id="main">
          <article className="chap prose" id={`doc-${doc.collection}-${doc.slug}`} data-doc={`${doc.collection}/${doc.slug}`} data-title={doc.title}>
            {content}
          </article>
          <nav className="pager" aria-label="صفحه‌ی قبلی و بعدی">
            {prev ? (
              <Link href={docHref(prev)} className="pg prev">
                <small>قبلی · {COLLECTIONS[prev.collection].short}</small>
                <span>
                  <Bidi>{prev.title}</Bidi>
                </span>
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link href={docHref(next)} className="pg next">
                <small>بعدی · {COLLECTIONS[next.collection].short}</small>
                <span>
                  <Bidi>{next.title}</Bidi>
                </span>
              </Link>
            ) : (
              <span />
            )}
          </nav>
        </main>
      </div>
    </>
  );
}
