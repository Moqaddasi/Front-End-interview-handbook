"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { exportMarks, faNum, importMarks, setMark, useMarks, type Mark } from "@/lib/store";
import { Bidi } from "@/lib/bidi";

export type Item = {
  id: string;
  title: string;
  level: "basic" | "mid" | "senior";
  companies: string[];
  collection: "handbook" | "guide";
  docTitle: string;
  section: string;
  href: string;
};

const LV = { basic: ["پایه", "l1"], mid: ["میانی", "l2"], senior: ["ارشد", "l3"] } as const;
type MarkFilter = "all" | "weak" | "new" | "know";
const MARKS: { v: Mark; label: string }[] = [
  { v: "know", label: "بلد بودم" },
  { v: "half", label: "نصفه" },
  { v: "no", label: "بلد نبودم" },
];

export default function Practice({ items, companies }: { items: Item[]; companies: string[] }) {
  const marks = useMarks();
  const [mf, setMf] = useState<MarkFilter>("all");
  const [level, setLevel] = useState<"all" | Item["level"]>("all");
  const [src, setSrc] = useState<"all" | Item["collection"]>("all");
  const [company, setCompany] = useState("");
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return items.filter((it) => {
      const m = marks[it.id];
      if (mf === "weak" && m !== "half" && m !== "no") return false;
      if (mf === "new" && m) return false;
      if (mf === "know" && m !== "know") return false;
      if (level !== "all" && it.level !== level) return false;
      if (src !== "all" && it.collection !== src) return false;
      if (company && !it.companies.includes(company)) return false;
      if (needle && !`${it.title} ${it.section} ${it.docTitle}`.toLowerCase().includes(needle)) return false;
      return true;
    });
  }, [items, marks, mf, level, src, company, q]);

  const random = () => {
    if (!list.length) return;
    const it = list[Math.floor(Math.random() * list.length)];
    window.location.href = (process.env.NEXT_PUBLIC_BASE_PATH || "") + it.href;
  };

  const download = () => {
    const blob = new Blob([JSON.stringify(exportMarks(), null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "fe-handbook-progress.json";
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const upload = async (f: File) => {
    try {
      const n = importMarks(JSON.parse(await f.text()));
      setMsg(`${faNum(n)} علامت وارد شد.`);
    } catch {
      setMsg("فایل معتبر نبود.");
    }
  };

  const done = items.filter((i) => marks[i.id]).length;

  return (
    <>
      <section className="top" id="main">
        <div className="top-in">
          <h1>تمرین: همه‌ی سؤال‌ها در یک جا</h1>
          <p className="sub">
            {faNum(items.length)} سؤال از هندبوک و راهنمای مصاحبه. فیلتر کن، یکی را باز کن، جواب را بلند بگو و بعد خودت را علامت بزن.
            تا الان {faNum(done)} سؤال علامت خورده.
          </p>
          <div className="pfilters">
            <div className="seg" role="group" aria-label="وضعیت">
              {(
                [
                  ["all", "همه"],
                  ["weak", "ضعیف‌ها"],
                  ["new", "علامت‌نخورده"],
                  ["know", "بلد بودم"],
                ] as const
              ).map(([v, l]) => (
                <button key={v} type="button" aria-pressed={mf === v} onClick={() => setMf(v)}>
                  {l}
                </button>
              ))}
            </div>
            <div className="seg" role="group" aria-label="سطح">
              {(
                [
                  ["all", "همه‌ی سطح‌ها"],
                  ["basic", "پایه"],
                  ["mid", "میانی"],
                  ["senior", "ارشد"],
                ] as const
              ).map(([v, l]) => (
                <button key={v} type="button" aria-pressed={level === v} onClick={() => setLevel(v)}>
                  {l}
                </button>
              ))}
            </div>
            <div className="seg" role="group" aria-label="منبع">
              {(
                [
                  ["all", "هر دو"],
                  ["handbook", "هندبوک"],
                  ["guide", "راهنما"],
                ] as const
              ).map(([v, l]) => (
                <button key={v} type="button" aria-pressed={src === v} onClick={() => setSrc(v)}>
                  {l}
                </button>
              ))}
            </div>
            <select value={company} onChange={(e) => setCompany(e.target.value)} aria-label="شرکت">
              <option value="">همه‌ی شرکت‌ها</option>
              {companies.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input type="search" placeholder="جست‌وجو در عنوان سؤال‌ها…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="جست‌وجو" />
          </div>
        </div>
      </section>
      <div className="page-in practice">
        <div className="pbar">
          <span>
            {faNum(list.length)} سؤال
          </span>
          <span className="sp" />
          <button type="button" className="btn" onClick={random} disabled={!list.length}>
            یک سؤال تصادفی از همین فهرست
          </button>
          <button type="button" className="btn" onClick={download}>
            خروجی پیشرفت (JSON)
          </button>
          <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
            ورود پیشرفت
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            hidden
            onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
          />
          {msg && <span className="pmsg">{msg}</span>}
        </div>
        <ol className="plist">
          {list.map((it) => {
            const m = marks[it.id];
            return (
              <li key={it.id} className={m ? `m-${m}` : undefined}>
                <div className="pmeta">
                  <span className={`lvl ${LV[it.level][1]}`}>{LV[it.level][0]}</span>
                  <span className="psrc">
                    <Bidi>{it.docTitle}</Bidi>
                    {it.section ? (
                      <>
                        {" › "}
                        <Bidi>{it.section}</Bidi>
                      </>
                    ) : null}
                  </span>
                  {it.companies.length > 0 && (
                    <span className="qtags">
                      {it.companies.map((c) => (
                        <span className="qtag" key={c}>
                          {c}
                        </span>
                      ))}
                    </span>
                  )}
                </div>
                <Link href={it.href} className="ptitle">
                  <Bidi>{it.title}</Bidi>
                </Link>
                <div className="mk" role="group" aria-label="وضعیت این سؤال">
                  {MARKS.map((b) => (
                    <button key={b.v} type="button" data-v={b.v} aria-pressed={m === b.v} onClick={() => setMark(it.id, b.v)}>
                      {b.label}
                    </button>
                  ))}
                </div>
              </li>
            );
          })}
        </ol>
        {!list.length && <p className="empty">سؤالی با این فیلترها نیست.</p>}
      </div>
    </>
  );
}
