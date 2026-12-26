<div dir="rtl">

# هندبوک مصاحبه‌ی فرانت‌اند

هندبوک و راهنمای کامل آمادگی مصاحبه‌ی **Front-End** به فارسی، از JavaScript تا طراحی سیستم.

![صفحه‌ی اصلی](docs/screenshot-home.png)

## چه چیزی داخلش هست

- **هندبوک (۱۵ فصل):** JavaScript، TypeScript، React (رندر، Effect، performance)، TanStack Query، مدیریت state، Next.js با App Router، CSS، تست، HTTP و مرورگر، امنیت و دسترس‌پذیری، معماری، ابزار و مهارت مصاحبه. هر مبحث عمیق مدل ذهنی، trace قدم‌به‌قدم و «جواب ۶۰ ثانیه‌ای» دارد.
- **۱۷ تصویر تعاملی:** event loop، closure و scope chain، رندر React، key، چرخه‌ی cache در TanStack Query، مسیر درخواست در Next.js، box model، Flexbox، CORS، Core Web Vitals و…
- **راهنمای مصاحبه (۹ بخش):** فرایند مصاحبه در شرکت‌های ایرانی و ۱۵ شرکت بین‌المللی، طراحی سیستم با چارچوب RADIO، بانک ۱۰۳ سؤال مفهومی، ۲۷ سؤال پیاده‌سازی، ۱۳ سؤال UI Coding، ۱۴ مسئله‌ی الگوریتم، مصاحبه‌ی رفتاری و برنامه‌ی آمادگی ۴ و ۸ هفته‌ای.
- **۳۶۷ سؤال با پاسخ** که همه در یک سیستم پیشرفت مشترک‌اند: برای هر سؤال «بلد بودم / نصفه / بلد نبودم» بزنید و در صفحه‌ی «تمرین» با فیلتر سطح، شرکت و وضعیت مرور کنید.
- **هایلایت و یادداشت** روی هر متنی، با خروجی Markdown.
- جست‌وجوی سریع (<kbd>Ctrl</kbd>+<kbd>K</kbd>)، پوسته‌ی روشن و تیره، راست‌به‌چپ کامل و خوانا روی موبایل.

پیشرفت، هایلایت‌ها و یادداشت‌ها فقط در مرورگر خود کاربر (localStorage) ذخیره می‌شوند؛ سایت هیچ سروری ندارد و هیچ داده‌ای جایی ارسال نمی‌شود. فونت‌ها هم از خود سایت بارگذاری می‌شوند، نه از سرویس خارجی.

![یک فصل با تصویر تعاملی event loop](docs/screenshot-chapter.png)

## اجرا

نیاز: Node.js نسخه‌ی ۲۰.۹ یا بالاتر.

```bash
npm install
npm run dev          # http://localhost:3000
npm run build        # خروجی ایستا در پوشه‌ی out/
npm run start        # سرو کردن out/
npm run check:content
npm run test:exercises # اجرای پاسخ‌های ۵۴ تمرین از خود Markdown (Node.js 22.12+)
```

## انتشار

خروجی کاملاً ایستاست (`output: "export"`) و روی هر هاست ایستایی کار می‌کند.

- **GitHub Pages:** ورک‌فلوی `.github/workflows/deploy.yml` آماده است. در تنظیمات مخزن، بخش Pages، منبع را روی «GitHub Actions» بگذارید. چون سایت از مسیر `/<نام-مخزن>` سرو می‌شود، متغیر `BASE_PATH` خودکار تنظیم می‌شود.
- **Netlify / Cloudflare Pages / Vercel:** فرمان build را `npm run build` و پوشه‌ی خروجی را `out` بگذارید.
- برای مسیر فرعی دلخواه: `BASE_PATH=/my-path npm run build`.

## ساختار پروژه

```text
content/
  handbook/   فصل‌های هندبوک (Markdown)
  guide/      بخش‌های راهنمای مصاحبه (Markdown)
src/
  app/        صفحه‌ها (App Router)
  components/ سؤال، تصویر تعاملی، هایلایت، جست‌وجو، نوار ابزار و…
  lib/        بارگذاری محتوا، تبدیل Markdown، ذخیره‌ی پیشرفت
  viz/        موتور تصویرهای تعاملی (Vanilla JS)
  styles/
scripts/check-content.mjs   اعتبارسنجی محتوا
```

محتوا Markdown ساده است با چند directive برای سؤال‌ها، کادرها و تصویرهای تعاملی. توضیح کامل در [CONTRIBUTING.md](CONTRIBUTING.md) آمده است.

## مشارکت

اصلاح غلط، به‌روز کردن پاسخ‌ها، افزودن سؤال یا تجربه‌ی مصاحبه‌ی جدید خیلی ارزشمند است. لطفاً قبل از Pull Request، [راهنمای مشارکت](CONTRIBUTING.md) را بخوانید.

## یادداشت درباره‌ی محتوا

بخش شرکت‌ها بر اساس گزارش‌های عمومی (Glassdoor، سایت «تجربه»، ویرگول)، راهنماهای رسمی و راهنماهای آمادگی مثل GreatFrontEnd و Prepfully نوشته شده و منابع در انتهای بخش ۹ آمده‌اند. تجربه‌ها خوداظهاری‌اند و فرایند شرکت‌ها تغییر می‌کند؛ قبل از هر مصاحبه قالب دقیق را از ریکروتر بپرسید.

## مجوز

- کد: [MIT](LICENSE)
- محتوای پوشه‌ی `content/`: [CC BY-SA 4.0](content/LICENSE.md)

</div>

---

### English summary

A Persian (RTL) front-end interview handbook built with **Next.js 16** (App Router, static export). It contains a 15-chapter handbook (JavaScript → system design) with 17 interactive visualisations, plus an interview guide covering Iranian and international companies, the RADIO system-design framework, coding/UI/algorithm questions and behavioural prep — 367 questions with answers in total. Progress tracking, highlights with notes, and search all run client-side; nothing leaves the browser.

Content lives in plain Markdown under `content/` (see `CONTRIBUTING.md` for the small set of directives). `npm run dev` to develop, `npm run build` for a static site in `out/`.
