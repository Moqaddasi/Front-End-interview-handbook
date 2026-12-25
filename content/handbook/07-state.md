---
title: "مدیریت state: Redux، Zustand و URL"
order: 7
chapter: 7
legacyId: "sec-state"
---

سؤال اصلی این فصل «Redux بلدی؟» نیست. سؤال این است که **«هر داده جایش کجاست؟»** جواب Senior با دسته‌بندی شروع می‌شود.

## ۷.۱ چهار نوع state

| نوع | مثال | ابزار مناسب |
|---|---|---|
| **Server state** | لیست بازارها، سفارش‌ها، پروفایل | TanStack Query، RTK Query، Server Component |
| **Local UI state** | باز بودن dropdown، متن input | `useState` در خود کامپوننت |
| **Global client state** | تم، layout داشبورد، انتخاب‌های چند صفحه | Zustand، Redux، Context (برای کم‌تغییر) |
| **URL state** | فیلتر، صفحه، تب فعال، بازار انتخاب‌شده | search params و segment مسیر |

قاعده‌ها:

- **داده‌ی سرور را در Redux کپی نکن.** دو منبع حقیقت می‌سازد که از هم جدا می‌شوند، و باید cache، invalidation و loading را دستی بازسازی کنی.
- **کل شیء را کپی نکن؛ id را نگه دار.** اگر بازار انتخاب‌شده را به صورت کامل در state انتخاب‌ها کپی کنی، با آپدیت قیمت کهنه می‌شود. `selectedMarketId` را نگه دار و شیء را هنگام رندر از داده‌ی سرور پیدا کن (normalization).
- **هر چیزی که باید قابل share، bookmark و back/forward باشد در URL قرار بگیرد.**

## ۷.۲ Redux Toolkit

Redux یک **store واحد** است. state فقط با **dispatch یک action** تغییر می‌کند و **reducer**ها state جدید را به صورت pure می‌سازند. جریان یک‌طرفه و قابل پیش‌بینی است و در DevTools قابل ردیابی (time-travel).

**Redux Toolkit (RTK)** روش استاندارد امروزی است و boilerplate قدیمی را حذف کرده است:

```tsx
// features/watchlist/slice.ts
const watchlistSlice = createSlice({
  name: "watchlist",
  initialState: { ids: [] as string[], layout: "grid" as "grid" | "list" },
  reducers: {
    toggle(state, action: PayloadAction<string>) {
      const i = state.ids.indexOf(action.payload);
      i === -1 ? state.ids.push(action.payload) : state.ids.splice(i, 1); // Immer: به نظر mutate، در واقع immutable
    },
    setLayout(state, action: PayloadAction<"grid" | "list">) { state.layout = action.payload; },
  },
});
export const { toggle, setLayout } = watchlistSlice.actions;

// store.ts
export const store = configureStore({ reducer: { watchlist: watchlistSlice.reducer } });
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
export const useAppSelector = useSelector.withTypes<RootState>();
export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
```

- **`createSlice`**: action و reducer را یک‌جا می‌سازد.
- **Immer**: کد «mutating» داخل reducer را به آپدیت immutable تبدیل می‌کند.
- **`configureStore`**: DevTools، thunk و چک‌های development (تشخیص mutate و مقدار غیرقابل serialize) را خودکار تنظیم می‌کند.
- **RTK Query**: لایه‌ی data fetching و cache داخل Redux، مشابه TanStack Query. اگر پروژه Redux دارد، انتخاب طبیعی است.

### Selector و memoization

```js
const selectIds = (s: RootState) => s.watchlist.ids;
// ❌ هر بار آرایه‌ی جدید، پس کامپوننت در هر dispatch رندر می‌شود
const bad = useAppSelector((s) => s.watchlist.ids.filter(Boolean));
// ✅ با createSelector فقط وقتی ورودی تغییر کند نتیجه‌ی جدید ساخته می‌شود
const selectCount = createSelector([selectIds], (ids) => ids.length);
```

`useSelector` بعد از هر dispatch، selector را اجرا می‌کند و نتیجه را با `===` مقایسه می‌کند. اگر نتیجه reference جدید باشد، کامپوننت رندر می‌شود. پس selector باید یا مقدار موجود در state را مستقیم برگرداند یا memoize شده باشد.

### Middleware

middleware بین dispatch و reducer قرار می‌گیرد: لاگ، analytics، thunk برای کار async، یا مدیریت WebSocket (باز کردن اتصال با یک action و dispatch پیام‌های دریافتی). RTK `listenerMiddleware` را برای واکنش به actionها پیشنهاد می‌کند.

## ۷.۳ Zustand

```ts
const useLayout = create<{ panels: string[]; toggle: (p: string) => void }>((set) => ({
  panels: ["chart", "book"],
  toggle: (p) => set((s) => ({
    panels: s.panels.includes(p) ? s.panels.filter((x) => x !== p) : [...s.panels, p],
  })),
}));
const panels = useLayout((s) => s.panels); // selector: فقط با تغییر panels رندر
```

Zustand سبک است، Provider لازم ندارد، selector دارد و boilerplate تقریباً صفر است. برای state سراسری کلاینت در پروژه‌های متوسط انتخاب محبوبی است.

## ۷.۴ مقایسه

|  | Context | Zustand | Redux Toolkit | Jotai |
|---|---|---|---|---|
| مدل | انتقال مقدار | store با hook | store واحد + action | atomهای کوچک |
| Selector | ندارد | دارد | دارد | هر atom جدا |
| Boilerplate | کم | خیلی کم | متوسط | کم |
| DevTools و ردیابی | ندارد | با middleware | قوی | دارد |
| مناسب | داده‌ی کم‌تغییر | state سراسری ساده تا متوسط | برنامه‌ی بزرگ، تیم بزرگ، منطق پیچیده | state ریزدانه و مشتق |

## ۷.۵ State در URL

```ts
"use client";
const params = useSearchParams();
const router = useRouter();
const pathname = usePathname();
const tab = params.get("tab") ?? "open";

function setTab(next: string) {
  const sp = new URLSearchParams(params);
  sp.set("tab", next);
  sp.delete("page"); // reset صفحه با تغییر فیلتر
  router.replace(`${pathname}?${sp}`, { scroll: false });
}
```

مزایا: قابل share و bookmark است، back و forward کار می‌کند، refresh state را حفظ می‌کند، و Server Component هم می‌تواند `searchParams` را بخواند و داده را روی سرور بگیرد. `replace` برای تغییرات جزئی (تایپ در فیلتر) مناسب است تا تاریخچه پر نشود، و `push` برای ناوبری واقعی.

## سؤالات مصاحبه — فصل ۷

:::question{id="state-3deb8a5a" level="basic"}
#### در مثال درس ۱۵ کدام داده local و کدام server state است؟

لیست بازارها server state است: مالکش سرور است، ممکن است کهنه شود و باید با TanStack Query مدیریت شود. انتخاب‌های کاربر (بازارهای انتخاب‌شده در watchlist) و تنظیمات نمایش client state هستند و در Redux یا useState قرار می‌گیرند. معیار: «منبع حقیقت کجاست و چه کسی می‌تواند تغییرش دهد؟»

:::

:::question{id="state-f652b502" level="basic"}
#### آیا نتیجه‌ی Query را دوباره در Redux کپی کنیم؟

نه. دو منبع حقیقت می‌سازد: بعد از refetch، Redux قدیمی می‌ماند و باید همگام‌سازی دستی بنویسی. cache، invalidation و loading را هم دوباره پیاده می‌کنی. هر کامپوننتی که داده‌ی سرور لازم دارد همان `useQuery` با همان key را صدا می‌زند و dedup باعث می‌شود درخواست تکراری نرود.

:::

:::question{id="state-f53fec62" level="mid"}
#### با استفاده از TanStack Query دیگر Redux کاربرد ندارد؟

کاربردش کمتر می‌شود چون بخش بزرگی از Redux قدیمی cache کردن داده‌ی سرور بود. ولی برای client state پیچیده و سراسری هنوز مفید است: workspace ترید با چیدمان پنل‌ها، فرم چندمرحله‌ای بین صفحات، undo و redo، منطقی که باید با DevTools ردیابی شود، و تیم بزرگی که به ساختار سخت‌گیرانه نیاز دارد. برای پروژه‌ی کوچک‌تر Zustand یا Context کافی است.

:::

:::question{id="state-ef2d04dd" level="mid"}
#### چرا کل شیء بازار را در state انتخاب‌ها کپی نمی‌کنیم؟

چون کپی کهنه می‌شود: قیمت و حجم در داده‌ی سرور آپدیت می‌شوند ولی کپی در state انتخاب‌ها قدیمی می‌ماند و دو نسخه‌ی متفاوت از یک بازار نمایش داده می‌شود. فقط `id` را نگه می‌دارم و هنگام رندر شیء را از داده‌ی Query پیدا می‌کنم. این همان اصل normalization و single source of truth است.

:::

:::question{id="state-99508f69" level="mid"}
#### Redux Toolkit چه مشکلات Redux کلاسیک را حل کرد؟

boilerplate: action type و action creator و reducer جدا با `createSlice` یک‌جا شدند. آپدیت immutable دستی با spreadهای تودرتو با Immer ساده شد. تنظیم store، DevTools و middleware با `configureStore` خودکار شد و چک‌های development برای mutate و مقدار غیرقابل serialize اضافه شدند. RTK Query هم data fetching و cache را آورد، و `createAsyncThunk` الگوی async را استاندارد کرد.

:::

:::question{id="state-845ee24a" level="mid"}
#### Selector و memoized selector چرا مهم‌اند؟

`useSelector` بعد از هر dispatch selector را اجرا و نتیجه را با `===` مقایسه می‌کند. selectorی که هر بار آرایه یا object جدید می‌سازد (`filter`، `map`، `{...}`) باعث رندر کامپوننت در هر dispatch می‌شود، حتی اگر داده‌اش تغییری نکرده باشد. `createSelector` نتیجه را تا تغییر ورودی‌ها نگه می‌دارد. کامپوننت باید کوچک‌ترین بخش لازم از state را انتخاب کند.

:::

:::question{id="state-02b3e02e" level="mid"}
#### Redux، Zustand و Context را مقایسه کن.

Context ابزار انتقال است، نه مدیریت state: selector ندارد و هر تغییر همه‌ی مصرف‌کننده‌ها را رندر می‌کند، پس برای داده‌ی کم‌تغییر مثل تم و کاربر مناسب است. Zustand store سبک با selector است، بدون Provider و boilerplate، و برای state سراسری ساده تا متوسط مناسب است. Redux Toolkit ساختار سخت‌گیرانه، DevTools قوی، middleware و RTK Query دارد، و برای برنامه و تیم بزرگ و منطق پیچیده مناسب است. انتخاب به اندازه‌ی تیم، پیچیدگی و استاندارد موجود پروژه بستگی دارد.

:::

:::question{id="state-1c911fcb" level="senior"}
#### state را در URL نگه می‌داری یا store؟

هر چیزی که کاربر انتظار دارد با share لینک، refresh یا back حفظ شود در URL قرار می‌گیرد: فیلترها، صفحه، تب فعال، مرتب‌سازی، بازار انتخاب‌شده. در Next.js، Server Component هم `searchParams` را می‌خواند و داده را روی سرور می‌گیرد. چیزهای موقت و شخصی مثل باز بودن یک منو یا draft فرم در state محلی یا store می‌مانند. برای تغییرات جزئی از `router.replace` استفاده می‌کنم تا تاریخچه پر نشود، و مقادیر URL را اعتبارسنجی می‌کنم چون ورودی کاربرند.

:::

:::question{id="state-b2ba8a6b" level="senior"}
#### Middleware در Redux چیست؟ یک WebSocket middleware را توضیح بده.

تابعی است بین dispatch و reducer که به هر action دسترسی دارد و می‌تواند side effect اجرا کند یا action جدید dispatch کند. WebSocket middleware: با action `ws/connect` اتصال را باز می‌کند، پیام‌های دریافتی را به actionهایی مثل `ticker/updated` تبدیل و dispatch می‌کند، با `ws/subscribe` کانال اضافه می‌کند، و با `ws/disconnect` اتصال را می‌بندد. منطق اتصال یک‌جا و خارج از کامپوننت‌ها می‌ماند. برای پیام‌های خیلی پرتکرار batch کردن قبل از dispatch لازم است.

:::
