"use client";

import { useEffect } from "react";

/** Highlights the current h2 in the sidebar table of contents. */
export default function RailSpy() {
  useEffect(() => {
    const items = [...document.querySelectorAll<HTMLLIElement>(".rail-toc li[data-for]")];
    if (!items.length) return;
    const targets = items.map((li) => document.getElementById(li.dataset.for!)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) {
          if (en.isIntersecting) {
            items.forEach((li) => li.classList.toggle("on", li.dataset.for === en.target.id));
          }
        }
      },
      { rootMargin: "-15% 0px -75% 0px" },
    );
    targets.forEach((t) => io.observe(t));
    return () => io.disconnect();
  }, []);
  return null;
}
