---
title: "TanStack Query: مدیریت داده‌ی سرور"
order: 6
chapter: 6
legacyId: "sec-query"
---

**Server state** با client state فرق اساسی دارد: مالکش سرور است، از راه دور و به صورت async می‌آید، ممکن است بدون اطلاع تو کهنه شود، و بین چند کامپوننت مشترک است. TanStack Query برای همین مسئله ساخته شده: cache، حذف درخواست تکراری، refetch در پس‌زمینه، retry، و حالت‌های loading و error.

## ۶.۱ راه‌اندازی

```tsx
// app/providers.tsx
"use client";
export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(() => new QueryClient({
    defaultOptions: { queries: { staleTime: 30_000 } },
  }));
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
```

**QueryClient** همان cache و تنظیمات پیش‌فرض است. **QueryClientProvider** آن را با Context در اختیار همه‌ی hookها قرار می‌دهد. client را در `useState` بساز تا در هر رندر از نو ساخته نشود. در SSR هم این کار باعث می‌شود cache بین درخواست‌های کاربران مختلف مشترک نشود.

## ۶.۲ useQuery: queryKey و queryFn

```ts
function useMarkets(search: string, page: number) {
  return useQuery({
    queryKey: ["markets", { search, page }],
    queryFn: async ({ signal }) => {
      const res = await fetch(`/api/markets?q=${encodeURIComponent(search)}&page=${page}`, { signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`); // بدون این، خطا موفقیت حساب می‌شود
      return (await res.json()) as { items: Market[]; total: number };
    },
  });
}
```

- **queryKey** هویت داده در cache است. آرایه‌ای قابل serialize است و ترتیب کلیدهای object در آن مهم نیست. **هر متغیری که queryFn از آن استفاده می‌کند باید در key باشد.** اگر `search` در fn باشد ولی در key نباشد، تغییر search درخواست جدید نمی‌سازد و داده‌ی قدیمی نمایش داده می‌شود. `@tanstack/eslint-plugin-query` این را چک می‌کند.
- **queryFn** هر تابعی است که Promise برمی‌گرداند. برای خطا **باید throw کند یا Promise رد‌شده برگرداند**، چون Query فقط reject را خطا می‌شناسد و fetch برای 500 reject نمی‌شود.
- **signal**: Query یک AbortSignal می‌دهد. وقتی query قبلی بی‌مصرف شود، می‌تواند لغو شود. لغو درخواست شبکه به مصرف signal در fetch وابسته است. اگر همان key هنوز observer دیگری داشته باشد، unmount یک کامپوننت لزوماً درخواست مشترک را لغو نمی‌کند.

### ساختار key به صورت سلسله‌مراتبی

```ts
const marketKeys = {
  all: ["markets"] as const,
  lists: () => [...marketKeys.all, "list"] as const,
  list: (f: Filters) => [...marketKeys.lists(), f] as const,
  detail: (id: string) => [...marketKeys.all, "detail", id] as const,
};
// invalidate همه‌ی لیست‌ها بدون دست زدن به detailها:
queryClient.invalidateQueries({ queryKey: marketKeys.lists() });
```

## ۶.۳ حالت‌ها: pending، error، success و fetching

| فیلد | معنی |
|---|---|
| `status: 'pending'` / `isPending` | query هنوز موفق نشده و وضعیت آن pending است؛ حتی اگر fetch هنوز شروع نشده باشد |
| `status: 'error'` / `isError` | آخرین تلاش شکست خورد (`error` موجود است) |
| `status: 'success'` / `isSuccess` | داده موجود است |
| `fetchStatus: 'fetching'` / `isFetching` | الان درخواستی در جریان است (حتی refetch در پس‌زمینه) |
| `isLoading` | `isPending && isFetching`: بار اول در حال گرفتن |
| `isPlaceholderData` | داده‌ی نمایشی موقت است (مثلاً صفحه‌ی قبلی) |

```jsx
const { data, isPending, isError, error, isFetching, refetch } = useMarkets(q, page);
if (isPending) return <TableSkeleton />;
if (isError) return <ErrorState message={error.message} onRetry={() => refetch()} />;
if (data.items.length === 0) return <EmptyState query={q} />;   // موفق ولی خالی
return <>{isFetching && <SmallSpinner />}<MarketTable rows={data.items} /></>;
```

**خالی با خطا فرق دارد.** خالی یعنی درخواست موفق بود و چیزی پیدا نشد؛ پیام راهنما نشان بده («بازاری با این نام نیست»). خطا یعنی نتوانستیم بفهمیم؛ پیام خطا و دکمه‌ی Retry نشان بده. 200 با آرایه‌ی خالی، خطا نیست.

## ۶.۴ پیش‌فرض‌های مهم

- **`staleTime` = ۰**: داده بلافاصله بعد از دریافت stale (کهنه) حساب می‌شود.
- **refetch خودکار برای داده‌ی stale**: هنگام mount شدن مصرف‌کننده‌ی جدید، **focus پنجره** و reconnect شبکه.
- **`gcTime` = ۵ دقیقه**: داده‌ای که هیچ مصرف‌کننده‌ی فعالی ندارد بعد از این مدت از cache پاک می‌شود.
- **retry = ۳** با backoff نمایی در کلاینت.
- **structural sharing**: اگر داده‌ی جدید با قبلی یکسان باشد، reference حفظ می‌شود تا رندر بی‌دلیل اتفاق نیفتد.
- **dedup**: چند کامپوننت با یک key فقط یک درخواست می‌فرستند.

::viz[چرخه‌ی cache: fresh، stale، inactive و gc]{name="query-lifecycle" caption="staleTime و gcTime را تغییر بده و با دکمه‌ها mount، focus و unmount را امتحان کن. «پخش نمایش» یک سناریوی کامل را اجرا می‌کند."}

### staleTime و gcTime

- **staleTime**: «داده تا کی تازه است؟» تا وقتی داده تازه است، محرک‌های معمول مبتنی بر stale بودن مثل mount و focus آن را دوباره نمی‌گیرند. polling با `refetchInterval` مستقل است و invalidation یا گزینه‌ی `always` رفتار متفاوتی دارند. **stale شدن یعنی کاندید refetch، نه حذف.** داده‌ی stale همچنان نمایش داده می‌شود و در پس‌زمینه تازه می‌شود (stale-while-revalidate).
- **gcTime**: «داده‌ی بی‌مصرف تا کی در حافظه بماند؟»
- **`refetch()` دستی** منتظر پایان staleTime نمی‌ماند. وضعیت شبکه و درخواست در جریان تعیین می‌کنند آیا همان لحظه درخواست تازه‌ای شروع می‌شود.

انتخاب staleTime به ماهیت داده بستگی دارد: لیست ارزها و تنظیمات چند دقیقه تا ساعت؛ پروفایل کاربر چند دقیقه؛ قیمت لحظه‌ای را با WebSocket مدیریت کن، نه با polling کوتاه.

## ۶.۵ صفحه‌بندی و جست‌وجو

```jsx
const [search, setSearch] = useState("");
const [page, setPage] = useState(1);
const q = useDebouncedValue(search, 300);
const { data, isPlaceholderData } = useQuery({
  queryKey: ["markets", { q, page }],
  queryFn: ({ signal }) => fetchMarkets({ q, page, signal }),
  placeholderData: keepPreviousData, // صفحه‌ی قبلی تا رسیدن صفحه‌ی جدید نمایش داده می‌شود
});
const totalPages = data ? Math.ceil(data.total / PAGE_SIZE) : 1;

<input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
<button disabled={page >= totalPages || isPlaceholderData} onClick={() => setPage((p) => p + 1)}>بعدی</button>
```

نکات این الگو:

- `search` و `page` هر دو در key هستند، پس هر ترکیب cache جداگانه دارد و برگشت به صفحه‌ی قبل فوری است.
- **با تغییر فیلتر، page به ۱ برمی‌گردد**، چون صفحه‌ی ۳ نتیجه‌ی قبلی ممکن است در فیلتر جدید وجود نداشته باشد.
- `items.length` تعداد آیتم‌های صفحه‌ی فعلی است و `total` تعداد کل نتایج در سرور.
- **فیلتر باید سمت سرور انجام شود.** فیلتر کردن ده ردیف فعلی در کلاینت نتایج صفحه‌های دیگر را پنهان می‌کند.
- **دکمه‌ی بعدی** در صفحه‌ی آخر و هنگام نمایش placeholder غیرفعال است.
- متن input (فوری) با مقدار debounced که در key است (تأخیری) فرق دارد.
- `prefetchQuery` برای صفحه‌ی بعد تجربه را روان‌تر می‌کند.

### Infinite scroll

```js
const query = useInfiniteQuery({
  queryKey: ["trades", symbol],
  queryFn: ({ pageParam, signal }) => fetchTrades({ symbol, cursor: pageParam, signal }),
  initialPageParam: null as string | null,
  getNextPageParam: (last) => last.nextCursor ?? undefined, // undefined یعنی صفحه‌ی دیگری نیست
});
const rows = query.data?.pages.flatMap((p) => p.items) ?? [];
```

**Cursor** در برابر **offset**: با offset، اگر آیتم جدیدی اضافه شود آیتم‌ها جابه‌جا می‌شوند و تکرار یا جاافتادگی پیش می‌آید. cursor (مثلاً «بعد از این id») برای فید و تاریخچه‌ی پرتغییر پایدار است.

## ۶.۶ Mutation و invalidation

```tsx
const queryClient = useQueryClient();
const rename = useMutation({
  mutationFn: async (name: string) => {
    const res = await fetch("/api/watchlist", { method: "POST", body: JSON.stringify({ name }),
      headers: { "Content-Type": "application/json" } });
    if (!res.ok) throw new Error((await res.json()).message ?? "خطا");
    return res.json();
  },
  onSuccess: () => queryClient.invalidateQueries({ queryKey: ["watchlist"] }),
});

<button disabled={rename.isPending} onClick={() => rename.mutate(name)}>ذخیره</button>
{rename.isError && <p role="alert">{rename.error.message}</p>}
```

- **query** برای خواندن است: خودکار، cache‌شونده و قابل تکرار. **mutation** برای تغییر است: با `mutate` یا `mutateAsync` شروع می‌شود. رکوردش در MutationCache می‌ماند، ولی QueryCache خودکار تغییر نمی‌کند. retry پیش‌فرض ندارد.
- **چرا POST موفق لیست را خودکار تازه نمی‌کند؟** چون Query نمی‌داند این mutation روی کدام key اثر دارد. باید خودت در `onSuccess` با `invalidateQueries` (stale کردن و refetch queryهای فعال) یا `setQueryData` (قرار دادن مستقیم پاسخ سرور در cache) اعلام کنی.
- **پاسخ 4xx هم باید throw شود**، وگرنه mutation موفق حساب می‌شود و پیام خطای اعتبارسنجی نمایش داده نمی‌شود.
- `mutate` خطا را throw نمی‌کند و از callbackها استفاده می‌کند. `mutateAsync` Promise برمی‌گرداند و نیاز به try/catch دارد.

### Optimistic update

```ts
useMutation({
  mutationFn: toggleFavorite,
  onMutate: async (id) => {
    await queryClient.cancelQueries({ queryKey: ["favorites"] });  // تا refetch آن را بازنویسی نکند
    const prev = queryClient.getQueryData<string[]>(["favorites"]);
    if (prev === undefined) return; // تا داده‌ی پایه نداریم، کش خوش‌بینانه نمی‌سازیم
    queryClient.setQueryData<string[]>(["favorites"], (old = prev) =>
      old.includes(id) ? old.filter((x) => x !== id) : [...old, id]);
    return { prev };
  },
  onError: (_e, _id, snapshot) => {
    if (snapshot) queryClient.setQueryData(["favorites"], snapshot.prev);
  },
  onSettled: () => queryClient.invalidateQueries({ queryKey: ["favorites"] }),
});
```

این نمونه فرض می‌کند روی فهرست علاقه‌مندی فقط یک mutation در جریان است. اگر A و B هم‌زمان اجرا شوند، rollback کل فهرست برای A ممکن است تغییر موفق B را پاک کند. برای هم‌زمانی، تغییر موقت هر عملیات را جدا روی داده‌ی سرور نمایش بده یا عملیات را در UI صف کن. برای کارهای کم‌خطر و برگشت‌پذیر مثل علاقه‌مندی و لایک مناسب است. **برای عملیات مالی (سفارش، برداشت) optimistic نکن**؛ منتظر تأیید سرور بمان.

## ۶.۷ داده‌ی real-time با Query

1. snapshot اولیه با `useQuery`.
2. پیام‌های WebSocket با `setQueryData` روی cache اعمال می‌شوند (برای delta)، یا `invalidateQueries` صدا زده می‌شود (برای رویدادی مثل «سفارش شما پر شد»).
3. `staleTime: Infinity` برای آن key، تا refetch خودکار با جریان WebSocket رقابت نکند.
4. بعد از reconnect یک بار invalidate کن تا شکاف پر شود.

## ۶.۸ Query در Next.js App Router

در Server Component داده را prefetch کن، cache را dehydrate کن و با `HydrationBoundary` به کلاینت بفرست. Client Component همان key را با `useQuery` می‌خواند و داده را بدون درخواست دوباره دارد. اگر داده فقط یک بار برای رندر لازم است و تعامل کلاینتی ندارد، fetch مستقیم در Server Component کافی است و Query لازم نیست.

## ۶.۹ اگر Query نبود چه چیزهایی باید می‌ساختی؟

cache بر اساس key؛ dedup درخواست‌های همزمان؛ مدیریت loading و error و empty؛ لغو درخواست قدیمی (race condition)؛ retry با backoff؛ refetch روی focus و reconnect؛ invalidation بعد از تغییر؛ garbage collection؛ اشتراک داده بین کامپوننت‌ها؛ صفحه‌بندی با حفظ داده‌ی قبلی. این فهرست جواب خوبی برای «چرا از Query استفاده می‌کنی؟» هم هست.

## سؤالات مصاحبه — فصل ۶

:::question{id="query-5cd74936" level="basic"}
#### queryKey و queryFn چه فرقی دارند؟

queryKey هویت داده در cache است؛ queryFn روش گرفتن آن. هر متغیری که fn از آن استفاده می‌کند باید در key باشد تا با تغییرش ورودی cache جدید و درخواست جدید ساخته شود. key قابل serialize است و برای invalidation سلسله‌مراتبی استفاده می‌شود، مثلاً `['markets']` همه‌ی لیست‌ها و جزئیات را می‌گیرد.

:::

:::question{id="query-bf6fcb93" level="basic"}
#### QueryClientProvider چه می‌کند؟ چرا QueryClient را در useState می‌سازی؟

یک QueryClient (cache و تنظیمات پیش‌فرض) را از طریق Context در اختیار همه‌ی hookها قرار می‌دهد. اگر client در بدنه‌ی کامپوننت ساخته شود، هر رندر cache از دست می‌رود. اگر در سطح ماژول ساخته شود، در SSR بین درخواست‌های کاربران مختلف مشترک می‌شود که هم نشت داده است و هم باگ. `useState(() => new QueryClient())` یک بار برای هر نمونه‌ی برنامه می‌سازد.

:::

:::question{id="query-f1123616" level="basic"}
#### چرا queryFn باید برای خطا throw کند؟

Query فقط Promise رد‌شده را خطا تشخیص می‌دهد. fetch برای 404 و 500 reject نمی‌شود، پس اگر `res.ok` را چک نکنی و throw نکنی، بدنه‌ی خطا به عنوان data ذخیره می‌شود، status برابر success می‌شود، retry اتفاق نمی‌افتد و UI داده‌ی خراب نمایش می‌دهد. axios خودش برای غیر 2xx reject می‌شود.

:::

:::question{id="query-b64c5bb2" level="basic"}
#### isPending و isFetching چه فرقی دارند؟

`isPending` یعنی هنوز هیچ داده‌ای در cache نیست، پس skeleton کامل نشان می‌دهم. `isFetching` یعنی الان درخواستی در جریان است، حتی refetch پس‌زمینه با داده‌ی موجود، پس یک نشانگر کوچک نشان می‌دهم و محتوا را پنهان نمی‌کنم. `isLoading` ترکیب هر دو است: بار اول در حال گرفتن. استفاده‌ی اشتباه از isFetching برای skeleton باعث چشمک زدن صفحه در هر focus می‌شود.

:::

:::question{id="query-911e1eeb" level="basic"}
#### نتیجه‌ی خالی با خطا چه فرقی دارد؟

خالی یعنی درخواست موفق بود (مثلاً 200 با آرایه‌ی خالی) ولی داده‌ای نبود؛ empty state با راهنما نمایش می‌دهم، مثل «نتیجه‌ای برای btcx نیست» یا پیشنهاد پاک کردن فیلتر. خطا یعنی نتوانستیم بفهمیم؛ پیام قابل فهم و دکمه‌ی Retry نمایش می‌دهم. اشتباه گرفتن این دو کاربر را گمراه می‌کند: «هیچ سفارشی ندارید» وقتی واقعاً سرور در دسترس نیست، خطرناک است.

:::

:::question{id="query-b10f9b73" level="mid"}
#### چرا search و page در query key هستند؟ اگر fn به search وابسته باشد ولی key ثابت بماند چه می‌شود؟

هر ترکیب search و page ورودی cache جداگانه دارد. تغییرشان درخواست جدید می‌سازد و برگشت به ترکیب قبلی از cache فوری است. اگر key ثابت بماند، Query تغییر را نمی‌بیند: درخواست جدیدی نمی‌فرستد و داده‌ی search قبلی را برای search جدید نشان می‌دهد. این باگ ساکت است. eslint-plugin-query آن را می‌گیرد.

:::

:::question{id="query-185fd434" level="mid"}
#### چرا با تغییر فیلتر page را به ۱ برمی‌گردانی؟ items.length با total چه فرقی دارد؟

صفحه‌ی فعلی ممکن است در نتیجه‌ی فیلتر جدید وجود نداشته باشد. مثلاً روی صفحه‌ی ۵ هستی و فیلتر جدید فقط دو صفحه نتیجه دارد، پس صفحه‌ی خالی یا خطا می‌بینی. `items.length` تعداد آیتم‌های همین صفحه است (حداکثر اندازه‌ی صفحه) و `total` تعداد کل نتایج در سرور که برای محاسبه‌ی تعداد صفحات و غیرفعال کردن «بعدی» لازم است.

:::

:::question{id="query-f0a76a51" level="mid"}
#### staleTime و gcTime چه چیزی را تعیین می‌کنند؟ stale شدن یعنی حذف داده؟

staleTime مدت تازه بودن داده است. در این مدت محرک‌های معمولِ وابسته به stale بودن refetch نمی‌کنند (پیش‌فرض صفر). polling مستقل است. gcTime مدت ماندن داده‌ی بی‌مصرف در cache است (پیش‌فرض ۵ دقیقه). stale یعنی کاندید refetch، نه حذف: داده‌ی stale همچنان نمایش داده می‌شود و در mount، focus یا reconnect در پس‌زمینه تازه می‌شود. `refetch()` دستی منتظر پایان staleTime نمی‌ماند.

:::

:::question{id="query-c8984714" level="mid"}
#### query و mutation چه فرقی دارند؟ چرا POST موفق لیست را خودکار تازه نمی‌کند؟

query خواندنی، خودکار، cache‌شونده و تکرارپذیر است. mutation تغییردهنده است، با فراخوانی صریح شروع می‌شود. رکورد آن در MutationCache نگه‌داری می‌شود و retry پیش‌فرض ندارد. Query نمی‌داند mutation روی کدام داده اثر دارد. باید در `onSuccess` با `invalidateQueries` آن key را stale کنی تا queryهای فعال refetch شوند، یا با `setQueryData` پاسخ سرور را مستقیم در cache بگذاری که یک درخواست کمتر است.

:::

:::question{id="query-4e3115ef" level="mid"}
#### placeholderData با keepPreviousData در صفحه‌بندی چه فایده‌ای دارد؟

هنگام رفتن به صفحه‌ی جدید (key جدید) هنوز داده‌ای برای آن key نیست و بدون این گزینه status به pending برمی‌گردد و جدول با skeleton عوض می‌شود. keepPreviousData داده‌ی صفحه‌ی قبل را تا رسیدن صفحه‌ی جدید نگه می‌دارد. `isPlaceholderData` به ما می‌گوید داده موقت است تا مثلاً دکمه‌ی «بعدی» را غیرفعال کنیم یا جدول را کم‌رنگ نشان دهیم.

:::

:::question{id="query-e78c9488" level="senior"}
#### Optimistic update را با rollback توضیح بده. کجا استفاده نمی‌کنی؟

در `onMutate` اول queryهای آن key را cancel می‌کنم تا refetch در جریان تغییر را بازنویسی نکند، snapshot cache را نگه می‌دارم و cache را با نتیجه‌ی مورد انتظار به‌روز می‌کنم. snapshot را به عنوان context برمی‌گردانم. در `onError` snapshot را برمی‌گردانم و در `onSettled` invalidate می‌کنم تا با سرور هماهنگ شوم.

برای عملیات مالی (سفارش، برداشت، انتقال) استفاده نمی‌کنم. نمایش موفقیتی که بعد برگردد، اعتماد را خراب می‌کند و پیامد واقعی دارد. آنجا وضعیت pending شفاف و منتظر تأیید سرور ماندن درست است.

:::

:::question{id="query-8020149b" level="senior"}
#### داده‌ی real-time (WebSocket) را با TanStack Query چطور ترکیب می‌کنی؟

snapshot اولیه با `useQuery`، و پیام‌های WebSocket با `setQueryData` روی همان key (برای delta)، یا `invalidateQueries` برای رویدادها مثل پر شدن سفارش. staleTime را برای آن key بی‌نهایت می‌گذارم تا refetch خودکار با جریان WebSocket رقابت نکند. sequence number را چک می‌کنم و در صورت شکاف، یا بعد از reconnect، یک بار invalidate می‌کنم. برای داده‌ی خیلی پرتغییر مثل order book، cache Query را دور می‌زنم و از store اختصاصی با selector استفاده می‌کنم، چون هر `setQueryData` همه‌ی مصرف‌کننده‌های آن key را آپدیت می‌کند.

:::

:::question{id="query-9600506a" level="senior"}
#### Infinite scroll با useInfiniteQuery؛ cursor بهتر است یا offset؟

`useInfiniteQuery` صفحه‌ها را در `data.pages` نگه می‌دارد. `getNextPageParam` از آخرین صفحه پارامتر بعدی را درمی‌آورد و `undefined` یعنی تمام شد. صفحه‌ی بعد را با IntersectionObserver روی یک sentinel در انتهای لیست درخواست می‌کنم. برای داده‌ی پرتغییر مثل تاریخچه‌ی معاملات یا فید، cursor بهتر است: offset با اضافه شدن آیتم جدید جابه‌جا می‌شود و تکرار یا جاافتادگی می‌دهد. برای لیست طولانی هم virtualization و `maxPages` را در نظر می‌گیرم.

:::

:::question{id="query-ed737dc1" level="senior"}
#### اگر TanStack Query نبود خودت چه چیزهایی را باید پیاده می‌کردی؟

cache بر اساس key، dedup درخواست‌های همزمان یک key، حالت‌های loading، error و empty، لغو درخواست قدیمی و جلوگیری از race condition، retry با backoff، refetch روی focus و reconnect، invalidation بعد از mutation، garbage collection داده‌ی بی‌مصرف، structural sharing برای جلوگیری از رندر بی‌دلیل، و صفحه‌بندی با حفظ داده‌ی قبلی. همین فهرست نشان می‌دهد چرا `useEffect` و `useState` دستی برای داده‌ی سرور در پروژه‌ی واقعی کافی نیست.

:::
