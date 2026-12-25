import Link from "next/link";
import ThemeToggle from "./ThemeToggle";
import HeaderActions from "./HeaderActions";

export default function SiteHeader() {
  return (
    <header className="site-head">
      <div className="site-head-in">
        <Link href="/" className="brand">
          <span className="brand-mark" aria-hidden="true">
            {"</>"}
          </span>
          <span>هندبوک مصاحبه‌ی فرانت‌اند</span>
        </Link>
        <nav className="site-nav" aria-label="بخش‌های اصلی">
          <Link href="/handbook/">هندبوک</Link>
          <Link href="/guide/">راهنمای مصاحبه</Link>
          <Link href="/practice/">تمرین</Link>
        </nav>
        <span className="sp" />
        <HeaderActions />
        <ThemeToggle />
      </div>
    </header>
  );
}
