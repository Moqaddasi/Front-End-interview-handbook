---
title: "React: performance، Context و الگوهای پیشرفته"
order: 5
chapter: 5
legacyId: "sec-react-adv"
---

این فصل فرق Mid و Senior را نشان می‌دهد. اصل اول: **اول اندازه بگیر، بعد بهینه کن.** بهینه‌سازی بدون profiling اغلب کد را پیچیده‌تر می‌کند و سودی ندارد.

## ۵.۱ memo، useMemo و useCallback

- **`React.memo(Component)`**: اگر props از نظر reference (`Object.is` روی هر prop) یکسان باشند، رندر فرزند را رد می‌کند.
- **`useMemo(() => compute(a), [a])`**: **نتیجه‌ی** یک محاسبه را تا تغییر dependencyها نگه می‌دارد.
- **`useCallback(fn, [deps])`**: **خود تابع** را نگه می‌دارد؛ معادل `useMemo(() => fn, deps)`.

```tsx
const Row = React.memo(function Row({ m, onSelect }: { m: Market; onSelect: (id: string) => void }) {
  return <tr onClick={() => onSelect(m.id)}><td>{m.symbol}</td></tr>;
});

function Table({ markets }: { markets: Market[] }) {
  const [selected, setSelected] = useState<string | null>(null);
  const onSelect = useCallback((id: string) => setSelected(id), []); // reference ثابت
  const sorted = useMemo(() => markets.toSorted(byVolume), [markets]); // محاسبه‌ی سنگین
  return <tbody>{sorted.map((m) => <Row key={m.id} m={m} onSelect={onSelect} />)}</tbody>;
}
```

**کی استفاده کنیم؟**

1. محاسبه‌ی واقعاً سنگین (مرتب‌سازی یا تجمیع هزاران آیتم).
2. پاس دادن object یا تابع به کامپوننت `memo` شده (وگرنه memo بی‌اثر است، چون reference هر رندر جدید است).
3. وقتی آن مقدار dependency یک Effect یا hook دیگر است.

**کی استفاده نکنیم؟** همه‌جا. هر memo هزینه‌ی حافظه و مقایسه دارد و کد را شلوغ می‌کند. یک memo با dependency اشتباه از نبودنش بدتر است.

### React Compiler

React Compiler در زمان build کامپوننت‌ها و مقادیر را خودکار memoize می‌کند و نیاز به `useMemo` و `useCallback` دستی را تا حد زیادی از بین می‌برد. شرطش رعایت **قوانین React** است: رندر pure، mutate نکردن props و state، و رعایت قوانین hookها. در مصاحبه بگو آن را می‌شناسی و memo دستی را فقط جایی می‌نویسی که اندازه‌گیری نشان داده لازم است.

### راه‌هایی که از memo بهترند

- **انتقال state به پایین**: stateی که فقط یک بخش کوچک لازم دارد را به کامپوننت کوچک‌تر ببر تا بقیه رندر نشوند.
- **children به عنوان prop**: `<Layout><ExpensiveTree /></Layout>`. اگر state در `Layout` تغییر کند، `ExpensiveTree` که از والد بالاتر آمده دوباره ساخته نمی‌شود.

## ۵.۲ Context

Context داده را بدون prop drilling به عمق درخت می‌رساند. مناسب داده‌ای است که **کم تغییر می‌کند**: تم، زبان، کاربر واردشده و تنظیمات.

```jsx
const ThemeContext = createContext<"light" | "dark">("light");
<ThemeContext value={theme}>{children}</ThemeContext> // در React 19؛ قبلاً .Provider
const theme = useContext(ThemeContext); // یا use(ThemeContext)
```

**مشکل performance**: هر تغییر `value` **همه‌ی** مصرف‌کننده‌ها را رندر می‌کند، و Context selector ندارد. اگر value یک object باشد که هر رندر ساخته می‌شود، همه در هر رندر Provider رندر می‌شوند. راه‌حل‌ها:

- value را با `useMemo` ثابت کن.
- Context را تقسیم کن: داده‌ی پرتغییر جدا از کم‌تغییر، و state جدا از dispatch.
- برای داده‌ی پرتغییر (قیمت لحظه‌ای) از store با selector استفاده کن، مثل Zustand یا Redux یا `useSyncExternalStore`.

## ۵.۳ useReducer

```ts
type State = { status: "idle" | "submitting" | "error"; error?: string };
type Action = { type: "submit" } | { type: "fail"; error: string } | { type: "reset" };
function reducer(s: State, a: Action): State {
  switch (a.type) {
    case "submit": return { status: "submitting" };
    case "fail":   return { status: "error", error: a.error };
    case "reset":  return { status: "idle" };
  }
}
const [state, dispatch] = useReducer(reducer, { status: "idle" });
```

وقتی بهتر از `useState` است: چند state که با هم تغییر می‌کنند، انتقال‌هایی که منطق دارند (state machine)، و وقتی می‌خواهی منطق را جدا از UI تست کنی. `dispatch` همیشه reference ثابتی دارد.

## ۵.۴ Custom hook

custom hook تابعی است که با `use` شروع می‌شود و hookهای دیگر را صدا می‌زند تا **منطق stateful** را قابل استفاده‌ی مجدد کند. هر کامپوننتی که آن را صدا بزند **state جداگانه** دارد؛ hook برای اشتراک منطق است، نه state.

```tsx
function useLocalStorage<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try { const s = localStorage.getItem(key); return s ? (JSON.parse(s) as T) : initial; }
    catch { return initial; } // در SSR یا حالت private
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  }, [key, value]);
  return [value, setValue] as const;
}
```

:::warn[localStorage و SSR]
روی سرور `localStorage` وجود ندارد. خواندنش در رندر اولیه در Next.js باعث خطا یا hydration mismatch می‌شود (فصل ۸). در Client Component، مقدار ذخیره‌شده را بعد از mount در Effect بخوان، یا آن بخش را فقط سمت کلاینت رندر کن.

:::

## ۵.۵ لیست‌های بزرگ و آپدیت پرتکرار

برای جدول ۱۰ هزار ردیفی یا order book که هر ۱۰۰ میلی‌ثانیه آپدیت می‌شود:

1. **Virtualization**: فقط ردیف‌های قابل مشاهده رندر می‌شوند (`@tanstack/react-virtual`). DOM از هزاران گره به چند ده گره می‌رسد.
2. **key پایدار و `memo` روی ردیف**، تا فقط ردیف‌های تغییرکرده رندر شوند.
3. **batch کردن پیام‌ها**: پیام‌های WebSocket را در یک بافر جمع کن و با `requestAnimationFrame` حداکثر یک بار در هر فریم state را آپدیت کن.
4. **store بیرون از React با selector**: هر ردیف فقط به قیمت خودش subscribe کند.
5. **اندازه‌گیری**: React DevTools Profiler (کدام کامپوننت و چرا رندر شد) و تب Performance.

```ts
// store ساده‌ی خارجی با useSyncExternalStore
const prices = new Map<string, string>();
const listeners = new Set<() => void>();
export function setPrice(sym: string, p: string) { prices.set(sym, p); listeners.forEach((l) => l()); }
const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l); };
export function usePrice(sym: string) {
  return useSyncExternalStore(subscribe, () => prices.get(sym), () => undefined);
}
```

## ۵.۶ Concurrent rendering: transition و deferred value

React 18 به بعد می‌تواند رندر را **قطع کند و اولویت بدهد**.

- **`startTransition` / `useTransition`**: آپدیتی را «غیرفوری» علامت می‌زند. آپدیت فوری (تایپ در input) جلوتر انجام می‌شود و رندر سنگین (فیلتر لیست بزرگ) در پس‌زمینه انجام می‌شود و اگر ورودی جدید برسد کنار گذاشته می‌شود. `useTransition` مقدار `isPending` را می‌دهد. نسخه‌ی مستقل `startTransition` آن را برنمی‌گرداند.
- **`useDeferredValue(value)`**: نسخه‌ای از مقدار که با تأخیر به‌روز می‌شود. وقتی کنترلی روی setState نداری (مثلاً prop از والد آمده) مفید است.

```js
const [query, setQuery] = useState("");
const deferred = useDeferredValue(query);
const results = useMemo(() => heavyFilter(all, deferred), [all, deferred]);
const isStale = query !== deferred;
```

این ابزارها جایگزین debounce برای **درخواست شبکه** نیستند؛ برای اولویت‌بندی **رندر** هستند. خود callback بلافاصله روی همان thread اجرا می‌شود. برای محاسبه‌ی همگام سنگین از Worker یا تقسیم کار به گام‌های کوچک استفاده کن.

## ۵.۷ Suspense

`<Suspense fallback={...}>` تا وقتی فرزندان آماده نشده‌اند fallback نشان می‌دهد. منابع آماده‌نشدن: `React.lazy` (کد)، داده با کتابخانه‌های سازگار (`useSuspenseQuery`، hook `use` روی Promise)، و Server Componentهای async در Next.js (streaming). جایگذاری Suspense تصمیم UX است: یک Suspense بزرگ یعنی کل صفحه یک‌جا ظاهر می‌شود، و چند Suspense کوچک یعنی بخش‌ها مستقل ظاهر می‌شوند.

## ۵.۸ Error Boundary

کامپوننتی که خطای **رندر** زیردرختش را می‌گیرد و fallback نمایش می‌دهد تا کل برنامه سفید نشود. هنوز فقط به صورت class یا با کتابخانه‌ی `react-error-boundary` نوشته می‌شود. در Next.js فایل `error.tsx` همین نقش را دارد.

این خطاها را **نمی‌گیرد**: خطای event handler (با try/catch معمولی بگیر)، کد async مثل setTimeout و Promise (مگر اینکه آن را به state ببری و در رندر throw کنی)، خطای SSR و خطای خود boundary. جای مناسب boundary: دور هر ویجت مستقل (نمودار، order book)، تا خطای یکی بقیه را از کار نیندازد.

## ۵.۹ Portal و الگوهای ترکیب

- **Portal** (`createPortal(child, document.body)`): برای modal، tooltip و toast تا از `overflow: hidden` و stacking context والد بیرون بیایند. رویدادها همچنان در درخت React bubble می‌کنند.
- **Compound component**: کامپوننت‌هایی که از طریق Context با هم کار می‌کنند، مثل `<Tabs><Tabs.List/><Tabs.Panel/></Tabs>`. API انعطاف‌پذیر بدون انفجار props.
- **Composition به جای props زیاد**: به جای `showHeader` و `headerTitle` و `headerIcon`، یک `header: ReactNode` بگیر.
- **Container/presentational**: جدا کردن منطق داده (hook) از نمایش. امروزه معمولاً با custom hook انجام می‌شود.

## سؤالات مصاحبه — فصل ۵

:::question{id="react-adv-04d66cb2" level="mid"}
#### useMemo، useCallback و React.memo را کی استفاده می‌کنی و کی نه؟

`memo` رندر فرزند را وقتی props از نظر reference یکسان است رد می‌کند. `useMemo` نتیجه‌ی محاسبه و `useCallback` خود تابع را نگه می‌دارد.

استفاده می‌کنم وقتی: محاسبه واقعاً سنگین است؛ object یا تابع به کامپوننت memo‌شده پاس داده می‌شود (وگرنه memo بی‌اثر است)؛ یا مقدار dependency یک Effect است. همه‌جا استفاده نمی‌کنم چون هزینه‌ی مقایسه و پیچیدگی دارد. اول با Profiler اندازه می‌گیرم و قبل از memo راه‌های ساختاری را امتحان می‌کنم: انتقال state به پایین یا پاس دادن children. React Compiler بیشتر این‌ها را خودکار انجام می‌دهد.

:::

:::question{id="react-adv-ceef5dff" level="mid"}
#### Context چه مشکلی را حل می‌کند و چه مشکلی می‌سازد؟

prop drilling را حل می‌کند. مشکلش این است که هر تغییر value همه‌ی مصرف‌کننده‌ها را رندر می‌کند و selector ندارد. اگر value یک object تازه در هر رندر باشد، رندر بی‌دلیل همه‌جا پخش می‌شود. راه‌حل‌ها: memo کردن value، تقسیم Context (state جدا از actions، پرتغییر جدا از کم‌تغییر)، و برای داده‌ی پرتغییر مثل قیمت لحظه‌ای، store با selector مثل Zustand، Redux یا `useSyncExternalStore`. Context برای تم، زبان و کاربر واردشده عالی است و برای state پرتغییر سراسری مناسب نیست.

:::

:::question{id="react-adv-7341ca4e" level="mid"}
#### useReducer کی بهتر از useState است؟

وقتی چند state با هم تغییر می‌کنند، انتقال‌ها منطق دارند و حالت‌ها محدود و مشخص‌اند (state machine‌گونه)، یا وقتی می‌خواهم منطق را بدون UI تست کنم (reducer یک تابع pure است). `dispatch` reference ثابت دارد و پاس دادنش به پایین درخت به memo آسیب نمی‌زند. با discriminated union برای actionها، TypeScript هم تضمین می‌کند همه‌ی حالت‌ها پوشش داده شده‌اند.

:::

:::question{id="react-adv-0e099dd7" level="mid"}
#### Custom hook چیست؟ آیا state را بین کامپوننت‌ها به اشتراک می‌گذارد؟

تابعی که با `use` شروع می‌شود و hookهای دیگر را صدا می‌زند تا منطق stateful را قابل استفاده‌ی مجدد کند. **state را به اشتراک نمی‌گذارد**: هر کامپوننتی که آن را صدا بزند نمونه‌ی مستقل خودش را دارد. برای state مشترک باید آن را بالا ببری، یا از Context یا store استفاده کنی. مثال‌ها: `useDebouncedValue`، `useLocalStorage`، `usePriceStream`.

:::

:::question{id="react-adv-6070babe" level="senior"}
#### یک جدول ۱۰ هزار ردیفی یا order book که هر ۱۰۰ میلی‌ثانیه آپدیت می‌شود را چطور سریع نگه می‌داری؟

اول با Profiler اندازه می‌گیرم. بعد:

1. virtualization تا فقط ردیف‌های دیده‌شده رندر شوند.
2. key پایدار و memo روی ردیف.
3. batch کردن پیام‌های WebSocket با `requestAnimationFrame` تا حداکثر یک آپدیت در هر فریم باشد.
4. نگه داشتن داده در store خارجی با selector یا `useSyncExternalStore` تا هر ردیف فقط به داده‌ی خودش subscribe کند.
5. throttle نمایش (چشم انسان آپدیت‌های بیش از ۱۰ تا ۲۰ بار در ثانیه را تشخیص نمی‌دهد).
6. پردازش سنگین در Web Worker.
7. از سرور می‌خواهم عمق محدود و داده‌ی تجمیع‌شده بفرستد.

بعد INP و فریم‌ریت را قبل و بعد مقایسه می‌کنم.

:::

:::question{id="react-adv-8550e051" level="senior"}
#### useTransition و useDeferredValue را توضیح بده. چه فرقی با debounce دارند؟

هر دو بخشی از concurrent rendering هستند. `startTransition` یک آپدیت state را غیرفوری علامت می‌زند تا آپدیت فوری مثل تایپ جلوتر انجام شود و رندر سنگین قابل قطع باشد. `useTransition` وضعیت انتقال را با `isPending` می‌دهد. `useDeferredValue` نسخه‌ی تأخیری یک مقدار را می‌دهد، وقتی به setState دسترسی نداری.

فرق با debounce: debounce کار را به تعویق می‌اندازد و تعداد اجرا را کم می‌کند (برای درخواست شبکه). transition کار را حذف نمی‌کند؛ فقط اولویت رندر را پایین می‌آورد و تأخیر ثابت ندارد، پس روی دستگاه سریع تقریباً فوری است. برای سرچ API هر دو با هم کاربرد دارند.

:::

:::question{id="react-adv-31606e72" level="senior"}
#### Error Boundary چیست و چه خطاهایی را نمی‌گیرد؟

کامپوننتی است که خطای رندر، lifecycle و constructor در زیردرختش را می‌گیرد و fallback نشان می‌دهد. خطای event handler، کد async (setTimeout و Promise)، SSR و خطای خود boundary را نمی‌گیرد. برای خطای async می‌شود آن را در state گذاشت و در رندر throw کرد، یا از `useQuery` با `throwOnError` استفاده کرد.

برای boundaryها استراتژی دارم: یکی در ریشه برای خطای کلی، و یکی دور هر ویجت مستقل تا خطای نمودار کل صفحه‌ی ترید را از کار نیندازد. خطا را هم به Sentry گزارش می‌دهم و دکمه‌ی «تلاش دوباره» با `resetErrorBoundary` می‌گذارم.

:::

:::question{id="react-adv-5d63ef17" level="senior"}
#### Suspense را کجا قرار می‌دهی؟

تصمیم UX است. هر Suspense یک «واحد ظاهر شدن» است. صفحه را به بخش‌هایی تقسیم می‌کنم که مستقل معنا دارند: header و اطلاعات بازار فوراً، نمودار و order book هر کدام با skeleton خودشان، و تاریخچه‌ی معاملات پایین‌تر. اگر چند بخش با هم معنا دارند و ظاهر شدن جداگانه‌شان پرش ایجاد می‌کند، یک Suspense مشترک می‌گذارم. در Next.js با streaming هر Suspense یک تکه‌ی جداگانه از HTML است که وقتی داده‌اش آماده شد ارسال می‌شود.

:::

:::question{id="react-adv-4b0f7ff4" level="mid"}
#### Portal چه کاربردی دارد؟ رویدادها در portal چطور رفتار می‌کنند؟

Portal فرزند را در گره‌ی DOM دیگری رندر می‌کند، معمولاً `document.body`، تا modal، dropdown و tooltip از `overflow: hidden` و stacking context والد بیرون بیایند و z-index قابل پیش‌بینی داشته باشند. نکته‌ی جالب: رویدادها همچنان در **درخت React** bubble می‌کنند، نه درخت DOM. کلیک داخل modal به handler والد React می‌رسد، حتی اگر در DOM جای دیگری باشد. Context هم کار می‌کند.

:::

:::question{id="react-adv-70e72d7a" level="senior"}
#### React Compiler چه می‌کند و چه شرطی برای کد ما دارد؟

در زمان build کامپوننت‌ها و مقادیر محاسبه‌شده را تحلیل می‌کند و memoization خودکار اضافه می‌کند، پس `useMemo`، `useCallback` و `memo` دستی تا حد زیادی لازم نمی‌شوند. شرطش رعایت قوانین React است: رندر pure، mutate نکردن props و state و مقادیر بعد از رندر، و قوانین hookها. کدی که این قوانین را بشکند یا رفتار اشتباه پیدا می‌کند یا compiler آن را رد می‌کند. برای همین lint مربوط به آن مفید است. پذیرش تدریجی در پروژه‌ی موجود ممکن است.

:::
