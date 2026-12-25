import { Children, isValidElement, type ReactElement, type ReactNode } from "react";
import QuestionShell from "./QuestionShell";

const LEVELS = {
  basic: { label: "پایه", cls: "l1" },
  mid: { label: "میانی", cls: "l2" },
  senior: { label: "ارشد", cls: "l3" },
} as const;

type Props = {
  qid: string;
  level?: keyof typeof LEVELS;
  companies?: string;
  num?: number | string;
  children?: ReactNode;
};

/** Server component: splits the directive body into title + answer and hands both to the client shell. */
export default function Question({ qid, level = "mid", companies = "", num, children }: Props) {
  let title: ReactNode = null;
  let answer: ReactNode = null;
  for (const ch of Children.toArray(children)) {
    if (!isValidElement(ch)) continue;
    const el = ch as ReactElement<{ children?: ReactNode }>;
    if (el.type === "x-qtitle") title = el.props.children;
    else if (el.type === "x-qanswer") answer = el.props.children;
  }
  const lv = LEVELS[level] ?? LEVELS.mid;
  const tags = companies
    .split(/[،,]\s*/)
    .map((s) => s.trim())
    .filter(Boolean);
  return (
    <QuestionShell id={qid} levelLabel={lv.label} levelClass={lv.cls} num={num ?? ""} tags={tags} title={title}>
      {answer}
    </QuestionShell>
  );
}
