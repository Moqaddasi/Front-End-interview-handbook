"use client";

import { faNum, useMarks } from "@/lib/store";

export default function Stats({ ids }: { ids: string[] }) {
  const marks = useMarks();
  let k = 0,
    h = 0,
    n = 0;
  for (const id of ids) {
    const v = marks[id];
    if (v === "know") k++;
    else if (v === "half") h++;
    else if (v === "no") n++;
  }
  return (
    <div className="stats" aria-live="polite">
      <span>
        <b>{faNum(k + h + n)}</b> از {faNum(ids.length)} سؤال علامت خورده
      </span>
      <span>
        بلد بودم <b className="c-know">{faNum(k)}</b>
      </span>
      <span>
        نصفه <b className="c-half">{faNum(h)}</b>
      </span>
      <span>
        بلد نبودم <b className="c-no">{faNum(n)}</b>
      </span>
    </div>
  );
}
