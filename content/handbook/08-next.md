---
title: "Next.js با App Router"
order: 8
chapter: 8
legacyId: "sec-next"
---

مهم‌ترین مفهوم این فصل **مرز سرور و مرورگر** است. بعد از آن، hydration و caching سؤال‌های تقریباً قطعی هستند. چون Nuxt 3 کار کرده‌ای، هر جا لازم بود مقایسه هم آمده است.

## ۸.۱ مسیریابی بر اساس پوشه

```text
app/
  layout.tsx            ← layout ریشه (html و body)؛ بین صفحات حفظ می‌شود
  page.tsx              ← "/"
  loading.tsx           ← fallback خودکار Suspense برای این segment
  error.tsx             ← Error Boundary این segment (باید Client Component باشد)
  not-found.tsx
  markets/
    page.tsx            ← "/markets"
    [id]/
      page.tsx          ← "/markets/BTC-USDT"
  (auth)/login/page.tsx ← route group: پوشه‌ی پرانتزدار در URL نمی‌آید
  api/markets/route.ts  ← Route Handler (GET و POST و ...)
```

- **segment پویا**: پوشه‌ی `[id]`؛ مقدارش در `params` به صفحه می‌رسد. در نسخه‌های جدید (۱۵ به بعد) `params` و `searchParams` **Promise** هستند و باید await شوند. `[...slug]` همه‌ی segmentهای بعدی را می‌گیرد.
- **layout** بین ناوبری‌ها حفظ می‌شود (state و اسکرول آن نمی‌رود). **template** در هر ناوبری از نو mount می‌شود.
- **`generateStaticParams`**: مسیرهای پویا را در build از پیش تولید می‌کند.

```tsx
// app/markets/[id]/page.tsx — Server Component
export default async function MarketPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const market = await getMarket(id); // مستقیم از data layer، نه fetch به API خودمان
  if (!market) notFound();
  return <MarketView market={market} />;
}
```

## ۸.۲ Server Component و Client Component

در App Router **همه‌ی کامپوننت‌ها به‌طور پیش‌فرض Server Component هستند.**

**Server Component**:

- فقط روی سرور اجرا می‌شود و **JavaScript آن به مرورگر فرستاده نمی‌شود**.
- می‌تواند `async` باشد و مستقیم به دیتابیس، فایل و secret دسترسی داشته باشد.
- state، Effect، event handler و API مرورگر ندارد.
- خروجی‌اش یک payload خاص (RSC payload) است که React در مرورگر با درخت کلاینت ادغام می‌کند.

**Client Component** (فایل با `"use client"` در اول):

- state، Effect، رویداد و API مرورگر دارد.
- **روی سرور هم پیش‌رندر می‌شود** (SSR برای HTML اولیه) و سپس در مرورگر **hydrate** می‌شود. «client» یعنی کدش به مرورگر هم فرستاده می‌شود، نه اینکه فقط آنجا رندر شود.
- `"use client"` یک **مرز** است: هر چیزی که این فایل import کند هم وارد bundle کلاینت می‌شود.

| نیاز | Server | Client |
|---|---|---|
| گرفتن داده و دسترسی به backend و secret | ✅ | ❌ |
| کاهش JS ارسالی به مرورگر | ✅ | ❌ |
| `useState`، `useEffect` و رویدادها | ❌ | ✅ |
| API مرورگر (`localStorage`، `window`) | ❌ | ✅ (بعد از mount) |
| hookهای سفارشی مبتنی بر state | ❌ | ✅ |

### الگوهای ترکیب

```jsx
// ✅ مرز client را تا جای ممکن پایین ببر
export default async function Page() {
  const market = await getMarket("BTC");
  return (
    <main>
      <MarketHeader market={market} />          {/* Server: بدون JS */}
      <FavoriteButton id={market.id} />         {/* Client: فقط این دکمه تعامل دارد */}
    </main>
  );
}

// ✅ Server Component را به صورت children به Client Component پاس بده
<ClientTabs>
  <ServerOrderHistory />  {/* روی سرور رندر می‌شود، Client فقط جایش را تعیین می‌کند */}
</ClientTabs>
```

- Client Component **نمی‌تواند** Server Component را import کند، ولی می‌تواند آن را به صورت `children` یا prop از نوع ReactNode بگیرد.
- props از Server به Client باید **serializable** باشند: رشته، عدد، آرایه، object ساده، Date، Promise. تابع پاس داده نمی‌شود، مگر Server Action.
- برای جلوگیری از import شدن کد سرور در کلاینت از `import "server-only"` استفاده کن. فقط متغیرهای محیطی با پیشوند `NEXT_PUBLIC_` به bundle کلاینت راه پیدا می‌کنند.
- Server Component نباید از **API Route خود برنامه** (`/api/...`) fetch کند؛ یک رفت‌وبرگشت HTTP اضافه است. مستقیم تابع data layer را صدا بزن.

## ۸.۳ مسیر کامل یک درخواست در App Router

این بخش همه‌ی قطعه‌ها را کنار هم می‌گذارد: Server Component، Client Component، SSR، RSC payload و hydration. اگر این مسیر را بتوانی روی تخته بکشی، تقریباً هر سؤال Next.js را جواب می‌دهی.

### بار اول: کاربر مستقیم آدرس را باز می‌کند

:::steps
1. **مرورگر** درخواست `GET /markets/BTC` فرستاده می‌شود.
2. **سرور** ۰. اگر `proxy` وجود دارد اجرا می‌شود: redirect، rewrite یا افزودن هدر.
3. **سرور** ۱. Server Componentها اجرا می‌شوند (async؛ داده گرفته می‌شود). خروجی **RSC payload** است: Server Componentها به صورت نتیجه‌ی نهایی، و برای Client Componentها فقط ارجاع به فایل JS و props.
4. **سرور** ۲. **SSR**: Client Componentها هم روی سرور اجرا می‌شوند تا HTML کامل اولیه ساخته شود.
5. **سرور** ۳. پاسخ **stream** می‌شود: HTML به‌علاوه‌ی RSC payload. بخش‌های داخل Suspense وقتی آماده شدند بعداً در همان پاسخ می‌رسند.
6. **مرورگر** ۴. HTML فوراً نمایش داده می‌شود (FCP و LCP).
7. **مرورگر** ۵. فقط JS مربوط به Client Componentها دانلود می‌شود.
8. **مرورگر** ۶. **hydration**: React با کمک RSC payload درخت را می‌سازد، با HTML تطبیق می‌دهد و eventها را وصل می‌کند.
9. **مرورگر** ۷. صفحه تعاملی است.
:::

::viz[سفر یک درخواست: سرور، stream، hydration]{name="next-request" caption="در هر قدم ببین داده و کد کجا هستند و صفحه‌ی کاربر در چه وضعی است. تب دوم ناوبری با Link را نشان می‌دهد."}

نکات کلیدی:

1. **RSC payload** یک فرمت متنی خاص (نه HTML و نه JSON معمولی) است که React آن را می‌فهمد. Server Componentها در آن به صورت **نتیجه‌ی نهایی رندرشده** هستند و کدشان هرگز به مرورگر نمی‌رود. برای Client Componentها فقط یک **ارجاع به ماژول JS** و **props سریال‌شده** دارد. به همین دلیل props از Server به Client باید serializable باشد.
2. **Client Component دو بار اجرا می‌شود**: یک بار روی سرور برای HTML (SSR) و یک بار در مرورگر برای hydration. هر کد آن باید در هر دو محیط امن باشد؛ `window` فقط در Effect و handler.
3. **Server Component فقط روی سرور اجرا می‌شود** و در hydration شرکت نمی‌کند؛ HTML آن ثابت است. پس هر چه درخت بیشتر Server Component باشد، JS و کار hydration کمتر است.
4. **Streaming**: سرور منتظر کندترین داده نمی‌ماند. shell صفحه و fallbackهای Suspense فوراً فرستاده می‌شوند و هر بخش وقتی آماده شد در همان پاسخ HTTP stream می‌شود (همراه با یک اسکریپت کوچک که آن را سر جایش می‌گذارد).
5. **Selective hydration**: React بخش‌های مختلف را مستقل hydrate می‌کند و اگر کاربر روی بخشی کلیک کند، آن بخش را زودتر hydrate می‌کند.

### ناوبری بعدی: کلیک روی `<Link>`

:::steps
1. **مرورگر** کاربر روی `<Link href="/markets/ETH">` کلیک می‌کند. معمولاً مسیر از قبل prefetch شده، یعنی وقتی لینک وارد viewport شد.
2. **مرورگر** فقط **RSC payload** مسیر جدید درخواست می‌شود، نه HTML کامل.
3. **React** payload با درخت فعلی ادغام می‌شود: layoutهای مشترک دوباره رندر نمی‌شوند و stateشان حفظ می‌شود؛ فقط segmentهای تغییرکرده عوض می‌شوند.
4. **نتیجه** بدون reload کامل؛ state کلاینت (cache TanStack Query، اتصال WebSocket در layout) باقی می‌ماند.
:::

این ناوبری **soft navigation** است. `router.refresh()` payload مسیر فعلی را دوباره از سرور می‌گیرد (مثلاً بعد از تغییر داده) بدون اینکه state کلاینت از بین برود. برای تغییر داده، API باطل‌سازی را بر اساس دو نیاز انتخاب کن: تازه شدن مسیر یا تازه شدن داده‌ی دارای tag. `router.refresh()` به‌تنهایی Data Cache سرور را باطل نمی‌کند.

### مرز «use client» دقیقاً چه می‌کند

`"use client"` یعنی «این فایل و هر چیزی که import می‌کند، نقطه‌ی ورود به bundle کلاینت است». کامپوننت‌هایی که این فایل import کند هم Client می‌شوند، حتی اگر خودشان directive نداشته باشند. ولی کامپوننتی که به صورت **children یا prop** از یک Server Component پاس داده شود، Server باقی می‌ماند، چون در RSC payload نتیجه‌ی آن از قبل رندر شده است.

```jsx
// Server
<ClientTabs>                 {/* ClientTabs در bundle کلاینت */}
  <ServerOrderHistory />     {/* روی سرور رندر شده؛ فقط نتیجه پاس داده می‌شود */}
</ClientTabs>
```

:::tip[جواب ۶۰ ثانیه‌ای]
«در بار اول، سرور Server Componentها را اجرا می‌کند و RSC payload می‌سازد. در این payload، Server Componentها نتیجه‌ی نهایی‌اند و برای Client Componentها فقط ارجاع به ماژول و props وجود دارد. بعد Client Componentها هم روی سرور SSR می‌شوند تا HTML کامل ساخته شود، و HTML و payload با streaming فرستاده می‌شوند. مرورگر HTML را فوراً نشان می‌دهد، فقط JS کامپوننت‌های client را دانلود می‌کند و hydrate می‌کند. در ناوبری‌های بعدی فقط payload مسیر جدید گرفته می‌شود و layoutهای مشترک و state کلاینت حفظ می‌شوند. نتیجه: JS کمتر، داده نزدیک به منبع، و نمایش سریع‌تر.»

:::

### اگر پرسیدند «چرا؟»

:::question{id="next-1e1797c3" level="mid"}
#### چرا props از Server Component به Client Component باید serializable باشد؟

چون Server Component و Client Component در یک فرایند اجرا نمی‌شوند. Server Component روی سرور اجرا می‌شود و نتیجه‌اش در RSC payload به مرورگر فرستاده می‌شود، که در آن Client Component فقط به صورت «ماژول X با این props» ظاهر می‌شود. props باید از شبکه عبور کنند، پس باید قابل سریال‌سازی باشند. تابع یک closure روی حافظه‌ی سرور است و قابل انتقال نیست. استثنا Server Action است: Next.js به جای خود تابع یک شناسه می‌فرستد و صدا زدنش در کلاینت به یک درخواست POST به سرور تبدیل می‌شود.

:::

:::question{id="next-d811eb28" level="mid"}
#### در ناوبری با Link، آیا کل صفحه دوباره از سرور گرفته می‌شود؟

نه. فقط RSC payload segmentهای تغییرکرده درخواست می‌شود، که معمولاً از قبل با prefetch (وقتی لینک وارد viewport شد) آماده است. React آن را با درخت فعلی ادغام می‌کند: layoutهای مشترک دوباره رندر نمی‌شوند و stateشان حفظ می‌شود، و JS کلاینت و stateهایی مثل cache TanStack Query یا اتصال WebSocket در layout از بین نمی‌روند. به همین دلیل اتصال WebSocket مشترک را در یک Provider داخل layout قرار می‌دهم تا با ناوبری قطع نشود.

:::

:::question{id="next-bcf1c3fe" level="senior"}
#### اگر کل صفحه را "use client" کنیم چه از دست می‌دهیم؟

همه‌ی کد آن صفحه و وابستگی‌هایش وارد bundle کلاینت می‌شود و JS بیشتر یعنی دانلود، parse و hydration بیشتر و INP و LCP بدتر روی دستگاه ضعیف. گرفتن داده باید از مرورگر انجام شود: یک رفت‌وبرگشت اضافه، نیاز به API عمومی، و waterfall. دسترسی امن مستقیم به دیتابیس و secret از دست می‌رود و SEO و نمایش اولیه هم ضعیف‌تر می‌شود (هرچند SSR هنوز HTML می‌سازد). راه درست: Server Component به عنوان پیش‌فرض، و مرز client پایین درخت فقط برای بخش‌های تعاملی.

:::

:::question{id="next-b1ea9975" level="senior"}
#### Streaming با SSR سنتی چه فرقی دارد؟

در SSR سنتی (مثلاً `getServerSideProps` در Pages Router) سرور باید **همه‌ی** داده‌ها را بگیرد، کل صفحه را رندر کند و بعد اولین بایت را بفرستد؛ کندترین درخواست TTFB کل صفحه را تعیین می‌کند. بعد کل صفحه باید یک‌جا hydrate شود. با streaming و Suspense، shell و بخش‌های آماده فوراً فرستاده می‌شوند و هر بخش کند وقتی داده‌اش آماده شد در همان پاسخ stream می‌شود. hydration هم انتخابی و مستقل برای هر بخش انجام می‌شود. TTFB و FCP بهتر می‌شوند و بخش‌های آماده زودتر تعاملی‌اند.

:::

## ۸.۴ Hydration

**Hydration** فرایندی است که React در مرورگر HTML ساخته‌شده روی سرور را «جان‌دار» می‌کند: درخت کامپوننت را دوباره می‌سازد، با HTML موجود تطبیق می‌دهد و event handlerها را وصل می‌کند.

**Hydration mismatch** یعنی HTML سرور با اولین رندر مرورگر یکی نیست. React هشدار می‌دهد و ممکن است آن بخش را از نو در کلاینت بسازد که هم کندتر است و هم پرش ایجاد می‌کند.

علت‌های رایج:

- `Date.now()`، `new Date()` و `Math.random()` در رندر.
- `typeof window !== "undefined"` برای شاخه زدن در رندر.
- `localStorage` و `sessionStorage` در رندر اولیه.
- **locale و timezone**: سرور در UTC و مرورگر در تهران؛ `toLocaleString` نتیجه‌ی متفاوت می‌دهد.
- HTML نامعتبر، مثل `<div>` داخل `<p>` یا `<a>` تودرتو.
- extensionهای مرورگر که DOM را تغییر می‌دهند.

راه‌حل‌ها:

```jsx
"use client";
function Clock() {
  const [now, setNow] = useState<Date | null>(null); // مقدار اولیه‌ی ثابت، یکسان در سرور و کلاینت
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return <span>{now ? now.toLocaleTimeString("fa-IR") : "—"}</span>;
}
```

1. مقدار اولیه‌ی ثابت و به‌روزرسانی در Effect (مثل بالا).
2. تولید مقدار روی سرور و پاس دادن به عنوان prop (مثلاً timestamp ثابت).
3. `dynamic(() => import("./Chart"), { ssr: false })` برای بخش‌هایی که فقط در مرورگر معنا دارند (نمودار، ویجت وابسته به window).
4. تعیین صریح `timeZone` و locale در `Intl.DateTimeFormat`.
5. `suppressHydrationWarning` فقط هشدار **یک سطح** را پنهان می‌کند و علت را رفع نمی‌کند؛ فقط برای اختلاف عمدی و کوچک مثل timestamp.

## ۸.۵ استراتژی‌های رندر

| روش | HTML کی ساخته می‌شود | مناسب برای |
|---|---|---|
| **Static (SSG)** | زمان build | صفحه‌ی اصلی، بلاگ، مستندات، صفحه‌ی معرفی ارز |
| **ISR** (static با revalidate) | build و بعد دوره‌ای یا on-demand | لیست بازارها با به‌روزرسانی چنددقیقه‌ای، صفحه‌ی محصول |
| **Dynamic (SSR)** | هر درخواست | داشبورد شخصی، صفحه‌ی وابسته به cookie یا header |
| **CSR** | در مرورگر | بخش‌های کاملاً تعاملی بعد از ورود (پنل ترید با داده‌ی WebSocket) |

در App Router این‌ها انتخاب «صفحه‌ای» نیستند؛ از نحوه‌ی گرفتن داده و استفاده از APIهای پویا (`cookies()`، `headers()`، `searchParams`) استنتاج می‌شوند.

### Streaming و Suspense

```jsx
export default function Page() {
  return (
    <>
      <MarketHeader />                       {/* فوری */}
      <Suspense fallback={<ChartSkeleton />}>
        <PriceChart />                       {/* async؛ وقتی آماده شد stream می‌شود */}
      </Suspense>
      <Suspense fallback={<TableSkeleton />}>
        <RecentTrades />
      </Suspense>
    </>
  );
}
```

سرور بخش‌های آماده را فوراً می‌فرستد و هر Suspense وقتی داده‌اش آماده شد به صورت تکه‌ی جداگانه stream می‌شود. TTFB و FCP بهتر می‌شوند و کندترین درخواست کل صفحه را نگه نمی‌دارد. `loading.tsx` یک Suspense خودکار دور کل segment است. برای جلوگیری از **waterfall**، درخواست‌های مستقل را موازی شروع کن (`Promise.all`)، یا در کامپوننت‌های جدا داخل Suspenseهای جدا بگذار.

## ۸.۶ Server Actions

```ts
// app/actions.ts
"use server";
export async function addToWatchlist(prev: State, formData: FormData): Promise<State> {
  const session = await auth();                       // ۱. احراز هویت
  if (!session) return { error: "ابتدا وارد شوید" };
  const parsed = schema.safeParse({ id: formData.get("id") }); // ۲. اعتبارسنجی
  if (!parsed.success) return { error: "ورودی نامعتبر" };
  await db.watchlist.add(session.userId, parsed.data.id);
  revalidatePath("/watchlist");                       // ۳. به‌روزرسانی cache
  return { error: null };
}
```

Server Action تابعی است که روی سرور اجرا می‌شود ولی از فرم یا Client Component صدا زده می‌شود. Next.js برایش یک endpoint POST می‌سازد. در فرمِ Server Component، ارسال مستقیم Server Action بدون JavaScript هم کار می‌کند. در Client Component، Next.js ارسال پیش از hydration را در صف می‌گذارد. فرم به‌طور مستقیم فقط `FormData` را پاس می‌دهد. نمونه‌ی دوآرگومانی بالا را با `useActionState(addToWatchlist, { error: null })` وصل کن و dispatcher برگشتی را به `action` بده (بخش ۴.۵).

:::warn[هر Server Action یک endpoint عمومی است]
هر کسی می‌تواند آن را با هر ورودی‌ای صدا بزند. احراز هویت، بررسی دسترسی، اعتبارسنجی ورودی و rate limit داخل خود action لازم است. فقط پنهان بودن دکمه در UI کافی نیست.

:::

## ۸.۷ Caching (وابسته به نسخه)

caching در Next.js بین نسخه‌ها زیاد تغییر کرده و قبل از مصاحبه باید بپرسی پروژه روی کدام نسخه است. مفاهیم پایه:

- **Request memoization**: در یک رندر سرور، فراخوانی‌های تکراری با آرگومان یکسان یک بار اجرا می‌شوند (`fetch` خودکار، و `React.cache` برای توابع دیگر).
- **Data cache**: نتیجه‌ی fetch یا تابع بین درخواست‌ها ذخیره می‌شود و با زمان (`revalidate`) یا on-demand (`revalidateTag` و `revalidatePath`) باطل می‌شود.
- **Full route cache**: HTML و RSC payload صفحه‌های static در build ذخیره می‌شوند.
- **Router cache**: در مرورگر، payload صفحه‌های بازدیدشده برای back و forward سریع نگه داشته می‌شود.

تغییرات مهم:

- **نسخه‌ی ۱۴**: `fetch` به‌طور پیش‌فرض cache می‌شد، که منبع سردرگمی زیادی بود.
- **نسخه‌ی ۱۵**: پیش‌فرض cache نشدن شد و باید صریح گفت (`cache: "force-cache"` یا `next: { revalidate }`).
- **نسخه‌ی ۱۶**: مدل **Cache Components** با فعال کردن `cacheComponents: true` در `next.config`. با directive `"use cache"` روی یک تابع، کامپوننت یا فایل صریحاً می‌گویی چه چیزی cache شود، با `cacheLife` مدت آن را و با `cacheTag` برچسبش را تعیین می‌کنی. این مدل با Partial Prerendering ترکیب شده است: بخش ایستای صفحه از قبل ساخته می‌شود و بخش‌های پویا داخل Suspense stream می‌شوند. `revalidateTag` در این نسخه آرگومان دوم (پروفایل cacheLife) هم می‌گیرد ([اعلامیه‌ی Next.js 16](https://nextjs.org/blog/next-16)). برای نمونه، بعد از ویرایش عنوان یک پست در Server Action، `updateTag("post:42")` باعث می‌شود خواندن بعدی داده‌ی جدید را بگیرد. در فهرست عمومی که کمی تأخیر قابل قبول است، `revalidateTag("posts", "max")` می‌تواند نسخه‌ی قبلی را نشان بدهد و هم‌زمان آن را تازه کند. فرم تک‌آرگومانی `revalidateTag(tag)` منسوخ شده است. [updateTag](https://nextjs.org/docs/app/api-reference/functions/updateTag) · [revalidateTag](https://nextjs.org/docs/app/api-reference/functions/revalidateTag)

## ۸.۸ Proxy (Middleware)، Route Handler و Metadata

- **Proxy** (تا نسخه‌ی ۱۵ با نام `middleware.ts`؛ از ۱۶ فایل `proxy.ts` با تابع `proxy`، روی Node.js runtime): قبل از رسیدن درخواست به مسیر اجرا می‌شود. برای redirect، تشخیص زبان، rewrite، A/B test و چک سبک وجود cookie مناسب است. **تنها لایه‌ی auth نباشد**؛ دسترسی را در data layer و Server Action هم چک کن.
- **Route Handler** (`route.ts`): endpoint API مثل `GET` و `POST` برای webhook، مصرف‌کننده‌ی خارجی یا کلاینت موبایل.
- **Metadata و SEO**: `export const metadata` یا `generateMetadata` برای title و description و Open Graph؛ فایل‌های `sitemap.ts` و `robots.ts`؛ داده‌ی ساختاریافته (JSON-LD) در صفحه.
- **`next/image`**: ابعاد مشخص برای جلوگیری از CLS، lazy loading، فرمت‌های مدرن و اندازه‌های responsive. `priority` برای تصویر LCP.
- **`next/font`**: فونت self-host می‌شود (بدون درخواست به Google در runtime) و با `size-adjust` جابه‌جایی layout کم می‌شود.

## ۸.۹ مسیریابی پیشرفته، runtime، deploy و چندزبانه

### Parallel routes و intercepting routes

**Parallel routes** چند صفحه را **همزمان** در یک layout رندر می‌کنند. هر کدام یک **slot** است که با پوشه‌ی `@name` تعریف می‌شود و به عنوان prop به layout می‌رسد:

```text
app/trade/
  layout.tsx        ← ({ children, book, orders }) را می‌گیرد
  page.tsx          ← children
  @book/page.tsx    ← prop با نام book
  @orders/page.tsx  ← prop با نام orders
  @orders/default.tsx ← وقتی slot برای مسیر فعلی صفحه‌ای ندارد (در نسخه‌ی ۱۶ الزامی است)
```

هر slot loading و error مستقل خودش را دارد و می‌تواند جداگانه stream شود. مناسب داشبوردهایی است که بخش‌هایش مستقل بارگذاری می‌شوند، یا نمایش شرطی (مثلاً slot متفاوت برای کاربر واردشده).

**Intercepting routes** یک مسیر را در **زمینه‌ی صفحه‌ی فعلی** باز می‌کنند. الگوی کلاسیکش **modal با URL** است: کلیک روی یک سفارش در لیست، جزئیات را در modal باز می‌کند و URL به `/orders/123` تغییر می‌کند. refresh یا باز کردن مستقیم همان URL، صفحه‌ی کامل جزئیات را نشان می‌دهد. با پوشه‌هایی مثل `(.)orders/[id]` تعریف می‌شود و معمولاً با یک parallel route برای modal ترکیب می‌شود.

### Runtime: Node.js و Edge

|  | Node.js runtime | Edge runtime |
|---|---|---|
| کجا اجرا می‌شود | سرور معمولی یا serverless | نزدیک کاربر روی شبکه‌ی CDN (V8 isolate) |
| API | کامل Node (fs، کتابخانه‌های native، اتصال TCP به دیتابیس) | زیرمجموعه‌ی Web API (fetch، Request و Response، crypto) |
| شروع سرد | کندتر | بسیار سریع |
| مناسب | اکثر صفحه‌ها و API، کار با دیتابیس | منطق سبک و حساس به تأخیر |

از نسخه‌ی ۱۶، **`proxy.ts` (جانشین `middleware.ts`) روی Node.js runtime اجرا می‌شود** تا runtime آن قابل پیش‌بینی باشد. فایل `middleware.ts` هنوز کار می‌کند ولی deprecated شده است ([اعلامیه‌ی Next.js 16](https://nextjs.org/blog/next-16)). در نسخه‌ی ۱۵، Edge پیش‌فرض بود و runtimeِ Node.js در ۱۵٫۵ پایدار شد. runtime و نام فایل را از مستندات نسخه‌ی پروژه چک کن.

### Deploy

- **Vercel**: بدون پیکربندی؛ همه‌ی ویژگی‌ها (ISR، Image Optimization، edge) مدیریت‌شده.
- **Self-host با Node**: `next build` و `next start` روی سرور خودت، پشت reverse proxy مثل Nginx. ISR و cache روی دیسک همان سرور انجام می‌شوند؛ اگر چند نمونه داری، یک cache handler مشترک (مثلاً Redis) لازم است تا نمونه‌ها cache ناهمگام نداشته باشند.
- **Docker**: با `output: "standalone"` در `next.config`، فقط فایل‌های لازم برای اجرا کپی می‌شوند و image کوچک می‌شود.
- **Static export**: `output: "export"` فقط HTML و JS ایستا می‌سازد (بدون Server Component پویا، Server Action، ISR و proxy). برای سایت کاملاً ایستا روی CDN.
- **متغیرهای محیطی**: `NEXT_PUBLIC_` در **زمان build** در bundle کلاینت جایگذاری می‌شوند؛ تغییرشان نیاز به build دوباره دارد. متغیرهای سرور در runtime خوانده می‌شوند.

### چندزبانه (i18n) و RTL

App Router سیستم i18n داخلی Pages Router را ندارد و الگوی رایج این است:

```text
app/[locale]/layout.tsx     ← <html lang={locale} dir={locale === "fa" ? "rtl" : "ltr"}>
app/[locale]/page.tsx
proxy.ts                    ← اگر locale در URL نیست، از Accept-Language یا cookie تشخیص و redirect
messages/fa.json، messages/en.json
```

- پیام‌ها **روی سرور** بارگذاری می‌شوند و فقط پیام‌های لازم به Client Componentها پاس داده می‌شوند، تا bundle کلاینت شامل همه‌ی ترجمه‌ها نشود (کتابخانه‌هایی مثل next-intl این الگو را دارند).
- `generateStaticParams` برای pre-render همه‌ی زبان‌ها؛ `hreflang` و canonical در metadata برای SEO.
- فرمت عدد، تاریخ و ارز با `Intl` و locale درست (`fa-IR` برای ارقام فارسی، و تقویم شمسی با `calendar: "persian"`). **pluralization** با `Intl.PluralRules`.
- **RTL**: logical properties در CSS (فصل ۹)، و `dir` روی `<html>` بر اساس locale. اعداد، نمودار و کد LTR می‌مانند.

### اگر پرسیدند «چرا؟»

:::question{id="next-abd80264" level="senior"}
#### modal با URL قابل اشتراک را در Next.js چطور می‌سازی؟

با intercepting و parallel routes. یک slot مثل `@modal` در layout، و داخلش یک intercepting route مثل `(.)orders/[id]/page.tsx` که جزئیات را داخل modal رندر می‌کند. وقتی کاربر از داخل لیست روی سفارش کلیک می‌کند، مسیر intercept می‌شود: URL به `/orders/123` تغییر می‌کند ولی لیست زیر modal باقی می‌ماند. باز کردن مستقیم یا refresh همان URL، صفحه‌ی کامل `orders/[id]/page.tsx` را نشان می‌دهد. بستن modal با `router.back()`. مزیت: لینک قابل اشتراک، دکمه‌ی back درست، و حفظ context لیست.

:::

:::question{id="next-8e0b7797" level="senior"}
#### Next.js را روی سرور خودمان deploy می‌کنیم؛ به چه چیزهایی دقت می‌کنی؟

`output: "standalone"` برای image کوچک Docker؛ reverse proxy با فشرده‌سازی و HTTP/2؛ cache طولانی برای `/_next/static`. اگر چند نمونه پشت load balancer داریم، **cache handler مشترک** (مثل Redis) برای ISR و data cache، وگرنه هر نمونه cache خودش را دارد و کاربرها نسخه‌های متفاوت می‌بینند. یادم هست که `NEXT_PUBLIC_` در زمان build جایگذاری می‌شوند و برای هر محیط build جدا لازم است. همچنین health check، لاگ ساختاریافته، source map برای Sentry، و برنامه‌ی rollback.

:::

:::question{id="next-cd5f8758" level="mid"}
#### i18n را در App Router چطور پیاده می‌کنی؟

segment `[locale]` در ابتدای مسیرها؛ تشخیص زبان در proxy از URL، cookie یا `Accept-Language` و redirect؛ `lang` و `dir` روی `<html>` در layout. پیام‌ها روی سرور بارگذاری می‌شوند و فقط پیام‌های لازم به Client Componentها می‌رسند (مثلاً با next-intl) تا bundle کوچک بماند. فرمت عدد، تاریخ و ارز با `Intl`، pluralization با `Intl.PluralRules`، و `generateStaticParams` و `hreflang` برای SEO. برای RTL از logical properties استفاده می‌کنم و اعداد و نمودار را LTR نگه می‌دارم.

:::

## ۸.۱۰ مقایسه با Nuxt 3

| موضوع | Next.js (App Router) | Nuxt 3 |
|---|---|---|
| کامپوننت سرور | Server Component پیش‌فرض، بدون JS | همه‌ی کامپوننت‌ها hydrate می‌شوند؛ `.server.vue` و islands تجربی |
| گرفتن داده | `async` در Server Component | `useFetch` و `useAsyncData` با انتقال payload |
| API سرور | Route Handler و Server Action | `server/api` با Nitro |
| auto-import | ندارد | کامپوننت‌ها و composableها خودکار |
| reactivity | رندر دوباره‌ی تابع | ref و reactive و ردیابی خودکار وابستگی |

## سؤالات مصاحبه — فصل ۸

:::question{id="next-62d6b5ff" level="basic"}
#### پوشه‌ی \[id\] چه مقداری به صفحه می‌دهد؟

یک segment پویاست و مقدار آن بخش از URL در `params.id` به page، layout و `generateMetadata` می‌رسد. برای `/markets/BTC-USDT` مقدار `"BTC-USDT"` است. در نسخه‌های جدید `params` یک Promise است و باید await شود. `[...slug]` همه‌ی segmentهای باقی‌مانده را به صورت آرایه می‌گیرد و `[[...slug]]` اختیاری است.

:::

:::question{id="next-5f7e84dc" level="basic"}
#### چرا یک صفحه "use client" ندارد ولی یک دکمه دارد؟

در App Router پیش‌فرض Server Component است. صفحه‌ای که فقط داده می‌گیرد و نمایش می‌دهد نیازی به JS در مرورگر ندارد و روی سرور رندر می‌شود. دکمه‌ی علاقه‌مندی state و onClick دارد، پس Client Component است. مرز client را تا جای ممکن پایین می‌برم تا JS ارسالی کم بماند و بخش سنگین روی سرور بماند.

:::

:::question{id="next-3e12cccc" level="basic"}
#### آیا Client Component فقط در مرورگر رندر می‌شود؟

نه. روی سرور هم برای HTML اولیه پیش‌رندر (SSR) می‌شود و بعد در مرورگر hydrate می‌شود. «client» یعنی کدش به مرورگر فرستاده می‌شود و می‌تواند state، Effect و رویداد داشته باشد. به همین دلیل دسترسی به `window` یا `localStorage` در بدنه‌ی رندر Client Component هم خطا یا hydration mismatch می‌دهد و باید داخل Effect یا handler باشد.

:::

:::question{id="next-e8a010f2" level="mid"}
#### آیا Server Component باید از API خود برنامه fetch کند؟

نه. Server Component روی همان سرور اجرا می‌شود. fetch به `/api/...` یک رفت‌وبرگشت HTTP اضافه، serialize و deserialize اضافه، و در build مشکل URL مطلق دارد. مستقیم تابع data layer (دیتابیس یا سرویس بک‌اند) را صدا بزن. Route Handler برای مصرف‌کننده‌های بیرونی و کلاینت است.

:::

:::question{id="next-ea27408f" level="mid"}
#### چه چیزهایی را نمی‌توان از Server به Client به عنوان prop فرستاد؟

فقط مقادیر serializable قابل ارسال‌اند: رشته، عدد، boolean، null، آرایه، object ساده، Date، Map، Set و Promise. تابع (به جز Server Action)، نمونه‌ی class، Symbol محلی و شیءهایی با متد قابل ارسال نیستند. Symbol ثبت‌شده با `Symbol.for()` قابل انتقال است. props ارسالی ممکن است در HTML یا RSC payload دیده شوند، پس داده‌ی حساس (مثلاً کل رکورد کاربر از دیتابیس) را فیلتر کن و فقط فیلدهای لازم را بفرست.

:::

:::question{id="next-473cfbfb" level="basic"}
#### Hydration mismatch یعنی چه؟ چرا Date داخل render مشکل می‌سازد؟

HTML تولیدشده روی سرور با اولین رندر مرورگر یکی نیست. `new Date()` یا `Math.random()` روی سرور و مرورگر مقدار متفاوت می‌دهند، و timezone و locale سرور و مرورگر هم ممکن است متفاوت باشند. React هشدار می‌دهد و ممکن است آن بخش را دوباره در کلاینت بسازد که کندتر است و پرش ایجاد می‌کند. علت‌های دیگر: `localStorage` و `window` در رندر، HTML نامعتبر، extensionها.

:::

:::question{id="next-5f974b6e" level="mid"}
#### راه‌حل‌های hydration mismatch چیست؟ suppressHydrationWarning علت را رفع می‌کند؟

مقدار اولیه‌ی ثابت در رندر (مثلاً `null` یا `"—"`) و مقدار واقعی در Effect بعد از mount؛ تولید مقدار روی سرور و پاس دادن به عنوان prop؛ تعیین صریح `timeZone` و locale؛ `dynamic` با `ssr: false` برای بخش‌های فقط-مرورگر؛ اصلاح HTML نامعتبر.

`suppressHydrationWarning` فقط هشدار را برای یک سطح از عنصر پنهان می‌کند و اختلاف را رفع نمی‌کند. فقط برای اختلاف عمدی و کوچک مثل timestamp یا ویژگی تم روی `<html>` مناسب است.

:::

:::question{id="next-36810ce2" level="mid"}
#### SSR، SSG، ISR و CSR را مقایسه کن. برای لیست بازارها، بلاگ و داشبورد کاربر کدام؟

SSG در build ساخته می‌شود و سریع‌ترین است ولی داده ثابت است. ISR static است با revalidate دوره‌ای یا on-demand. SSR در هر درخواست اجرا می‌شود و داده‌ی تازه و شخصی دارد ولی TTFB بالاتری دارد. CSR در مرورگر رندر می‌شود و SEO و نمایش اولیه‌ی ضعیف‌تری دارد.

بلاگ و صفحه‌ی معرفی: SSG یا ISR. لیست بازارها: ISR با revalidate کوتاه یا on-demand، به‌علاوه‌ی آپدیت قیمت در کلاینت با WebSocket. داشبورد شخصی: dynamic SSR برای shell و داده‌ی اولیه، و بخش‌های پرتغییر در کلاینت با Query.

:::

:::question{id="next-c0cb212a" level="mid"}
#### Streaming و Suspense در Next.js چه چیزی را بهبود می‌دهند؟

سرور به جای منتظر ماندن برای کندترین داده، بخش‌های آماده را فوراً می‌فرستد و هر Suspense وقتی داده‌اش آماده شد stream می‌شود. TTFB و FCP بهتر می‌شوند، کاربر زودتر محتوا می‌بیند، و بخش‌های آماده زودتر قابل تعامل‌اند (selective hydration). `loading.tsx` Suspense خودکار segment است. باید مراقب waterfall بود و درخواست‌های مستقل را موازی شروع کرد.

:::

:::question{id="next-9985d7cc" level="mid"}
#### Server Actions چه هستند و چه ملاحظات امنیتی دارند؟

توابعی با `"use server"` که روی سرور اجرا می‌شوند و مستقیم از فرم یا Client Component صدا زده می‌شوند. Next.js برایشان endpoint POST می‌سازد. فرم Server Component می‌تواند بدون JavaScript ارسال شود و در Client Component ارسال اولیه تا hydration در صف می‌ماند. `useActionState` state قبلی و داده‌ی فرم را به اکشن می‌دهد و وضعیت pending را به UI برمی‌گرداند.

امنیت: هر action یک endpoint عمومی است و هر کسی می‌تواند با هر ورودی صدایش بزند. پس احراز هویت، بررسی دسترسی (آیا این کاربر مالک این سفارش است؟)، اعتبارسنجی با Zod و rate limit داخل خود action لازم است. بعد از تغییر هم `revalidatePath` یا `revalidateTag`.

:::

:::question{id="next-0475c5cd" level="senior"}
#### لایه‌های cache در Next.js را توضیح بده. در نسخه‌های جدید چه تغییری کرد؟

چهار لایه: request memoization (حذف تکرار در یک رندر)، data cache (نتیجه‌ی fetch بین درخواست‌ها با revalidate زمانی یا tag)، full route cache (HTML و payload صفحه‌های static) و router cache (در مرورگر برای ناوبری سریع). باطل‌سازی با `revalidatePath` و `revalidateTag`.

در ۱۴ `fetch` پیش‌فرض cache می‌شد که باعث سردرگمی زیادی بود. از ۱۵ پیش‌فرض cache نشدن است. نسخه‌های جدیدتر مدل صریح‌تری با `"use cache"`، `cacheLife` و `cacheTag` دارند. در مصاحبه می‌گویم مفاهیم را می‌دانم و API دقیق را با مستندات نسخه‌ی پروژه تطبیق می‌دهم. برای داده‌ی مالی هم cache طولانی را فقط برای داده‌ی غیرحساس به زمان استفاده می‌کنم.

:::

:::question{id="next-45efe353" level="senior"}
#### Middleware برای چه مناسب است؟ برای auth کافی است؟

قبل از route اجرا می‌شود و برای redirect (مثلاً کاربر واردنشده به login)، تشخیص زبان و rewrite، A/B test، هدرهای امنیتی و چک سبک وجود session cookie مناسب است. باید سریع باشد چون روی هر درخواست اجرا می‌شود.

برای auth **کافی نیست**: فقط وجود cookie را دیده و دسترسی به منبع خاص را چک نکرده، و امکان دور زدن یا باگ در matcher هم وجود دارد. اصل defense in depth: بررسی session و مجوز در data layer، Server Action و Route Handler هم انجام می‌شود.

:::

:::question{id="next-518180c8" level="senior"}
#### SEO در App Router را چطور پیاده می‌کنی؟

`generateMetadata` برای title، description، canonical و Open Graph پویا (مثلاً «قیمت بیت‌کوین»)؛ `sitemap.ts` و `robots.ts`؛ JSON-LD برای داده‌ی ساختاریافته؛ رندر محتوای اصلی روی سرور (SSG یا ISR) تا crawler آن را ببیند؛ `next/image` با alt مناسب؛ Core Web Vitals خوب (که روی رتبه اثر دارند)؛ `lang="fa"` و `dir="rtl"` و hreflang برای چندزبانه. صفحه‌های پشت login هم `noindex`.

:::

:::question{id="next-79fa1640" level="senior"}
#### Next.js را با Nuxt 3 مقایسه کن.

هر دو فریم‌ورک full-stack با SSR، SSG و ISR و مسیریابی فایل‌محور هستند. فرق اصلی: Next.js با Server Componentها بخشی از درخت را بدون JS به مرورگر نمی‌فرستد، ولی در Nuxt همه‌ی کامپوننت‌ها hydrate می‌شوند (islands محدودتر است). در Nuxt گرفتن داده با `useFetch` و `useAsyncData` و انتقال payload انجام می‌شود، و در Next با `async` در Server Component. Nuxt auto-import و Nitro برای API سرور دارد؛ Next، Route Handler و Server Action. در reactivity، Vue ردیابی خودکار وابستگی دارد و React تابع را دوباره اجرا می‌کند و memo را صریح (یا با Compiler) انجام می‌دهد.

تجربه‌ی هر دو کمک می‌کند trade-offها را بهتر ببینم.

:::
