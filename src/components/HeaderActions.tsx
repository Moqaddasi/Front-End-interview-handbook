"use client";

import { useEffect, useState } from "react";

/** Search and highlights buttons; both open global dialogs through custom events. */
export default function HeaderActions() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const on = (e: Event) => setCount((e as CustomEvent<number>).detail);
    window.addEventListener("hl:count", on);
    window.dispatchEvent(new Event("hl:ping"));
    return () => window.removeEventListener("hl:count", on);
  }, []);
  return (
    <>
      <button type="button" className="searchbtn" onClick={() => window.dispatchEvent(new Event("search:open"))}>
        <span aria-hidden="true">⌕</span> جست‌وجو <kbd>Ctrl K</kbd>
      </button>
      <button
        type="button"
        className="iconbtn hlbtn"
        onClick={() => window.dispatchEvent(new Event("hl:open"))}
        aria-label={`هایلایت‌ها (${count.toLocaleString("fa-IR")})`}
        title="هایلایت‌ها"
      >
        <span aria-hidden="true">✎</span>
        {count > 0 && <span className="badge">{count.toLocaleString("fa-IR")}</span>}
      </button>
    </>
  );
}
