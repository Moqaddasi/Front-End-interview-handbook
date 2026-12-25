import Link from "next/link";

export default function NotFound() {
  return (
    <div className="page-in" id="main" style={{ paddingTop: 60 }}>
      <h1>این صفحه پیدا نشد</h1>
      <p>
        شاید آدرس عوض شده باشد. از <Link href="/">صفحه‌ی اصلی</Link> شروع کن یا با <kbd>Ctrl</kbd>+<kbd>K</kbd> جست‌وجو کن.
      </p>
    </div>
  );
}
