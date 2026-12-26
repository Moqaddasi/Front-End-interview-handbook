---
title: "معماری و طراحی سیستم فرانت‌اند"
order: 13
chapter: 13
legacyId: "sec-arch"
---

در سؤال‌های طراحی، جواب درست واحدی وجود ندارد و مصاحبه‌گر **روند فکر کردن** تو را می‌سنجد. داشتن یک چارچوب ثابت باعث می‌شود چیزی را جا نیندازی و آرام بمانی.

## ۱۳.۱ چارچوب پاسخ (RADIO)

1. **Requirements (نیازمندی‌ها)**، ۵ دقیقه: سؤال روشن‌کننده بپرس. چه کسی کاربر است؟ موبایل یا دسکتاپ؟ حجم داده؟ real-time لازم است؟ SEO مهم است؟ آفلاین؟ چندزبانه یا RTL؟ چه چیزی خارج از محدوده است؟
2. **Architecture (معماری)**: کامپوننت‌های اصلی و جریان داده را بکش. چه چیزی Server Component است و چه چیزی Client؟
3. **Data model و API**: شکل داده، endpointها، صفحه‌بندی، WebSocket و ساختار state.
4. **Interface (رابط کامپوننت‌ها)**: props، رویدادها و مالکیت state.
5. **Optimizations و موارد دیگر**: performance، خطا و حالت‌های لبه، دسترس‌پذیری، امنیت، تست و monitoring.

همیشه **trade-off** را بلند بگو: «این را انتخاب می‌کنم چون…، هزینه‌اش این است که…».

## ۱۳.۲ تقسیم صفحه به کامپوننت

معیارهای مرز یک کامپوننت:

- **یک مسئولیت** که بشود با یک اسم روشن توصیفش کرد.
- **state یا رفتار مستقل** دارد.
- **تکرار می‌شود** یا قابل استفاده‌ی مجدد است.
- **مرز تغییر**: بخشی که با سرعت متفاوت تغییر می‌کند (قیمت لحظه‌ای جدا از header).
- **مرز client و server** در Next.js.
- **مرز Suspense و Error Boundary**: واحدی که مستقل بارگذاری می‌شود یا مستقل خطا می‌دهد.

برای هر `div` کامپوننت نساز. کامپوننت خیلی کوچک هم به اندازه‌ی کامپوننت خیلی بزرگ مشکل دارد.

**مثال درس ۲۳** (صفحه‌ی لیست با جست‌وجو):

```text
MarketsPage            ← مالک search (والد مشترک ورودی و فهرست)؛ داده با useQuery
 ├─ SearchBox          ← controlled؛ value و onChange از والد
 ├─ MarketTable        ← rows را می‌گیرد (مشتق‌شده، نه state جدا)
 │   └─ MarketRow      ← memo؛ key = id
 └─ Pagination
```

## ۱۳.۳ ساختار پروژه

```text
src/
  app/                 ← routeهای Next.js
  features/
    markets/           ← هر چیزی که مربوط به بازارهاست کنار هم
      api.ts           ← queryKeys، fetchers، schemaهای Zod
      hooks.ts
      components/
      markets.test.tsx
    orders/
  shared/
    ui/                ← design system (Button، Modal، Table)
    lib/               ← decimal، format، http client
```

**ساختار بر اساس feature بهتر از ساختار بر اساس نوع فایل است** (`components/`، `hooks/`، `utils/` جدا)، چون تغییر یک ویژگی معمولاً در یک پوشه می‌ماند، مالکیت تیمی روشن است و حذف یک ویژگی ساده است. قاعده‌ی وابستگی: featureها از `shared` import می‌کنند، ولی `shared` از featureها import نمی‌کند، و featureها مستقیم در هم نفوذ نمی‌کنند.

## ۱۳.۴ Design system

- **Token**: رنگ، فاصله، تایپوگرافی، شعاع و سایه، به صورت CSS variable، و پشتیبانی تم و RTL.
- **کامپوننت‌های پایه با API پایدار**: variant و size به جای ده‌ها prop بولی؛ پشتیبانی `ref` و props بومی (`...rest`)؛ composition (`asChild` و slot).
- **دسترس‌پذیری در خود کامپوننت پایه**، تا همه‌ی مصرف‌کننده‌ها خودکار درست باشند.
- **Storybook** برای مستندسازی و تست visual؛ نسخه‌گذاری معنایی و changelog اگر بین چند اپ مشترک است.

## ۱۳.۵ طراحی کامل: صفحه‌ی ترید یک صرافی

**نیازمندی‌ها**: نمودار قیمت، order book (خرید و فروش)، معاملات اخیر، فرم خرید و فروش، سفارش‌های باز و تاریخچه، و موجودی. داده‌ی لحظه‌ای. دسکتاپ اولویت است و موبایل با تب. RTL. صدها پیام در ثانیه در بازار شلوغ.

**معماری**:

```text
TradePage (Server: shell، اطلاعات بازار، SEO)
 ├─ MarketHeader (Server + قیمت لحظه‌ای Client)
 ├─ <Suspense> PriceChart (Client؛ dynamic با ssr:false؛ کتابخانه‌ی نمودار)
 ├─ <Suspense> OrderBook (Client؛ store اختصاصی + virtualization)
 ├─ <Suspense> RecentTrades (Client)
 ├─ OrderForm (Client؛ RHF + Zod + decimal)
 └─ <Suspense> UserOrders (Client؛ Query + invalidation با رویداد WS)
```

**داده و real-time**:

- **یک اتصال WebSocket مشترک** (یک سرویس singleton خارج از React) با **multiplexing** کانال‌ها: `ticker`، `book` و `trades` برای بازار، و کانال خصوصی سفارش‌های کاربر.
- **snapshot با REST و delta با WebSocket**: هر پیام **sequence number** دارد. اگر شکافی دیده شود، snapshot تازه گرفته می‌شود و deltaهای بافرشده روی آن اعمال می‌شوند.
- **batch با `requestAnimationFrame`**: پیام‌ها در بافر جمع می‌شوند و حداکثر یک بار در هر فریم به store اعمال می‌شوند.
- **store خارج از React** (`useSyncExternalStore` یا Zustand) با selector، تا هر بخش فقط به داده‌ی خودش subscribe کند.
- **داده‌ی کاربر** (سفارش‌ها و موجودی) با TanStack Query؛ رویداد WebSocket مثل «سفارش پر شد» باعث invalidate یا `setQueryData` می‌شود.
- **قطع اتصال**: reconnect با backoff، نمایش وضعیت «اتصال قطع است؛ داده ممکن است قدیمی باشد»، و غیرفعال کردن ثبت سفارش در صورت لزوم.

::viz[مسیر داده در صفحه‌ی ترید]{name="trade-arch" caption="قدم‌به‌قدم ببین یک پیام قیمت از WebSocket تا ویجت چه مسیری را طی می‌کند و چرا صفحه با صدها پیام در ثانیه روان می‌ماند."}

**Performance**: virtualization و عمق محدود order book، memo روی ردیف‌ها، `tabular-nums`، Web Worker برای تجمیع سطوح قیمت (grouping)، lazy load نمودار و throttle نمایش.

**دقت عددی**: همه‌ی مقادیر string و محاسبه با decimal؛ tick size و step size از API؛ truncate برای موجودی.

**امنیت و درستی**: idempotency key برای سفارش، بدون optimistic، تأیید برای سفارش بزرگ، و اعتبارسنجی دوباره در سرور.

**دسترس‌پذیری و RTL**: اعداد و نمودار LTR، `aria-live` فقط برای رویدادهای سفارش، کیبورد در فرم، و رنگ به‌علاوه‌ی علامت.

**تست و monitoring**: unit برای decimal و محاسبه‌ی سفارش؛ integration برای فرم با MSW و WebSocket mock؛ E2E برای ثبت سفارش؛ RUM برای INP و Sentry برای خطا.

### پیگیری مصاحبه: شکاف در جریان سفارش‌ها

فرض کن snapshot بازار A تا شماره‌ی ۱۰۲ را دارد و در زمان بارگیری پیام‌های ۱۰۱، ۱۰۳، ۱۰۳ و ۱۰۵ به ترتیب می‌رسند. بعد کاربر به بازار B می‌رود و یک پاسخ قدیمی A برمی‌گردد. رفتار UI و ترتیب پردازش را روی تخته بنویس.

- ۱۰۱ قبل از snapshot است. ۱۰۳ را یک‌بار اعمال کن. چون ۱۰۴ غایب است، ۱۰۵ را به‌عنوان داده‌ی جاری نمایش نده؛ وضعیت کهنه را نشان بده و snapshot تازه بگیر.
- درخواست و پیام را با شناسه‌ی بازار و نسل subscription بررسی کن. پاسخ دیررس A نباید وضعیت B را تغییر دهد. برای پیام‌های حین بازیابی، حد تعداد و حداکثر عمر تعیین کن؛ در سرریز بافر را رها کن و از snapshot تازه شروع کن.
- پردازش پیام و زمان رسم را جدا کن. `requestAnimationFrame` در بیشتر مرورگرها در تب پس‌زمینه متوقف می‌شود. بازیابی را به رسیدن فریم بعدی وابسته نکن.
- این ترتیب را با زمان‌بندی دستی در تست بازپخش کن. نرخ شکاف، سرریز، زمان ماندن داده در وضعیت stale و زمان از reconnect تا اولین وضعیت معتبر را ثبت کن. اگر پروتکل به‌جای شماره‌ی تکی بازه‌ی sequence می‌دهد، شرط پیوستگی را با قرارداد API تطبیق بده.

## ۱۳.۶ طراحی‌های پرتکرار دیگر

**Autocomplete / Typeahead**: debounce؛ لغو درخواست قدیمی؛ cache نتایج بر اساس عبارت؛ حداقل طول؛ کیبورد (فلش‌ها، Enter، Escape)؛ الگوی ARIA combobox (`aria-activedescendant`)؛ highlight بخش منطبق؛ حالت‌های خالی و خطا؛ نتایج اخیر.

**فید یا لیست infinite scroll**: cursor pagination و `useInfiniteQuery`؛ IntersectionObserver روی sentinel؛ virtualization برای لیست طولانی؛ حفظ موقعیت اسکرول با back؛ فیلتر در URL؛ SSR صفحه‌ی اول برای SEO؛ تصاویر بهینه و lazy؛ skeleton.

**سیستم اعلان (toast + مرکز اعلان)**: صف toast با محدودیت تعداد و زمان؛ `aria-live`؛ اعلان‌های real-time با SSE یا WebSocket؛ وضعیت خوانده و نخوانده با Query؛ اعلان مرورگر با اجازه‌ی کاربر.

**داشبورد کیف پول**: فرمت ارزها با `Intl` و دقت هر ارز؛ تبدیل به ارز مرجع؛ حالت مخفی کردن موجودی؛ refresh دوره‌ای یا push؛ RTL؛ cache `no-store`.

**احراز هویت**: فرم ورود و 2FA؛ HttpOnly cookie؛ refresh خودکار با Promise مشترک؛ محافظت در middleware و data layer؛ logout همه‌ی تب‌ها؛ هدایت بعد از ورود به صفحه‌ی قبلی (با جلوگیری از open redirect).

## ۱۳.۷ مهاجرت تدریجی

برای مهاجرت از Pages Router به App Router، یا از Vue به React:

- **strangler pattern**: هر دو کنار هم اجرا می‌شوند و صفحه‌به‌صفحه منتقل می‌شوند (App Router و Pages Router در یک پروژه قابل جمع‌اند).
- از صفحه‌های کم‌خطر و پربازدید برای یادگیری شروع کن.
- لایه‌ی مشترک (API client، typeها، design token) را اول جدا کن.
- معیار موفقیت تعریف کن (Web Vitals، نرخ خطا) و feature flag برای برگشت سریع داشته باش.
- هیچ‌وقت «بازنویسی کامل و توقف ویژگی‌ها» را پیشنهاد نکن.

## سؤالات مصاحبه — فصل ۱۳

:::question{id="arch-1d192698" level="basic"}
#### مرز یک کامپوننت را چگونه انتخاب می‌کنی؟

کامپوننت جدا می‌شود وقتی یک مسئولیت روشن با اسم مشخص دارد، state یا رفتار مستقل دارد، تکرار می‌شود، با سرعت متفاوتی تغییر می‌کند (قیمت لحظه‌ای جدا از بقیه، برای محدود کردن رندر)، یا مرز client و server یا Suspense و Error Boundary است. برای هر div کامپوننت نمی‌سازم؛ کامپوننت بیش از حد ریز هم دنبال کردن داده و props را سخت می‌کند.

:::

:::question{id="arch-d7c2f222" level="basic"}
#### search باید در کدام کامپوننت بماند؟ آیا rows باید state جدا شود؟

در نزدیک‌ترین والد مشترک SearchBox و MarketTable، یعنی صفحه، چون هر دو به آن نیاز دارند: یکی می‌نویسد و یکی بر اساسش فیلتر می‌کند. rows نباید state جدا باشد؛ از داده‌ی سرور و search در همان رندر مشتق می‌شود. state جدا یعنی دو منبع حقیقت و Effect برای همگام‌سازی. اگر فیلتر در URL هم معنا دارد، search را در search params می‌گذارم.

:::

:::question{id="arch-9c3affa3" level="mid"}
#### ساختار پوشه‌ی یک پروژه‌ی بزرگ را چطور می‌چینی؟

بر اساس feature: هر feature پوشه‌ای با API و queryKeyها، schema، hookها، کامپوننت‌ها و تست‌هایش دارد. یک پوشه‌ی `shared` برای design system و utilهای عمومی. قاعده‌ی وابستگی: featureها از shared استفاده می‌کنند و برعکس نه، و featureها مستقیم در هم نفوذ نمی‌کنند (با lint قابل اعمال است). مزیت: تغییر یک ویژگی محلی می‌ماند، مالکیت تیمی روشن است و حذف یا جداسازی ساده است.

:::

:::question{id="arch-a539a8cc" level="mid"}
#### یک design system قابل استفاده‌ی مجدد چطور می‌سازی؟

tokenها (رنگ، فاصله، تایپوگرافی) به صورت CSS variable با پشتیبانی تم و RTL؛ کامپوننت‌های پایه با API کوچک و پایدار (variant و size به جای prop‌های بولی زیاد، props بومی و ref، composition)؛ دسترس‌پذیری در خود کامپوننت (یا بر پایه‌ی Radix و React Aria)؛ Storybook برای مستندسازی و تست visual؛ تست تعامل؛ نسخه‌گذاری معنایی و changelog. کار با طراح برای یکی کردن نام‌ها بین Figma و کد هم مهم است.

:::

:::question{id="arch-a8f18061" level="senior"}
#### صفحه‌ی ترید یک صرافی را طراحی کن.

با سؤال شروع می‌کنم: دستگاه‌ها، حجم پیام، بازارهای همزمان و نیاز SEO. بعد:

- **معماری**: shell و اطلاعات بازار در Server Component؛ نمودار، order book، معاملات و فرم به صورت Client، هر کدام در Suspense و Error Boundary جدا.
- **real-time**: یک WebSocket مشترک با multiplexing کانال‌ها؛ snapshot با REST و delta با WS و sequence number برای تشخیص شکاف؛ batch با rAF؛ store خارج از React با selector.
- **داده‌ی کاربر**: Query، و رویداد WS باعث invalidate می‌شود.
- **performance**: virtualization و عمق محدود، memo روی ردیف‌ها، Worker برای تجمیع.
- **درستی**: decimal، tick size، idempotency key و بدون optimistic.
- **قطع اتصال**: backoff، پیام داده‌ی قدیمی و محدود کردن ثبت سفارش.
- **a11y و RTL**: اعداد LTR، و رنگ به‌علاوه‌ی علامت.
- **کیفیت**: unit برای محاسبات، E2E برای سفارش، RUM و Sentry.

در هر بخش trade-off را می‌گویم.

:::

:::question{id="arch-29b82e99" level="senior"}
#### Autocomplete را طراحی کن.

ورودی controlled؛ debounce حدود ۲۰۰ تا ۳۰۰ms و حداقل طول؛ Query با key بر اساس عبارت (cache و لغو خودکار درخواست قدیمی)؛ keepPreviousData برای جلوگیری از چشمک. کیبورد: فلش‌ها، Enter برای انتخاب، Escape برای بستن، و Tab. ARIA: `role="combobox"`، `aria-expanded`، `aria-controls`، `role="listbox"` و `option`، و `aria-activedescendant`. highlight بخش منطبق (بدون innerHTML)؛ حالت‌های خالی، خطا و loading؛ جست‌وجوهای اخیر در localStorage؛ و پشتیبانی ارقام و حروف فارسی و انگلیسی (نرمال‌سازی ی و ک).

:::

:::question{id="arch-a5190326" level="senior"}
#### فید infinite scroll با فیلتر را طراحی کن.

`useInfiniteQuery` با cursor (نه offset، تا تکرار و جاافتادگی نداشته باشیم)؛ IntersectionObserver روی sentinel برای صفحه‌ی بعد؛ virtualization برای لیست طولانی؛ فیلترها در URL (قابل share و back)، با reset لیست هنگام تغییر فیلتر؛ حفظ موقعیت اسکرول هنگام برگشت؛ SSR صفحه‌ی اول برای SEO و LCP؛ تصاویر با ابعاد مشخص و lazy (مگر اولین‌ها)؛ skeleton هم‌اندازه برای CLS؛ حالت‌های خالی، خطا و «همه را دیدی»؛ دکمه‌ی «بیشتر» به عنوان جایگزین در دسترس.

:::

:::question{id="arch-e4c55d08" level="senior"}
#### مهاجرت تدریجی یک اپ بزرگ از Pages Router به App Router (یا از Vue به React) را چطور برنامه‌ریزی می‌کنی؟

بازنویسی کامل با توقف ویژگی‌ها را پیشنهاد نمی‌کنم. از strangler pattern استفاده می‌کنم: هر دو سیستم کنار هم و انتقال صفحه‌به‌صفحه. اول لایه‌های مشترک (API client، typeها، token و کامپوننت‌های پایه) را جدا می‌کنم. با صفحه‌ای کم‌خطر شروع می‌کنم تا الگوها و مشکلات معلوم شوند، و بعد مستندسازی و آموزش تیم. معیار موفقیت تعریف می‌کنم (Web Vitals، نرخ خطا، سرعت توسعه) و با feature flag یا انتشار تدریجی ریسک را کم می‌کنم. ویژگی‌های جدید از ابتدا در سیستم جدید ساخته می‌شوند.

:::
