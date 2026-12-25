"use client";

import Link from "next/link";
import { faNum, useMarks } from "@/lib/store";
import { Bidi } from "@/lib/bidi";

export type Tile = { href: string; label: string; title: string; ids: string[] };

export default function Ledger({ tiles }: { tiles: Tile[] }) {
  const marks = useMarks();
  return (
    <nav className="ledger" aria-label="فصل‌ها">
      {tiles.map((t) => {
        const total = t.ids.length;
        let k = 0,
          h = 0,
          n = 0;
        for (const id of t.ids) {
          const v = marks[id];
          if (v === "know") k++;
          else if (v === "half") h++;
          else if (v === "no") n++;
        }
        const pct = (x: number) => `${total ? (x / total) * 100 : 0}%`;
        return (
          <Link key={t.href} className="tile" href={t.href}>
            <span className="tn">{t.label || " "}</span>
            <span className="tt">
              <Bidi>{t.title}</Bidi>
            </span>
            {total ? (
              <>
                <span className="bar">
                  <i className="k" style={{ width: pct(k) }} />
                  <i className="h" style={{ width: pct(h) }} />
                  <i className="n" style={{ width: pct(n) }} />
                </span>
                <span className="tc">
                  {faNum(k + h + n)} از {faNum(total)} سؤال
                </span>
              </>
            ) : (
              <span className="tc">بدون سؤال پاسخ‌دار</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
