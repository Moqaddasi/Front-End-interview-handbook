---
title: "طراحی سیستم فرانت‌اند"
order: 3
part: 3
description: "چارچوب RADIO برای ساختار دادن به جواب، به‌همراه سه نمونه‌ی کامل: Autocomplete، News Feed و اپلیکیشن چت."
---

## چارچوب RADIO

RADIO یک چک‌لیست است نه ترتیب اجباری؛ هر جا لازم شد به مرحله‌ی قبل برگردید. درصدها سهم تقریبی از زمان جلسه است.

:::steps
- **R · Requirements** **شفاف‌سازی نیازمندی‌ها** :meta[~۱۰٪ زمان] با سوال دامنه را مشخص کنید، کاربردهای اصلی را پیدا کنید و نیازمندی‌های کارکردی (بدون آن‌ها محصول کار نمی‌کند) را از غیرکارکردی (کارایی، مقیاس، UX) جدا کنید. توافق را روی تخته بنویسید.

- **A · Architecture** **معماری سطح بالا** :meta[~۲۰٪ زمان] اجزای کلیدی سمت کلاینت (لایه‌ی View، Store، لایه‌ی دسترسی به داده) و رابطه‌شان را مشخص کنید؛ سرور را جعبه‌ی سیاه بگیرید و یک نمودار ساده بکشید.

- **D · Data model** **مدل داده** :meta[~۱۰٪ زمان] موجودیت‌ها و فیلدهایشان و مالک هر کدام را بنویسید؛ داده‌ی آمده از سرور را از داده‌ی تولیدشده در کلاینت جدا کنید و بگویید کدام باید ذخیره شود و کدام موقتی است.

- **I · Interface** **تعریف API** :meta[~۲۰٪ زمان] سرور-کلاینت: HTTP، WebSocket، SSE. داخل کلاینت: props و callback، action‌های store، رویدادهای pub/sub. props کامپوننت‌ها را فقط وقتی جزئی کنید که آن کامپوننت مرکز سوال است.

- **O · Optimizations** **بهینه‌سازی و عمق** :meta[~۴۰٪ زمان] بیشتر وقت را روی بخش‌های مهم یا خاص محصول بگذارید: کارایی، شبکه، دسترس‌پذیری، امنیت، i18n، و موضوعاتی که بهتر بلدید. بحث انتخاب فریم‌ورک یا کتابخانه‌ی CSS را کنار بگذارید مگر روی معماری اثر داشته باشد.
:::

### چک‌لیست «O» که تقریباً همیشه به کار می‌آید

#### کارایی شبکه

صفحه‌بندی (cursor-based)، کش در حافظه، dedupe درخواست‌ها، prefetch، فشرده‌سازی، HTTP caching و ETag، CDN برای asset.

#### کارایی رندر

virtualization لیست‌های بلند، code splitting و lazy loading، SSR/SSG/ISR و hydration، اسکلت بارگذاری، جلوگیری از layout shift با ابعاد ثابت تصویر.

#### قابلیت اطمینان

retry با backoff، حالت آفلاین، به‌روزرسانی خوش‌بینانه و rollback، مدیریت پاسخ‌های کهنه (race)، reconnect برای WebSocket.

#### دسترس‌پذیری

HTML معنایی، نقش‌ها و حالت‌های ARIA، ناوبری کامل کیبورد، مدیریت فوکوس، aria-live برای محتوای پویا، کنتراست.

#### امنیت

جلوگیری از SameSite(XSS (escape، CSP)، CSRF و توکن)، کوکی HttpOnly، اعتبارسنجی در سرور، rate limit.

#### بین‌المللی‌سازی و رصد

RTL و فرمت تاریخ/عدد، ترجمه؛ لاگ خطا، Web Vitals واقعی کاربران (RUM)، feature flag و A/B.

## نمونه‌ی ۱: Autocomplete / Typeahead

در گزارش‌ها برای Amazon و Microsoft آمده و یکی از پرتکرارترین سوال‌های طراحی فرانت‌اند است.

### R — نیازمندی‌ها

- کارکردی: با تایپ کاربر پیشنهاد نمایش داده شود؛ انتخاب با ماوس و کیبورد؛ کامپوننت عمومی و قابل استفاده در جاهای مختلف (جست‌وجوی محصول، تگ، کاربر).

- غیرکارکردی: سریع (پیشنهاد در کمتر از حدود ۲۰۰ms حس شود)، مقاوم در برابر شبکه‌ی کند، دسترس‌پذیر، قابل سفارشی‌سازی رندر هر آیتم.

- سوال‌های شفاف‌سازی: داده محلی است یا سرور؟ حداقل طول کوئری؟ چند نتیجه؟ پشتیبانی موبایل؟ تاریخچه‌ی جست‌وجو؟

### A — معماری

- **Input UI** (رویداد تایپdebounce(**Controller** ←)، تصمیم کش/شبکه، مدیریت Map(**Cache** ←)race از کوئری به نتایج) ← **Results UI** (لیست، هایلایت، انتخاب).

### D — مدل داده

- . `activeIndex`، `results[]`، `status: idle|loading|error|success`، `query`:Controller

- Cache: `Map<string, {results, fetchedAt}>` با محدودیت اندازه (LRU) و TTL.

### I — رابط

```js
// Server
GET /api/suggest?q=lap&limit=10   ->  { q: "lap", items: [{ id, label, type }] }
// Component API (props)
<Autocomplete
  fetchSuggestions={(q, { signal }) => Promise<Item[]>}
  renderItem={(item, { active }) => ReactNode}
  onSelect={(item) => void}
  minQueryLength={2}
  debounceMs={250}
  maxResults={10}
/>
```

### O — بهینه‌سازی‌ها و عمق

- **Debounce** حدود ۲۰۰–۳۰۰ms روی تایپ تا درخواست اضافه نرود.

- **Race condition:** اگر جواب «la» بعد از جواب «lap» برسد نباید روی آن بنشیند. با `AbortController` درخواست قبلی را لغو کنید و قبل از ثبت نتیجه، signal یا شناسه‌ی یکتای همان درخواست را هم بررسی کنید. در دنباله‌ی «la → lap → la» مقایسه‌ی متن به‌تنهایی کافی نیست.

- **کش:** نتایج هر کوئری را نگه دارید؛ با پاک کردن حرف آخر، فوراً از کش نمایش دهید. برای داده‌ی کوچک و ثابت، کل داده را یک بار بگیرید و سمت کلاینت فیلتر کنید.

- **دسترس‌پذیری:** الگوی combobox: `role="combobox"` روی input با `aria-expanded`، `aria-controls`، `aria-activedescendant`؛ لیست با `role="listbox"` و آیتم‌ها `role="option"` و `aria-selected`؛ کلیدهای ↑ ↓ Enter Esc؛ اعلام تعداد نتایج با aria-live.

- **UX:** هایلایت بخش منطبق، حالت «نتیجه‌ای نیست»، حالت خطا با امکان تلاش دوباره، بستن با کلیک بیرون، حفظ متن کاربر.

- **موبایل و کارایی:** لیست بلند را virtualize کنید، تعداد نتایج را محدود کنید و روی شبکه‌ی کند debounce بیشتر بگذارید.

## نمونه‌ی ۲: News Feed (شبیه فیس‌بوک/توییتر)

### R — نیازمندی‌ها

- نمایش لیست پست‌ها (متن، تصویر، نویسنده، زمان)، اسکرول بی‌نهایت، لایک و کامنت، ساخت پست جدید.

- غیرکارکردی: بارگذاری اولیه‌ی سریع (LCP)، اسکرول روان روی دستگاه ضعیف، کار با شبکه‌ی ناپایدار، دسترس‌پذیری.

### A — معماری

- **Server** ← **Data layer** (کلاینت API + کش نرمال‌شده) ← **Feed store** ← **Feed UI** (لیست virtualized، PostCard، Composer).

- رندر اولیه با SSR برای LCP و SEO (اگر عمومی است) و hydration؛ بقیه‌ی صفحه‌ها سمت کلاینت.

### D — مدل داده

```css
// normalized store
users:  { [userId]: { id, name, avatarUrl } }
posts:  { [postId]: { id, authorId, text, media[], createdAt, likeCount, likedByMe,
commentCount } }
feed:   { postIds: string[], nextCursor: string | null, status }
drafts: { text, attachments[] }   // client-only, persist to localStorage
```

### I — رابط

```js
GET  /feed?cursor=abc&limit=20  -> { posts: Post[], users: User[], nextCursor }
POST /posts                      -> Post
POST /posts/:id/like             -> { likeCount }
```

**چرا cursor و نه offset؟** چون در فید پست‌های جدید مدام اضافه می‌شوند؛ با offset، با اضافه شدن پست جدید آیتم‌ها جابه‌جا و تکراری یا گم می‌شوند. cursor (مثلاً id یا timestamp آخرین آیتم) پایدار است.

### O — بهینه‌سازی‌ها

- **اسکرول بی‌نهایت:** با `IntersectionObserver` روی یک sentinel نزدیک انتهای لیست، صفحه‌ی بعد را از قبل بگیرید. **Virtualization** برای حفظ تعداد گره‌های DOM ثابت؛ ارتفاع متغیر را اندازه بگیرید و کش کنید.

- **تصاویر:** `loading="lazy"`، `srcset`/ `sizes` برای اندازه‌ی مناسب، فرمت WebP/AVIF، ابعاد مشخص یا `aspect-ratio` برای جلوگیری از CLS، placeholder تار.

- **لایک خوش‌بینانه:** UI فوراً تغییر کند، درخواست در پس‌زمینه برود، در صورت خطا rollback و پیام. چند کلیک سریع پشت‌سرهم را با debounce یا ارسال آخرین حالت مدیریت کنید.

- **پست‌های جدید:** به جای پرش ناگهانی فید، دکمه‌ی «۵ پست جدید» نشان دهید (polling یا SSE/WebSocket).

- **دسترس‌پذیری:** هر پست `<article>` با `aria-posinset`/ `aria-setsize` (الگوی feed)، ترتیب فوکوس منطقی، متن جایگزین تصاویر.

- **امنیت:** محتوای کاربر را escape کنید، لینک‌ها با `rel="noopener noreferrer"`، CSP.

## نمونه‌ی ۳: اپلیکیشن چت (Messenger/WhatsApp Web)

### R — نیازمندی‌ها

- لیست گفت‌وگوها، ارسال و دریافت پیام لحظه‌ای، وضعیت پیام (ارسال‌شده/تحویل/خوانده‌شده)، نشانگر «در حال نوشتن»، بارگذاری تاریخچه با اسکرول به بالا، کار آفلاین محدود.

### A و I — معماری و ارتباط

- **WebSocket** برای ارتباط دوطرفه‌ی لحظه‌ای (در مقابل polling که تأخیر و هزینه دارد و SSE که فقط سرور به کلاینت است). REST برای تاریخچه و عملیات غیرلحظه‌ای.

- لایه‌ی Connection Manager: اتصال، heartbeat، reconnect با exponential backoff و jitter، ارسال دوباره‌ی صف پیام‌های در انتظار بعد از اتصال.

```js
// client -> server
{ type: "message.send", clientId: "tmp-123", conversationId, text }
{ type: "typing", conversationId }
// server -> client
{ type: "message.ack", clientId: "tmp-123", id: "m-987", createdAt }
{ type: "message.new", message: { id, conversationId, senderId, text, createdAt } }
{ type: "receipt", messageId, status: "delivered" | "read" }
```

### D — مدل داده

- `conversations` (آخرین پیام، تعداد نخوانده‌ها)، `messages` بر اساس conversationId و مرتب بر اساس زمان سرور، `outbox` برای پیام‌های ارسال‌نشده (ذخیره در IndexedDB).

### O — بهینه‌سازی‌ها

- **ارسال خوش‌بینانه:** پیام با `clientId` موقت فوراً نمایش داده می‌شود با وضعیت «در حال ارسال»؛ با ack، id واقعی جایگزین می‌شود. retry همان clientId را می‌فرستد. سرور باید آن را برای همان فرستنده و گفت‌وگو یکتا بداند و در تکرار، نتیجه‌ی قبلی را برگرداند.

- **ترتیب پیام‌ها:** مرتب‌سازی با timestamp یا sequence سرور، نه ساعت کلاینت.

- **تاریخچه:** صفحه‌بندی معکوس با cursor؛ حفظ موقعیت اسکرول هنگام اضافه شدن پیام‌های قدیمی بالای لیست؛ virtualization.

- **Typing indicator:** throttle ارسال رویداد (مثلاً هر ۳ ثانیه) و timeout برای پاک کردن.

- **چند تب:** همگام‌سازی با `BroadcastChannel` یا یک SharedWorker برای یک اتصال مشترک.

- **نوتیفیکیشن:** Notifications API وقتی تب در پس‌زمینه است و نمایش تعداد نخوانده در عنوان تب.

- **امنیت و حریم خصوصی:** احراز هویت اتصال WebSocket با توکن کوتاه‌عمر، escape محتوا، و اگر لازم است رمزنگاری سرتاسری.

:::note
#### نمونه‌های دیگری که ارزش تمرین دارند

کاروسل تصویر و Data Table (Netflix و Shopify)، بورد Jira با ویرایش هم‌زمان (Atlassian)، جریان رزرو سفر (Airbnb)، ردیابی لحظه‌ای سفر (Uber)، کلاینت ایمیل با autosave (Microsoft)، صفحه‌ی محصول و داشبورد فروشنده (Shopify)، checkout (Amazon و Stripe)، ویرایشگر متن مشترک.

:::
