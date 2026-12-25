"use client";

import { useEffect, useState } from "react";

type T = "light" | "dark" | "auto";
const KEY = "fe-handbook:theme";
const LABEL: Record<T, string> = { auto: "پوسته: خودکار", light: "پوسته: روشن", dark: "پوسته: تیره" };
const ICON: Record<T, string> = { auto: "◐", light: "☀", dark: "☾" };

export default function ThemeToggle() {
  const [t, setT] = useState<T>("auto");
  useEffect(() => {
    const v = document.documentElement.dataset.theme as T | undefined;
    if (v === "light" || v === "dark") setT(v);
  }, []);
  const next = () => {
    const n: T = t === "auto" ? "dark" : t === "dark" ? "light" : "auto";
    setT(n);
    if (n === "auto") {
      delete document.documentElement.dataset.theme;
      try {
        localStorage.removeItem(KEY);
      } catch {}
    } else {
      document.documentElement.dataset.theme = n;
      try {
        localStorage.setItem(KEY, n);
      } catch {}
    }
  };
  return (
    <button type="button" className="iconbtn" onClick={next} aria-label={LABEL[t]} title={LABEL[t]}>
      <span aria-hidden="true">{ICON[t]}</span>
    </button>
  );
}
