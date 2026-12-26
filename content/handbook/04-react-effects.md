---
title: "React: Effect، ref و فرم"
order: 4
chapter: 4
legacyId: "sec-react-effects"
---

Effect پرسوءاستفاده‌ترین ابزار React است. مصاحبه‌گر می‌خواهد ببیند می‌دانی **کی Effect لازم است و کی نه**. بعد از آن ref و فرم‌ها را می‌بینیم.

## ۴.۱ Effect برای چیست

**Effect** کدی است که بعد از commit اجرا می‌شود تا کامپوننت را با **یک سیستم خارج از React** همگام کند: اتصال WebSocket، subscription، timer، API مرورگر (`document.title`، `IntersectionObserver`، listener روی `window`)، کتابخانه‌ی غیر React مثل نمودار، و analytics نمایش صفحه.

سه گام نوشتن Effect:

```js
useEffect(() => {
  const ws = new WebSocket(`wss://stream.example.com/${symbol}`); // ۱. اتصال
  ws.onmessage = (e) => setPrice(JSON.parse(e.data).price);
  return () => ws.close();                                        // ۳. cleanup
}, [symbol]);                                                     // ۲. dependency
```

::viz[چرخه‌ی Effect: اتصال، cleanup و StrictMode]{name="effect-lifecycle" caption="هر قدم یک لحظه از عمر کامپوننت است. تب «بدون cleanup» نشان می‌دهد چرا قیمت اشتباه نمایش داده می‌شود."}

### Dependency array

- **بدون آرایه**: بعد از هر رندر.
- **`[]`**: فقط بعد از mount (و cleanup در unmount).
- **`[a, b]`**: بعد از mount و هر بار که `a` یا `b` با `Object.is` تغییر کند.

**dependencyها را تو انتخاب نمی‌کنی؛ کد تعیینشان می‌کند.** هر مقدار reactive (props، state، و هر چیزی که در بدنه‌ی کامپوننت از آن‌ها ساخته شود) که داخل Effect استفاده شود باید در آرایه باشد. lint `react-hooks/exhaustive-deps` این را چک می‌کند. حذف دلخواه dependency یعنی Effect مقدار قدیمی را می‌بیند (stale closure).

اگر نمی‌خواهی Effect با تغییر چیزی دوباره اجرا شود، **کد را عوض کن، نه آرایه را**:

- برای مقدار وابسته به state قبلی، updater استفاده کن تا state از dependencyها بیرون برود.
- object یا تابعی که داخل کامپوننت ساخته می‌شود و در هر رندر reference جدید دارد را به داخل Effect منتقل کن.
- برای خواندن آخرین مقدار بدون اینکه dependency شود، `useEffectEvent` در نسخه‌هایی که پشتیبانی می‌کنند، یا ref.

### Cleanup کی اجرا می‌شود

1. **قبل از اجرای دوباره‌ی Effect** وقتی dependency تغییر کند (cleanup نسخه‌ی قبلی با مقادیر قبلی).
2. **هنگام unmount**.

مثال: `symbol` از BTC به ETH تغییر می‌کند ← cleanup اتصال BTC را می‌بندد ← Effect اتصال ETH را باز می‌کند. بدون cleanup هر دو اتصال باز می‌مانند و پیام‌های BTC قیمت ETH را بازنویسی می‌کنند.

### StrictMode و اجرای دوباره در development

در development با StrictMode، React هر کامپوننت را **mount، unmount و دوباره mount** می‌کند. این باگ نیست: آزمونی است برای اینکه Effect پاک‌سازی درستی دارد. اگر با این کار مشکلی پیش آمد (دو اتصال، دو درخواست POST)، cleanup ناقص است. در production این رفتار وجود ندارد.

## ۴.۲ احتمالاً Effect لازم نداری

| موقعیت | ❌ با Effect | ✅ درست |
|---|---|---|
| مقدار مشتق از props یا state | state + Effect برای همگام‌سازی | محاسبه در رندر (یا `useMemo`) |
| reset state با تغییر prop | Effect که `setX` می‌کند | `key` روی کامپوننت |
| پاسخ به کلیک کاربر (POST، toast) | flag در state + Effect | مستقیم در event handler |
| زنجیره‌ی محاسبه‌ی state | چند Effect پشت‌سرهم | محاسبه در handler |
| fetch داده | `useEffect` + `useState` دستی | TanStack Query یا Server Component |
| اطلاع دادن به والد | Effect که `onChange` را صدا می‌زند | صدا زدن در همان handler |

قاعده‌ی تصمیم: **«این کد به خاطر نمایش داده شدن کامپوننت اجرا شود یا به خاطر کاری که کاربر کرد؟»** اولی Effect است و دومی event handler.

## ۴.۳ useEffect در برابر useLayoutEffect

- `useEffect` بعد از commit اجرا می‌شود. React معمولاً برای Effect غیرتعاملی ابتدا به مرورگر فرصت paint می‌دهد. Effect ناشی از تعامل ممکن است قبل از paint اجرا شود.
- `useLayoutEffect` همگام بعد از تغییر DOM و **قبل از paint** اجرا می‌شود. برای اندازه‌گیری DOM و تنظیم موقعیت (مثلاً tooltip) استفاده می‌شود تا کاربر پرش یا flicker نبیند. روی سرور اجرا نمی‌شود و استفاده‌ی زیاد از آن paint را کند می‌کند.

## ۴.۴ useRef

`useRef` یک object با `.current` برمی‌گرداند که بین رندرها حفظ می‌شود و **تغییرش رندر ایجاد نمی‌کند**. دو کاربرد دارد:

1. **دسترسی به DOM**: focus، scroll و اندازه‌گیری.
2. **نگه داشتن مقدار غیرنمایشی**: شناسه‌ی timer، نمونه‌ی WebSocket، آخرین مقدار و مقدار قبلی.

```jsx
const inputRef = useRef<HTMLInputElement>(null);
<input ref={inputRef} />
<button onClick={() => inputRef.current?.focus()}>جست‌وجو</button>
```

در رندر `ref.current` را نخوان و ننویس (به جز مقداردهی اولیه‌ی تنبل)؛ این کار رندر را غیر pure می‌کند. از React 19، `ref` یک prop عادی است و `forwardRef` لازم نیست.

## ۴.۵ فرم‌ها

### Controlled و uncontrolled

```jsx
// Controlled: مقدار از state است
const [name, setName] = useState("");
<input value={name} onChange={(e) => setName(e.target.value)} />

// Uncontrolled: DOM مقدار را نگه می‌دارد
<form onSubmit={(e) => {
  e.preventDefault();
  const data = new FormData(e.currentTarget);
  save(String(data.get("name")));
}}>
  <input name="name" defaultValue="" />
</form>
```

**Controlled**: مقدار نمایشی و مقداری که برنامه دارد همیشه یکی‌اند. برای اعتبارسنجی لحظه‌ای، فرمت کردن هنگام تایپ (جداکننده‌ی هزارگان در مبلغ) و فیلدهای وابسته به هم مناسب است. هزینه‌اش این است که هر کلید یک رندر دارد.

**Uncontrolled**: ساده‌تر و سریع‌تر است؛ مقدار هنگام submit خوانده می‌شود. React Hook Form و Server Actionها روی همین الگو ساخته شده‌اند.

:::warn[هشدار رایج]
`value` بدون `onChange` باعث فیلد فقط‌خواندنی و هشدار می‌شود. تبدیل از `undefined` به string هم هشدار «uncontrolled به controlled» می‌دهد. مقدار اولیه را `""` بگذار، نه `undefined`.

:::

### الگوی درس ۱۰: متن در حال تایپ جدا از مقدار ذخیره‌شده

```tsx
const [draft, setDraft] = useState("");
const [saved, setSaved] = useState("Original list");
const [error, setError] = useState("");

function submit(e: React.FormEvent<HTMLFormElement>) {
  e.preventDefault();
  const value = draft.trim();
  if (value.length < 2) { setError("حداقل دو حرف"); return; }
  setSaved(value); setError("");
}
```

`draft` آن چیزی است که کاربر تایپ می‌کند و ممکن است نامعتبر یا ناتمام باشد. `saved` فقط بعد از submit معتبر تغییر می‌کند. ورودی اشتباه نباید مقدار معتبر قبلی را خراب کند.

### Label و دسترس‌پذیری فرم

```html
<label htmlFor="amount">مقدار</label>
<input id="amount" inputMode="decimal" aria-invalid={!!error} aria-describedby="amount-err" />
<p id="amount-err" role="alert">{error}</p>
```

`placeholder` جایگزین label نیست: با تایپ ناپدید می‌شود و screen reader همیشه آن را نمی‌خواند. `useId()` شناسه‌ی یکتا و سازگار با SSR می‌سازد.

### اعتبارسنجی: سه لایه

1. **HTML** (`required`، `min`، `pattern`): بازخورد فوری و رایگان.
2. **کلاینت** (Zod و React Hook Form): پیام‌های دقیق و قوانین وابسته به هم.
3. **سرور**: **همیشه لازم است**. درخواست را می‌شود بدون فرم با curl فرستاد. اعتبارسنجی کلاینت برای تجربه‌ی کاربری است، نه امنیت.

### React Hook Form و Zod

```tsx
const schema = z.object({
  amount: z.string().regex(/^\d+(\.\d{1,8})?$/, "حداکثر ۸ رقم اعشار"),
  side: z.enum(["buy", "sell"]),
});
type FormValues = z.infer<typeof schema>;
const { register, handleSubmit, formState: { errors, isSubmitting } } =
  useForm<FormValues>({ resolver: zodResolver(schema) });
```

RHF از input uncontrolled و ref استفاده می‌کند، پس تایپ در یک فیلد کل فرم را رندر نمی‌کند. schema مشترک هم type را می‌دهد و هم اعتبارسنجی را.

### Actionهای React 19

```jsx
const [state, formAction, isPending] = useActionState(placeOrder, { error: null });
<form action={formAction}>
  <input name="amount" />
  <button disabled={isPending}>ثبت</button>
  {state.error && <p role="alert">{state.error}</p>}
</form>
```

`useActionState` نتیجه، خطا و وضعیت pending را مدیریت می‌کند. `useFormStatus` در یک کامپوننت فرزند وضعیت pending فرم والد را می‌دهد. با Server Action، فرم حتی قبل از hydration هم کار می‌کند (فصل ۸).

## سؤالات مصاحبه — فصل ۴

:::question{id="react-effects-f3ee49f5" level="basic"}
#### useEffect برای چه نوع کاری است؟

برای همگام کردن کامپوننت با یک سیستم خارج از React: اتصال WebSocket، subscription، timer، API مرورگر، کتابخانه‌ی غیر React. برای محاسبه‌ی مقدار مشتق، پاسخ به کلیک کاربر یا reset state نیست؛ این‌ها به ترتیب در رندر، event handler و با key انجام می‌شوند. برای fetch هم در پروژه‌ی واقعی TanStack Query یا Server Component را ترجیح می‌دهم، چون race condition، cache و retry را مدیریت می‌کنند.

:::

:::question{id="react-effects-16d9da23" level="basic"}
#### cleanup کی اجرا می‌شود؟

قبل از هر اجرای دوباره‌ی Effect (وقتی dependency تغییر می‌کند، با مقادیر قبلی) و هنگام unmount. مثال: با تغییر `symbol`، cleanup اتصال قبلی را می‌بندد و بعد Effect اتصال جدید را باز می‌کند. هر چیزی که Effect باز کند (listener، interval، اتصال، درخواست) باید در cleanup بسته شود.

:::

:::question{id="react-effects-d18aa87d" level="basic"}
#### چرا dependency را دلخواه حذف نکنیم؟

چون Effect مقادیر رندری را می‌بیند که در آن ساخته شده. با حذف dependency، Effect با مقدار قدیمی کار می‌کند (stale closure) و با تغییر آن مقدار دوباره همگام نمی‌شود؛ مثلاً به بازار قبلی وصل می‌ماند. اگر اجرای مجدد ناخواسته است، کد را بازطراحی می‌کنم: updater، انتقال object یا تابع به داخل Effect، یا `useEffectEvent`. lint exhaustive-deps را هم خاموش نمی‌کنم.

:::

:::question{id="react-effects-3a66a9b7" level="basic"}
#### اجرای دوباره‌ی Effect در development همیشه باگ React است؟

نه. StrictMode در development عمداً mount، unmount و mount می‌کند تا Effectهایی که cleanup ناقص دارند آشکار شوند. اگر با این کار دو اتصال باز ماند یا دو درخواست POST رفت، کد مشکل دارد. راه درست اضافه کردن cleanup است، نه خاموش کردن StrictMode یا گذاشتن flag برای «فقط یک بار اجرا شو». در production یک بار اجرا می‌شود.

:::

:::question{id="react-effects-2fa6d899" level="mid"}
#### سه مثال بگو که Effect انتخاب اشتباهی است.

۱) مقدار مشتق: ذخیره‌ی لیست فیلترشده در state با Effect؛ درستش محاسبه در رندر است. ۲) reset فرم با تغییر prop؛ درستش `key` است. ۳) ارسال درخواست بعد از کلیک با گذاشتن flag در state و Effect؛ درستش فرستادن مستقیم در handler است. معیار: آیا کد به خاطر نمایش کامپوننت اجرا می‌شود یا به خاطر عمل کاربر؟

:::

:::question{id="react-effects-1dbe00f2" level="mid"}
#### useEffect و useLayoutEffect چه فرقی دارند؟

`useEffect` بعد از commit اجرا می‌شود؛ زمان آن نسبت به paint قطعی نیست. `useLayoutEffect` همگام بعد از تغییر DOM و قبل از paint اجرا می‌شود؛ برای اندازه‌گیری و موقعیت‌دهی که اگر بعد از paint انجام شود کاربر پرش می‌بیند، مثل tooltip یا scroll به انتهای چت. چون paint را بلاک می‌کند فقط در صورت نیاز، و روی سرور اجرا نمی‌شود.

:::

:::question{id="react-effects-60d604f8" level="mid"}
#### useRef کجا به کار می‌رود و فرقش با state چیست؟

ref مقداری را بین رندرها نگه می‌دارد ولی تغییرش رندر ایجاد نمی‌کند. کاربردها: دسترسی به DOM (focus، scroll، اندازه)، شناسه‌ی timer یا interval، نمونه‌ی WebSocket یا کتابخانه‌ی خارجی، مقدار قبلی برای مقایسه. اگر مقدار در UI نمایش داده می‌شود، باید state باشد. ref نباید در رندر خوانده یا نوشته شود.

:::

:::question{id="react-effects-24ff46d1" level="basic"}
#### ورودی controlled یعنی چه؟ uncontrolled چه؟

در controlled، مقدار input از state می‌آید و `onChange` آن را به‌روز می‌کند، پس React منبع حقیقت است. برای اعتبارسنجی لحظه‌ای، فرمت هنگام تایپ و فیلدهای وابسته مناسب است. در uncontrolled، DOM مقدار را نگه می‌دارد و هنگام submit با `FormData` یا ref خوانده می‌شود. ساده‌تر و کم‌رندرتر است و پایه‌ی React Hook Form و Server Actionهاست.

:::

:::question{id="react-effects-da3af63a" level="basic"}
#### آیا اعتبارسنجی مرورگر برای API کافی است؟

نه. هر کسی می‌تواند بدون فرم با curl یا DevTools درخواست بفرستد. اعتبارسنجی کلاینت برای تجربه‌ی کاربری (بازخورد فوری) است و سرور باید همیشه دوباره اعتبارسنجی کند، به‌خصوص در محصول مالی (موجودی، حداقل مقدار، دقت اعشار، دسترسی). schema مشترک با Zod بین کلاینت و سرور، تکرار را کم می‌کند.

:::

:::question{id="react-effects-f9e4342b" level="mid"}
#### چرا React Hook Form در فرم‌های بزرگ performance بهتری دارد؟

چون input‌ها را uncontrolled و با ref ثبت می‌کند. تایپ در یک فیلد کل فرم را رندر نمی‌کند و فقط کامپوننت‌هایی که به آن فیلد subscribe کرده‌اند رندر می‌شوند (`watch` و `useWatch`). با resolver، Zod اعتبارسنجی و type را از یک schema می‌دهد. `formState` هم به صورت proxy فقط stateهایی را که واقعاً می‌خوانی پیگیری می‌کند.

:::

:::question{id="react-effects-0c4d82e2" level="senior"}
#### یک hook برای اتصال WebSocket قیمت بنویس که reconnect و cleanup درست داشته باشد.

```ts
function usePriceStream(symbol: string) {
  const [price, setPrice] = useState<string | null>(null);
  const [status, setStatus] = useState<"connecting" | "open" | "closed">("connecting");
  useEffect(() => {
    let ws: WebSocket;
    let retry = 0;
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    const connect = () => {
      setStatus("connecting");
      ws = new WebSocket(`wss://stream.example.com/ticker/${symbol}`);
      ws.onopen = () => { retry = 0; setStatus("open"); };
      ws.onmessage = (e) => setPrice(JSON.parse(e.data).price);
      ws.onclose = () => {
        setStatus("closed");
        if (stopped) return;
        const delay = Math.min(30000, 1000 * 2 ** retry++) + Math.random() * 500;
        timer = setTimeout(connect, delay);
      };
    };
    connect();
    return () => { stopped = true; clearTimeout(timer); ws.close(); };
  }, [symbol]);
  return { price, status };
}
```

نکات قابل گفتن: reconnect با backoff و jitter؛ flag `stopped` تا cleanup باعث reconnect نشود؛ پاک کردن timer؛ نمایش وضعیت اتصال به کاربر. در محصول واقعی یک اتصال مشترک با multiplexing دارم (نه یک اتصال برای هر کامپوننت)، heartbeat دارم، آپدیت‌ها را با `requestAnimationFrame` batch می‌کنم و بعد از reconnect snapshot تازه می‌گیرم.

:::

:::question{id="react-effects-ed8a847d" level="senior"}
#### فرم ثبت سفارش خرید و فروش را طراحی کن.

- **فیلدها**: نوع (limit یا market)، قیمت، مقدار و درصد از موجودی؛ فیلدهای وابسته (مقدار × قیمت = جمع) با محاسبه‌ی decimal.
- **اعتبارسنجی**: tick size و step size بازار، حداقل و حداکثر سفارش، موجودی کافی، دقت اعشار. schema با Zod.
- **ورودی عددی**: `inputMode="decimal"`، پذیرفتن ارقام فارسی و تبدیل آن‌ها، جداکننده‌ی هزارگان فقط در نمایش.
- **ارسال**: دکمه‌ی غیرفعال در زمان pending، idempotency key، بدون optimistic، نمایش خطای سرور کنار فیلد مربوط، و یک تأیید برای سفارش بزرگ.
- **دسترس‌پذیری**: label، `aria-invalid`، و `role="alert"` برای خطا.
- **تست**: مقادیر مرزی، دو بار کلیک و خطای سرور.

همه‌ی این چک‌ها در سرور تکرار می‌شوند.

:::
