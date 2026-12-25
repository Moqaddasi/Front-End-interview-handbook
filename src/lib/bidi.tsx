import { Fragment, type ReactNode } from "react";

const RUN = /[0-9]*[A-Za-z][A-Za-z0-9_\-+#./@&'=:]*(?:[ ]+[0-9]*[A-Za-z0-9][A-Za-z0-9_\-+#./@&'=:]*)*/g;

/** Wrap Latin runs inside Persian text with <bdi> (for plain strings rendered from data). */
export function Bidi({ children }: { children: string }): ReactNode {
  const text = children ?? "";
  if (!/[A-Za-z]/.test(text) || !/[؀-ۿ]/.test(text)) return text;
  const out: ReactNode[] = [];
  let last = 0;
  let k = 0;
  for (const m of text.matchAll(RUN)) {
    let run = m[0];
    const trail = /[.:]+$/.exec(run)?.[0] ?? "";
    if (trail && run.length > trail.length) run = run.slice(0, -trail.length);
    const start = m.index ?? 0;
    if (start > last) out.push(text.slice(last, start));
    out.push(<bdi key={k++}>{run}</bdi>);
    last = start + run.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return <Fragment>{out}</Fragment>;
}
