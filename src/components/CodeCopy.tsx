"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/** Adds a copy button to every code frame on the page. */
export default function CodeCopy() {
  const path = usePathname();
  useEffect(() => {
    const frames = [...document.querySelectorAll<HTMLElement>(".hl")];
    const added: HTMLButtonElement[] = [];
    for (const f of frames) {
      if (f.querySelector(":scope > .copy")) continue;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "copy";
      b.textContent = "کپی";
      b.addEventListener("click", () => {
        const code = f.querySelector("pre")?.innerText ?? "";
        navigator.clipboard
          .writeText(code)
          .then(() => {
            b.textContent = "کپی شد";
            setTimeout(() => (b.textContent = "کپی"), 1400);
          })
          .catch(() => (b.textContent = "کپی نشد"));
      });
      f.appendChild(b);
      added.push(b);
    }
    return () => added.forEach((b) => b.remove());
  }, [path]);
  return null;
}
