"use client";

import { faNum, useMarks } from "@/lib/store";

export default function DocProgress({ ids }: { ids: string[] }) {
  const marks = useMarks();
  const t = ids.length;
  const c = { know: 0, half: 0, no: 0 };
  for (const id of ids) {
    const v = marks[id];
    if (v) c[v]++;
  }
  const pct = (x: number) => `${(x / t) * 100}%`;
  return (
    <div className="docprog">
      <span className="bar" aria-hidden="true">
        <i className="k" style={{ width: pct(c.know) }} />
        <i className="h" style={{ width: pct(c.half) }} />
        <i className="n" style={{ width: pct(c.no) }} />
      </span>
      <span className="tc">
        {faNum(c.know + c.half + c.no)} از {faNum(t)} سؤال علامت خورده · بلد بودم {faNum(c.know)} · نصفه {faNum(c.half)} · بلد
        نبودم {faNum(c.no)}
      </span>
    </div>
  );
}
