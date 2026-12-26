---
title: "مهارت مصاحبه: رفتاری و کدنویسی زنده"
order: 15
chapter: 15
legacyId: "sec-interview"
---

دانش فنی نیمی از مصاحبه است. نیم دیگر این است که چطور فکرت را بیان می‌کنی، تجربه‌ات را تعریف می‌کنی و با سؤالی که بلد نیستی برخورد می‌کنی.

## ۱۵.۱ روش STAR برای سؤال‌های رفتاری

1. **Situation**: زمینه در یکی‌دو جمله (پروژه، تیم، مشکل).
2. **Task**: مسئولیت **تو** چه بود.
3. **Action**: کاری که **خودت** کردی، با جزئیات فنی. بیشترین وقت را اینجا بگذار. «ما» را به «من» تبدیل کن، بدون اینکه کار تیم را به نام خودت تمام کنی: «تیم سیستم را ساخت؛ سهم من طراحی لایه‌ی cache بود.»
4. **Result**: نتیجه‌ی قابل اندازه‌گیری، و درسی که گرفتی.

جواب را در **۱.۵ تا ۲ دقیقه** تمام کن. اگر عدد دقیق نداری، **عدد نساز**؛ اثر را دقیق توصیف کن («شکایت پشتیبانی درباره‌ی این صفحه قطع شد»، «زمان بارگذاری از حدود ۵ ثانیه به زیر ۲ ثانیه رسید»).

### داستان‌هایی که باید از قبل آماده کنی

برای هر کدام یک داستان واقعی از تجربه‌ات (fintech و صرافی، Vue/Nuxt، React، کار با سرویس‌های Go) آماده کن:

- سخت‌ترین باگی که حل کردی.
- یک بهبود performance با اندازه‌گیری قبل و بعد.
- یک اختلاف فنی با همکار، طراح یا مدیر محصول.
- یک اشتباه که به production رفت و چه یاد گرفتی.
- deadline فشرده و کم کردن scope.
- یک تصمیم معماری و trade-offهایش.
- کمک به همکار کم‌تجربه‌تر یا بهبود یک فرایند تیمی.
- یادگیری سریع یک تکنولوژی جدید.

## ۱۵.۲ سؤال‌هایی که بلد نیستی

نه وانمود کن بلدی، نه فقط بگو «نمی‌دانم». الگو:

- «دقیقش را نمی‌دانم، ولی فکر می‌کنم این‌طور کار کند، چون…»
- «با این ابزار کار نکرده‌ام، ولی با X که مشابه است کار کرده‌ام و انتظار دارم…»
- «اگر در پروژه به این برمی‌خوردم، اول این را بررسی می‌کردم…»

مصاحبه‌گر بیشتر از جواب درست، **روش فکر کردن و صداقت** را می‌سنجد.

## ۱۵.۳ کدنویسی زنده: روش کار

1. **سؤال را بازگو کن** و ورودی، خروجی و محدودیت‌ها را بپرس.
2. **چند مثال و حالت لبه** بگو: آرایه‌ی خالی، null، مقدار تکراری، عدد منفی، ورودی خیلی بزرگ.
3. **رویکرد را قبل از کد توضیح بده** و اگر چند راه هست، trade-off را بگو.
4. **ساده‌ترین نسخه‌ی کارکننده** را بنویس و حین نوشتن بلند فکر کن.
5. **با مثال تست کن**: خط‌به‌خط مقدار متغیرها را دنبال کن.
6. **پیچیدگی** زمان و حافظه را بگو و بهبود را پیشنهاد بده.

## ۱۵.۴ پیاده‌سازی‌های کلیدی

### Promise.all

```js
function promiseAll(iterable) {
  return new Promise((resolve, reject) => {
    const items = [...iterable];
    const results = new Array(items.length);
    let done = 0;
    if (items.length === 0) return resolve(results);
    items.forEach((item, i) => {
      Promise.resolve(item).then((v) => {          // مقدار غیر Promise هم پذیرفته شود
        results[i] = v;                             // ترتیب ورودی حفظ می‌شود
        if (++done === items.length) resolve(results);
      }, reject);                                    // اولین خطا reject می‌کند
    });
  });
}
```

### اجرای موازی با محدودیت همزمانی

```js
async function mapLimit(items, limit, fn) {
  if (!Number.isInteger(limit) || limit < 1) throw new RangeError("limit must be a positive integer");
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;                 // همگام است، پس بین workerها race ندارد
      results[i] = await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}
```

### retry با backoff

```js
async function retry(fn, { retries = 3, base = 500 } = {}) {
  for (let attempt = 0; ; attempt++) {
    try { return await fn(); }
    catch (e) {
      if (attempt >= retries || (e.status && e.status < 500 && e.status !== 429)) throw e;
      await new Promise((r) => setTimeout(r, base * 2 ** attempt + Math.random() * 100));
    }
  }
}
```

### EventEmitter

```js
class Emitter {
  #map = new Map();
  on(evt, fn) {
    if (!this.#map.has(evt)) this.#map.set(evt, new Set());
    this.#map.get(evt).add(fn);
    return () => this.off(evt, fn); // تابع unsubscribe
  }
  off(evt, fn) { this.#map.get(evt)?.delete(fn); }
  once(evt, fn) { const off = this.on(evt, (...a) => { off(); fn(...a); }); return off; }
  emit(evt, ...args) { [...(this.#map.get(evt) ?? [])].forEach((fn) => fn(...args)); }
}
```

### deepEqual

این نسخه‌ی کوتاه را برای primitiveها، آرایه‌ها و objectهای ساده‌ی بدون چرخه در نظر بگیر. نسخه‌ی کامل‌تر و دامنه‌ی آن در [سؤال C10](/guide/05-coding/) آمده است.

```js
function deepEqual(a, b) {
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a) && a.length !== b.length) return false;
  if (!Array.isArray(a) && (Object.getPrototypeOf(a) !== Object.prototype ||
      Object.getPrototypeOf(b) !== Object.prototype)) return false;
  const ka = Object.keys(a), kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  return ka.every((k) => Object.hasOwn(b, k) && deepEqual(a[k], b[k]));
}
```

### LRU cache

```js
class LRU {
  constructor(cap) { this.cap = cap; this.map = new Map(); } // Map ترتیب درج را حفظ می‌کند
  get(k) {
    if (!this.map.has(k)) return undefined;
    const v = this.map.get(k); this.map.delete(k); this.map.set(k, v); // به آخر (تازه‌ترین) منتقل شود
    return v;
  }
  set(k, v) {
    this.map.delete(k); this.map.set(k, v);
    if (this.map.size > this.cap) this.map.delete(this.map.keys().next().value); // قدیمی‌ترین حذف شود
  }
}
```

### فرمت مبلغ با ارقام فارسی و بریدن اعشار

```js
function formatAmount(value, decimals) {
  const [int, frac = ""] = String(value).split(".");
  const cut = frac.slice(0, decimals).replace(/0+$/, ""); // truncate، نه گرد کردن
  const s = cut ? `${int}.${cut}` : int;
  return new Intl.NumberFormat("fa-IR", { maximumFractionDigits: decimals }).format(Number(s));
  // برای اعداد خیلی بزرگ یا دقیق، فرمت را روی رشته انجام بده و Number نکن
}
```

## ۱۵.۵ تمرین‌های React که باید بتوانی در ۳۰ دقیقه بنویسی

- جست‌وجوی فیلترشونده با debounce و داده‌ی API، با حالت‌های loading، error و empty و لغو درخواست قدیمی.
- جدول با مرتب‌سازی، فیلتر و صفحه‌بندی (بدون mutate، با state حداقلی).
- Todo یا Watchlist با افزودن، حذف، ویرایش و ذخیره در localStorage.
- Modal دسترس‌پذیر (portal، Escape، focus trap و بازگرداندن focus).
- تایمر با start، pause و reset (تست درک Effect، cleanup و stale closure).
- refactor یک کامپوننت بد: state تکراری، Effect بی‌مورد، key با index و mutate.

## ۱۵.۶ الگوریتم

در سطح Easy تا Medium آماده باش: Two Sum (hash map)، Valid Parentheses (stack)، Merge Intervals (sort)، Group Anagrams، Top K Frequent، Longest Substring Without Repeating (sliding window)، Binary Search، و پیمایش درخت (DFS و BFS، مثلاً منوی تودرتو یا DOM). همیشه Big-O زمان و حافظه را بگو.

## ۱۵.۷ سؤال‌هایی که تو از مصاحبه‌گر می‌پرسی

- این نقش بیشتر روی کدام صفحه یا جریان محصول کار می‌کند؟
- دستگاه‌ها و مرورگرهای اصلی کاربران کدام‌اند؟
- استک فعلی چیست؟ Next.js با App Router یا Pages؟ کدام نسخه؟ برنامه‌ی مهاجرت دارید؟
- بزرگ‌ترین چالش فنی تیم فرانت در این چند ماه چه بوده؟
- چرخه‌ی انتشار، کد ریویو و تست چطور است؟
- فرانت و بک‌اند چطور با هم کار می‌کنند؟ قرارداد API دارید؟
- موفقیت در این نقش در سه و شش ماه اول چطور سنجیده می‌شود؟

## ۱۵.۸ چک‌لیست ۲۴ ساعت قبل

- ☐ آگهی را دوباره بخوان و برای هر نیازمندی یک مثال از تجربه‌ات بنویس.
- ☐ محصول شرکت را استفاده کن و دو نکته‌ی قابل بهبود یادداشت کن.
- ☐ معرفی ۹۰ ثانیه‌ای را بلند تمرین کن، به فارسی و انگلیسی.
- ☐ سه داستان STAR: باگ سخت، بهبود performance، اختلاف فنی.
- ☐ سؤال‌های «بلد نبودم» این هندبوک را مرور کن.
- ☐ یک تمرین کدنویسی را با تایمر و بدون کمک حل کن.
- ☐ محیط کدنویسی، میکروفون و اشتراک‌گذاری صفحه را تست کن.
- ☐ بازه‌ی حقوق و زمان آزاد شدن را مشخص کن.

## سؤالات مصاحبه — فصل ۱۵

:::question{id="interview-a135af78" level="basic"}
#### خودت را معرفی کن.

ساختار ۹۰ ثانیه‌ای: ۱) نقش فعلی و حوزه (مثلاً «فرانت‌اند در محصول مالی و صرافی با React، TypeScript و Next.js»)؛ ۲) دو دستاورد مشخص با اثر؛ ۳) یک نقطه‌ی متمایز (تجربه‌ی Vue/Nuxt و React، آشنایی با سمت سرور و Go که همکاری با بک‌اند را بهتر می‌کند)؛ ۴) چرا این نقش و این شرکت. داستان زندگی و فهرست تکنولوژی‌ها را نگو. برای هر شرکت دستاوردهای مرتبط با آگهی را انتخاب کن.

:::

:::question{id="interview-6bd56d19" level="basic"}
#### چرا می‌خواهی شرکت فعلی را ترک کنی؟

مثبت و آینده‌نگر جواب بده و از شرکت فعلی بدگویی نکن. روی چیزی تمرکز کن که به دنبالش هستی: مقیاس بزرگ‌تر، محصول بین‌المللی، چالش فنی مشخص در این نقش، یا تیمی که بتوانی از آن یاد بگیری. اگر دلیل بیرونی مثل وضعیت مالی شرکت مطرح است، کوتاه و بی‌احساس بگو و سریع به سمت آنچه می‌خواهی برگرد.

:::

:::question{id="interview-a635504d" level="mid"}
#### سخت‌ترین باگی که حل کردی را تعریف کن.

با STAR: علامت باگ و اثرش روی کاربر؛ مسیر تشخیص (بازتولید، جمع‌آوری داده از لاگ و Sentry و DevTools، فرضیه و آزمودنش، باریک کردن مسئله)؛ علت ریشه‌ای (مثلاً race condition، stale closure، hydration mismatch، دقت عددی یا cache)؛ راه‌حل؛ و کاری که برای جلوگیری از تکرار کردی (تست، lint، مانیتورینگ). مصاحبه‌گر روش تشخیص را می‌سنجد، پس آن بخش را با جزئیات بگو.

:::

:::question{id="interview-cefef965" level="mid"}
#### با یک همکار سر یک تصمیم فنی اختلاف داشتی؛ چه کردی؟

نشان بده که: ۱) اول دلیل طرف مقابل را کامل فهمیدی؛ ۲) بحث را از سلیقه به معیار بردی (performance، نگهداری، ریسک، زمان) و در صورت امکان با داده یا prototype کوچک مقایسه کردی؛ ۳) تصمیم را مستند کردی؛ ۴) اگر تصمیم به نفع طرف مقابل شد، با تعهد کامل اجرا کردی (disagree and commit). نتیجه و رابطه‌ی کاری بعد از آن را هم بگو.

:::

:::question{id="interview-d5b95a93" level="mid"}
#### اشتباهی که به production رفت؛ چه یاد گرفتی؟

مسئولیت را بپذیر و تقصیر را گردن دیگران نینداز. بگو چطور سریع اثر را مهار کردی (rollback، feature flag، اطلاع‌رسانی)، علت را بدون سرزنش تحلیل کردی، و چه چیزی در فرایند عوض شد (تست جدید، چک در CI، مانیتورینگ، چک‌لیست انتشار). تمرکز روی بهبود سیستم است، نه احساس گناه.

:::

:::question{id="interview-c8323225" level="senior"}
#### چرا به بک‌اند و Go هم می‌پردازی، در حالی که این نقش فرانت‌اند است؟

این را مزیت معرفی کن، نه انحراف: فهم سمت سرور باعث می‌شود API را بهتر طراحی و مذاکره کنم (صفحه‌بندی، شکل خطا، idempotency)، مشکلات performance را end-to-end ببینم، و با تیم بک‌اند مؤثرتر کار کنم. بعد صریح بگو که تمرکز و تعهدت در این نقش فرانت‌اند است و این دانش به کیفیت کار فرانت کمک می‌کند.

:::

:::question{id="interview-fcbee187" level="senior"}
#### از Vue/Nuxt به React/Next آمدی؛ چه چیزی را از Vue دلتنگ می‌شوی و چه چیزی در React بهتر است؟

جواب متعادل نشان‌دهنده‌ی بلوغ است. از Vue: reactivity خودکار (نیازی به memo دستی نیست)، `computed` و `watch` واضح، Single File Component و auto-import در Nuxt. در React: اکوسیستم بزرگ‌تر، Server Componentها و کاهش JS ارسالی، مدل ذهنی «UI تابعی از state» که با TypeScript و ترکیب کامپوننت‌ها خیلی خوب کار می‌کند، و ابزارهای concurrent. React Compiler هم بخشی از مزیت Vue در memoization را جبران می‌کند. نکته‌ی کلیدی: مفاهیم (state، reactivity، SSR، hydration) مشترک‌اند و انتقال سریع بود.

:::

:::question{id="interview-9f102d50" level="basic"}
#### انتظار حقوقی‌ات چقدر است؟

از قبل با تحقیق بازار یک بازه‌ی منطقی مشخص کن. اگر امکانش هست، اول بپرس بازه‌ی در نظر گرفته‌شده برای این نقش چیست. اگر باید عدد بگویی، یک بازه بگو که حد پایینش برایت قابل قبول باشد، و آن را به سطح مسئولیت و مزایای کامل ربط بده. زمان شروع و نوع همکاری (حضوری، دورکاری یا ترکیبی) را هم روشن کن.

:::
