import type { Metadata, Viewport } from "next";
import "@fontsource/vazirmatn/400.css";
import "@fontsource/vazirmatn/500.css";
import "@fontsource/vazirmatn/700.css";
import "@fontsource/vazirmatn/800.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/500.css";
import "@/styles/globals.css";
import "@/styles/viz.css";
import SiteHeader from "@/components/SiteHeader";
import Highlights from "@/components/Highlights";
import SearchDialog from "@/components/SearchDialog";
import CodeCopy from "@/components/CodeCopy";

export const metadata: Metadata = {
  title: { default: "هندبوک مصاحبه‌ی فرانت‌اند", template: "%s · هندبوک مصاحبه‌ی فرانت‌اند" },
  description:
    "هندبوک و راهنمای کامل آمادگی مصاحبه‌ی فرانت‌اند به فارسی: JavaScript، TypeScript، React، Next.js، CSS، طراحی سیستم، بانک سؤال با پاسخ و تجربه‌ی مصاحبه در شرکت‌های ایرانی و بین‌المللی.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#b8f5d0" },
    { media: "(prefers-color-scheme: dark)", color: "#0d0f0e" },
  ],
};

// Set the saved theme before first paint to avoid a flash.
const themeScript = `try{var t=localStorage.getItem("fe-handbook:theme");if(t)document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <a className="skip" href="#main">
          پرش به محتوا
        </a>
        <SiteHeader />
        {children}
        <footer className="site-foot">
          <div className="site-foot-in">
            <p>
              محتوای آموزشی برای آمادگی مصاحبه. تجربه‌های مصاحبه خوداظهاری‌اند و فرایند شرکت‌ها تغییر می‌کند؛ قبل از هر
              مصاحبه قالب دقیق را از ریکروتر بپرسید.
            </p>
            <p>
              کد و محتوا اوپن‌سورس است؛ برای اصلاح یا افزودن مطلب، فایل Markdown مربوط را در پوشه‌ی <code>content</code>{" "}
              ویرایش کنید.
            </p>
            <p lang="en" dir="ltr">created by Amirhosein Moqaddasi</p>
          </div>
        </footer>
        <Highlights />
        <SearchDialog />
        <CodeCopy />
      </body>
    </html>
  );
}
