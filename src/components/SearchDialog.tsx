"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bidi } from "@/lib/bidi";

type Entry = { t: string; s: string; h: string; k: "doc" | "h" | "q" };
const KIND = { doc: "صفحه", h: "بخش", q: "سؤال" };

// Persian/Arabic letter variants and ZWNJ should not break matching.
const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[‌ً-ْ]/g, "")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/\s+/g, " ");

export default function SearchDialog() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [data, setData] = useState<Entry[] | null>(null);
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    const o = () => setOpen(true);
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName)) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("search:open", o);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("search:open", o);
      window.removeEventListener("keydown", key);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    setTimeout(() => input.current?.focus(), 0);
    if (!data)
      fetch(`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/search.json`)
        .then((r) => r.json())
        .then(setData)
        .catch(() => setData([]));
  }, [open, data]);

  const results = useMemo(() => {
    if (!data) return [];
    const terms = norm(q).trim().split(" ").filter(Boolean);
    if (!terms.length) return data.filter((e) => e.k === "doc").slice(0, 30);
    const scored: { e: Entry; s: number }[] = [];
    for (const e of data) {
      const t = norm(e.t);
      if (!terms.every((w) => t.includes(w))) continue;
      let s = e.k === "doc" ? 3 : e.k === "h" ? 2 : 1;
      if (t.startsWith(terms[0])) s += 2;
      scored.push({ e, s: s - t.length / 200 });
    }
    return scored
      .sort((a, b) => b.s - a.s)
      .slice(0, 40)
      .map((x) => x.e);
  }, [data, q]);

  useEffect(() => setSel(0), [q]);

  if (!open) return null;
  const go = (e: Entry) => {
    setOpen(false);
    setQ("");
    router.push(e.h);
  };
  return (
    <div className="sdlg" role="dialog" aria-modal="true" aria-label="جست‌وجو" onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}>
      <div className="sbox">
        <input
          ref={input}
          type="search"
          value={q}
          placeholder="جست‌وجو در فصل‌ها، بخش‌ها و سؤال‌ها…"
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(false);
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setSel((s) => Math.min(results.length - 1, s + 1));
            }
            if (e.key === "ArrowUp") {
              e.preventDefault();
              setSel((s) => Math.max(0, s - 1));
            }
            if (e.key === "Enter" && results[sel]) go(results[sel]);
          }}
        />
        <ul className="sres">
          {data === null && <li className="sempty">در حال بارگذاری…</li>}
          {data && !results.length && <li className="sempty">چیزی پیدا نشد.</li>}
          {results.map((e, i) => (
            <li key={e.h + i}>
              <button type="button" className={i === sel ? "on" : undefined} onMouseEnter={() => setSel(i)} onClick={() => go(e)}>
                <span className={`sk k-${e.k}`}>{KIND[e.k]}</span>
                <span className="st">
                  <Bidi>{e.t}</Bidi>
                </span>
                <span className="ss">
                  <Bidi>{e.s}</Bidi>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
