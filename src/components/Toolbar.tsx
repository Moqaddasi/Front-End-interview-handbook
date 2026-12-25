"use client";

import { useEffect, useRef, useState } from "react";
import { resetMarks, setFilter, setReviewMode, toggleOpenAll, useUi, type Filter } from "@/lib/store";

const FILTERS: { f: Filter; label: string }[] = [
  { f: "all", label: "همه‌ی سؤال‌ها" },
  { f: "weak", label: "فقط ضعیف‌ها" },
  { f: "new", label: "علامت‌نخورده" },
];

export default function Toolbar() {
  const ui = useUi();
  const [armed, setArmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const opened = ui.openAll % 2 === 1;

  useEffect(() => {
    document.body.classList.toggle("qonly", ui.reviewMode);
    return () => document.body.classList.remove("qonly");
  }, [ui.reviewMode]);
  useEffect(() => () => setReviewMode(false), []);

  const onReset = () => {
    if (!armed) {
      setArmed(true);
      timer.current = setTimeout(() => setArmed(false), 3000);
      return;
    }
    clearTimeout(timer.current);
    setArmed(false);
    resetMarks();
  };

  return (
    <div className="tools">
      <div className="tools-in">
        <div className="seg" role="group" aria-label="فیلتر سؤال‌ها">
          {FILTERS.map((x) => (
            <button key={x.f} type="button" aria-pressed={ui.filter === x.f} onClick={() => setFilter(x.f)}>
              {x.label}
            </button>
          ))}
        </div>
        <button type="button" className="btn" aria-pressed={ui.reviewMode} onClick={() => setReviewMode(!ui.reviewMode)}>
          حالت مرور: فقط سؤال‌ها
        </button>
        <span className="sp" />
        <button type="button" className="btn" onClick={toggleOpenAll}>
          {opened ? "بستن همه‌ی پاسخ‌ها" : "باز کردن همه‌ی پاسخ‌ها"}
        </button>
        <button type="button" className="btn" onClick={onReset}>
          {armed ? "مطمئنی؟ دوباره بزن" : "پاک کردن همه‌ی علامت‌ها"}
        </button>
      </div>
    </div>
  );
}
