import Link from "next/link";
import { allQuestions, COLLECTIONS, docHref, getDocs } from "@/lib/content";
import Ledger from "@/components/Ledger";
import Stats from "@/components/Stats";

export default function Home() {
  const all = allQuestions();
  const ledger = (c: "handbook" | "guide") =>
    getDocs(c).map((d) => ({
      href: docHref(d),
      label: d.number ? `${c === "handbook" ? "فصل" : "بخش"} ${d.number.toLocaleString("fa-IR")}` : "",
      title: d.title,
      ids: d.questions.map((q) => q.id),
    }));
  const hb = getDocs("handbook");
  const gd = getDocs("guide");
  return (
    <>
      <section className="top" id="main">
        <div className="top-in">
          <h1>هندبوک مصاحبه‌ی Front-End</h1>
          <p className="sub">
            از JavaScript تا طراحی سیستم؛ توضیح کامل، کد، تصویرهای تعاملی و{" "}
            {all.length.toLocaleString("fa-IR")} سؤال مصاحبه با پاسخ، به‌همراه تجربه‌ی مصاحبه در شرکت‌های ایرانی و بین‌المللی.
          </p>
          <Stats ids={all.map((q) => q.id)} />
          <h2 className="lh">{COLLECTIONS.handbook.title}</h2>
          <Ledger tiles={ledger("handbook")} />
          <h2 className="lh">{COLLECTIONS.guide.title}</h2>
          <Ledger tiles={ledger("guide")} />
        </div>
      </section>
      <div className="page-in home">
        <div className="cards">
          <div className="card">
            <p className="ct">۱. یاد بگیر</p>
            <p>
              فصل‌های <Link href={docHref(hb[1])}>هندبوک</Link> را به ترتیب بخوان. هر مبحث عمیق مدل ذهنی، trace قدم‌به‌قدم و «جواب ۶۰
              ثانیه‌ای» دارد. اول <Link href={docHref(hb[0])}>راهنمای استفاده</Link> را ببین.
            </p>
          </div>
          <div className="card">
            <p className="ct">۲. خودت را بسنج</p>
            <p>
              زیر هر سؤال بزن «بلد بودم»، «نصفه» یا «بلد نبودم». پیشرفتت در همین مرورگر ذخیره می‌شود و در{" "}
              <Link href="/practice/">صفحه‌ی تمرین</Link> می‌توانی فقط ضعیف‌ها را مرور کنی.
            </p>
          </div>
          <div className="card">
            <p className="ct">۳. برای مصاحبه آماده شو</p>
            <p>
              <Link href={docHref(gd[1])}>فرایند شرکت‌ها</Link>، <Link href={docHref(gd[3])}>طراحی سیستم با RADIO</Link> و{" "}
              <Link href={docHref(gd[gd.length - 1])}>برنامه‌ی ۴ و ۸ هفته‌ای</Link> را از راهنمای مصاحبه بخوان.
            </p>
          </div>
        </div>
        <p className="hint">
          متنی را انتخاب کن تا «هایلایت» شود؛ همه‌ی هایلایت‌ها و یادداشت‌ها از دکمه‌ی ✎ بالای صفحه قابل مرور و خروجی گرفتن (Markdown)
          هستند. با <kbd>Ctrl</kbd>+<kbd>K</kbd> در کل محتوا جست‌وجو کن.
        </p>
      </div>
    </>
  );
}
