"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { setMark, useMarks, useUi, visible, faNum, type Mark } from "@/lib/store";

const BUTTONS: { v: Mark; label: string }[] = [
  { v: "know", label: "بلد بودم" },
  { v: "half", label: "نصفه" },
  { v: "no", label: "بلد نبودم" },
];

type Props = {
  id: string;
  levelLabel: string;
  levelClass: string;
  num: number | string;
  tags: string[];
  title: ReactNode;
  children: ReactNode;
};

export default function QuestionShell({ id, levelLabel, levelClass, num, tags, title, children }: Props) {
  const marks = useMarks();
  const ui = useUi();
  const ref = useRef<HTMLDetailsElement>(null);
  const v = marks[id];

  // deep link (#q-<id>) opens the answer
  useEffect(() => {
    const check = () => {
      if (ref.current && decodeURIComponent(location.hash) === `#q-${id}`) ref.current.open = true;
    };
    check();
    window.addEventListener("hashchange", check);
    return () => window.removeEventListener("hashchange", check);
  }, [id]);

  // "open all answers" toggle from the toolbar
  useEffect(() => {
    if (ui.openAll && ref.current) ref.current.open = ui.openAll % 2 === 1;
  }, [ui.openAll]);

  const cls = ["q", v ? `m-${v}` : "", visible(v, ui.filter) ? "" : "hide"].filter(Boolean).join(" ");
  return (
    <article className={cls} id={`q-${id}`} data-qid={id}>
      <div className="qh">
        <span className={`lvl ${levelClass}`}>{levelLabel}</span>
        {tags.length > 0 && (
          <span className="qtags" aria-label="گزارش‌شده در">
            {tags.map((t) => (
              <span key={t} className="qtag">
                {t}
              </span>
            ))}
          </span>
        )}
        <a className="qn" href={`#q-${id}`} aria-label="پیوند به این سؤال">
          {typeof num === "number" ? faNum(num) : /^\d+$/.test(num) ? faNum(Number(num)) : num}
        </a>
      </div>
      <h4 className="qt">{title}</h4>
      <details ref={ref}>
        <summary>نمایش پاسخ</summary>
        <div className="ans">{children}</div>
      </details>
      <div className="mk" role="group" aria-label="وضعیت این سؤال">
        {BUTTONS.map((b) => (
          <button key={b.v} type="button" data-v={b.v} aria-pressed={v === b.v} onClick={() => setMark(id, b.v)}>
            {b.label}
          </button>
        ))}
      </div>
    </article>
  );
}
