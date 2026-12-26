---
title: "ابزار، Git و Observability"
order: 14
chapter: 14
legacyId: "sec-tools"
---

سؤال‌های این فصل معمولاً کوتاه‌اند ولی نشان می‌دهند در پروژه‌ی واقعی و تیمی کار کرده‌ای.

## ۱۴.۱ Bundler و ابزار build

- **Webpack**: قدیمی‌ترین و قابل تنظیم‌ترین؛ همه چیز را bundle می‌کند. در development هم bundle می‌سازد، پس در پروژه‌ی بزرگ کند است.
- **Vite** در development کد برنامه را با ESM بومی مرورگر سرو می‌کند و وابستگی‌ها جداگانه پیش‌باندل می‌شوند. در Vite 8، Rolldown هم پیش‌باندل وابستگی و هم build نهایی را انجام می‌دهد. در نسل قبلی معمولاً esbuild و Rollup این نقش‌ها را داشتند. [مستندات Vite 8](https://vite.dev/blog/announcing-vite8)
- **Turbopack**: bundler نوشته‌شده با Rust برای Next.js، با محاسبه‌ی افزایشی.
- **HMR** (Hot Module Replacement): جایگزینی ماژول تغییرکرده بدون reload کامل صفحه، با حفظ state. در React با Fast Refresh.

## ۱۴.۲ کیفیت کد در CI

- **ESLint** (قوانین React hooks، jsx-a11y، plugin query) و **Prettier** برای فرمت یکسان.
- **TypeScript** با `tsc --noEmit` در CI.
- **husky و lint-staged**: lint و فرمت فقط روی فایل‌های تغییرکرده قبل از commit.
- **pipeline CI**: نصب با cache، سپس lint، type-check، تست، build، و E2E روی preview deploy.
- **Monorepo** (pnpm workspaces و Turborepo یا Nx): اشتراک design system، typeها و config بین چند اپ؛ cache کردن build و تست؛ اجرای فقط پروژه‌های تغییرکرده.

## ۱۴.۳ انتشار امن

- **Preview deploy** برای هر PR.
- **Feature flag**: کد در production هست ولی خاموش است؛ برای گروه کوچکی روشن می‌شود و با یک کلیک خاموش می‌شود. merge جدا از release.
- **انتشار تدریجی (canary)** و **rollback سریع** به نسخه‌ی قبلی.
- **Source map** برای Sentry آپلود شود ولی به صورت عمومی serve نشود.

## ۱۴.۴ Observability در فرانت

- **ردیابی خطا** (Sentry): خطای JS، Promise رد‌شده‌ی بی‌catch و خطای Error Boundary، با **source map** (stack trace خوانا)، **breadcrumbs** (کارهای کاربر قبل از خطا)، **release tag** (کدام نسخه) و محیط.
- **Performance**: Web Vitals کاربران واقعی (کتابخانه‌ی `web-vitals`)، زمان API و طول long taskها.
- **لاگ ساختاریافته و همبستگی**: یک request id در هدر، تا خطای فرانت را بشود در لاگ بک‌اند دنبال کرد.
- **حریم خصوصی**: توکن، رمز، موجودی، آدرس کیف پول و اطلاعات هویتی **قبل از ارسال scrub شوند** (`beforeSend`). session replay فقط با mask کردن ورودی‌ها.
- **هشدار**: افزایش نرخ خطا بعد از یک release باید هشدار بدهد.

## ۱۴.۵ Git و کار تیمی

- **merge**: یک commit ادغام می‌سازد و تاریخچه‌ی واقعی را حفظ می‌کند.
- **rebase**: commitهای شاخه را روی سر شاخه‌ی مقصد بازنویسی می‌کند و تاریخچه‌ی خطی می‌دهد. **روی شاخه‌ی مشترکی که دیگران از آن استفاده می‌کنند rebase نکن.**
- **squash merge**: همه‌ی commitهای PR یک commit می‌شوند؛ تاریخچه‌ی main تمیز می‌ماند.
- **حل conflict**: فهمیدن هر دو تغییر (نه انتخاب کورکورانه‌ی یکی)، اجرای تست بعد از حل، و در صورت تردید هماهنگی با نویسنده‌ی دیگر.
- **PR خوب**: کوچک و متمرکز؛ توضیح «چرا» نه فقط «چه»؛ اسکرین‌شات برای تغییر UI؛ تست؛ لینک به issue.
- **Code review**: سؤال پرسیدن به جای دستور دادن؛ تمرکز روی درستی، خوانایی و ریسک، نه سلیقه (سلیقه کار Prettier و lint است)؛ تأیید سریع چیزهای کوچک.
- **Conventional commits** (`feat:`، `fix:`) برای changelog خودکار.

### تمرین انتشار تدریجی

یک تغییر در checkout را با feature flag برای گروه کوچکی از کاربران فعال کن. قبل از انتشار نرخ خطای ثبت سفارش، نرخ تکمیل و p75 INP فعلی را مشخص کن و سقف قابل قبول تغییر را با تیم توافق کن. اگر خطا از سقف گذشت، اول flag را خاموش کن و سپس نسخه، درخواست و مرورگرهای درگیر را از روی telemetry بررسی کن. جداگانه توضیح بده با تبی که HTML قدیمی دارد و chunk حذف‌شده می‌خواهد چه می‌کنی. یک گزینه نگه‌داری فایل‌های hashدار نسخه‌ی قبلی در دوره‌ی گذار است.

## سؤالات مصاحبه — فصل ۱۴

:::question{id="tools-4204e0ee" level="mid"}
#### Vite، Webpack و Turbopack چه فرقی دارند؟ چرا Vite در development سریع است؟

Webpack ماژول‌ها را در توسعه هم از مسیر bundler پردازش می‌کند. Vite کد توسعه را به صورت ESM سرو می‌کند و وابستگی‌ها را جدا پیش‌باندل می‌کند. Vite 8 برای پیش‌باندل و build از Rolldown استفاده می‌کند. هزینه‌ی شروع و HMR به اندازه و ساختار گراف ماژول‌ها و تنظیمات بستگی دارد. Turbopack ابزار مبتنی بر Rust برای Next.js با پردازش افزایشی است.

:::

:::question{id="tools-b0cf75d9" level="mid"}
#### یک pipeline CI مناسب برای پروژه‌ی فرانت چه مراحلی دارد؟

نصب وابستگی‌ها با cache؛ lint (ESLint) و بررسی فرمت (Prettier)؛ type-check با `tsc --noEmit`؛ تست unit و integration؛ build؛ deploy به محیط preview؛ E2E با Playwright روی preview؛ و بررسی bundle size و Lighthouse برای جلوگیری از عقب‌گرد. روی merge به main: انتشار تدریجی یا با feature flag و آپلود source map به Sentry. در monorepo فقط پروژه‌های تغییرکرده اجرا می‌شوند.

:::

:::question{id="tools-ac6565bb" level="mid"}
#### خطای production را چطور پیدا و بازتولید می‌کنی؟

در Sentry stack trace خوانا (با source map)، breadcrumbs (کارهای کاربر قبل از خطا)، نسخه‌ی release، مرورگر و دستگاه را می‌بینم و بررسی می‌کنم که از کدام release شروع شده. با request id آن را در لاگ بک‌اند دنبال می‌کنم. شرایط را بازتولید می‌کنم (همان مرورگر، throttling، داده‌ی مشابه)، بعد یک تست که خطا را نشان دهد می‌نویسم، درست می‌کنم و هشدار را بررسی می‌کنم. اگر شدید است، اول rollback یا خاموش کردن feature flag.

:::

:::question{id="tools-bb3ad959" level="senior"}
#### چه چیزی را لاگ نمی‌کنی؟

توکن و cookie، رمز عبور و کد 2FA، موجودی و جزئیات تراکنش، آدرس کیف پول، اطلاعات هویتی (کد ملی، شماره تلفن، ایمیل) و محتوای فرم‌ها. در Sentry با `beforeSend` و قوانین data scrubbing حذفشان می‌کنم و session replay را فقط با mask کامل ورودی‌ها فعال می‌کنم. علاوه بر الزام قانونی و اعتماد کاربر، لاگ خودش هدف حمله است.

:::

:::question{id="tools-377b335d" level="basic"}
#### merge و rebase چه فرقی دارند؟ کی squash می‌کنی؟

merge یک commit ادغام می‌سازد و تاریخچه‌ی واقعی را حفظ می‌کند. rebase commitهای شاخه را روی سر مقصد بازنویسی می‌کند و تاریخچه‌ی خطی و تمیز می‌دهد، ولی hashها عوض می‌شوند، پس روی شاخه‌ی مشترک نباید انجام شود. squash merge همه‌ی commitهای PR را یک commit در main می‌کند؛ وقتی commitهای میانی ارزش تاریخی ندارند («fix typo»، «wip») مفید است.

:::

:::question{id="tools-46af14b2" level="mid"}
#### Feature flag چه مشکلی را حل می‌کند؟

merge را از release جدا می‌کند: کد ناتمام یا پرریسک در main و production هست ولی خاموش است. می‌شود آن را برای تیم داخلی یا درصد کمی از کاربران روشن کرد و در صورت مشکل بدون deploy خاموش کرد. A/B test هم ممکن می‌شود و شاخه‌های طولانی‌مدت و conflictهای بزرگ کم می‌شوند. هزینه‌اش پیچیدگی است: flagهای قدیمی باید پاک شوند و هر دو مسیر تست شوند.

:::
