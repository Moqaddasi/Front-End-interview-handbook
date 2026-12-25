"use client";

import { useEffect, useRef } from "react";
import { Bidi } from "@/lib/bidi";

type Props = { name: string; label?: string; caption?: string };

/** Interactive figure: the vanilla engine is loaded and mounted only when scrolled into view. */
export default function Viz({ name, label, caption }: Props) {
  const fig = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const f = fig.current;
    const s = stage.current;
    if (!f || !s) return;
    let inst: { visible?: () => void; hidden?: () => void } | null = null;
    let loading = false;
    let disposed = false;
    const io = new IntersectionObserver(
      async ([en]) => {
        if (en.isIntersecting) {
          if (!inst && !loading) {
            loading = true;
            try {
              const { mountViz } = await import("@/viz/engine");
              if (disposed) return;
              s.replaceChildren();
              inst = mountViz(name, s, f);
            } catch (e) {
              console.error(e);
              s.textContent = "این تصویر بارگذاری نشد.";
              inst = {};
            }
          }
          inst?.visible?.();
        } else inst?.hidden?.();
      },
      { threshold: 0.35 },
    );
    io.observe(f);
    return () => {
      disposed = true;
      io.disconnect();
      inst?.hidden?.();
    };
  }, [name]);

  return (
    <figure className="viz" data-viz={name} ref={fig}>
      <div className="vz-head">
        <span className="vz-badge">تعاملی</span>
        <b>{label ? <Bidi>{label}</Bidi> : null}</b>
      </div>
      <div className="vz-stage" ref={stage}>
        <p className="vz-loading">در حال آماده‌سازی…</p>
      </div>
      {caption ? (
        <figcaption>
          <Bidi>{caption}</Bidi>
        </figcaption>
      ) : null}
    </figure>
  );
}
