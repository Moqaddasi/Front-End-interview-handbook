---
title: "تست"
order: 10
chapter: 10
legacyId: "sec-test"
---

در سطح Mid/Senior باید بتوانی بگویی **چه چیزی را تست می‌کنی و چرا**، نه فقط اسم ابزارها را. اصل راهنمای Testing Library این است: **هر چه تست شبیه‌تر به استفاده‌ی واقعی نرم‌افزار باشد، اطمینان بیشتری می‌دهد.**

## ۱۰.۱ رفتار را تست کن، نه پیاده‌سازی را

سه اصل:

1. **رفتار قابل مشاهده برای کاربر** را تست کن: چه می‌بیند، روی چه کلیک می‌کند و چه نتیجه‌ای می‌گیرد.
2. **جزئیات پیاده‌سازی** را تست نکن: نام state داخلی، تعداد رندر، ساختار DOM یا نام کلاس. این‌ها با refactor تغییر می‌کنند و تست بی‌دلیل می‌شکند.
3. تست باید **وقتی کد خراب است بشکند و وقتی کد درست است سبز بماند.**

مثال درس ۱۲: در یک شمارنده رفتار این است که «کاربر روی Add کلیک می‌کند و عدد از ۰ به ۱ می‌رسد». بررسی وجود دکمه کافی نیست، چون دکمه‌ای که کار نکند هم وجود دارد.

## ۱۰.۲ Queryها و اولویتشان

| اولویت | Query | دلیل |
|---|---|---|
| ۱ | `getByRole('button', { name: 'Add' })` | همان روشی که کاربر و screen reader عنصر را پیدا می‌کنند |
| ۲ | `getByLabelText('مقدار')` | برای فیلد فرم |
| ۳ | `getByPlaceholderText`، `getByText`، `getByDisplayValue` | وقتی role مناسب نیست |
| ۴ | `getByAltText`، `getByTitle` | تصویر |
| آخر | `getByTestId` | وقتی هیچ راه معنایی وجود ندارد |

`getByRole` همزمان دسترس‌پذیری را هم غیرمستقیم تست می‌کند: اگر دکمه‌ات `<div>` باشد، با role پیدا نمی‌شود.

### get، query و find

| نوع | پیدا نشد | بیش از یکی | async |
|---|---|---|---|
| `getBy` | خطا | خطا | خیر |
| `queryBy` | `null` | خطا | خیر |
| `findBy` | خطا بعد از timeout | خطا | بله (Promise) |
| `getAllBy` و `queryAllBy` و `findAllBy` | مثل بالا ولی آرایه | — | — |

- برای **وجود داشتن** از `getBy` استفاده کن.
- برای **وجود نداشتن** از `queryBy` همراه با `expect(...).not.toBeInTheDocument()`. `getBy` در نبودن خطا می‌دهد و تست به جای assertion با خطا می‌شکند.
- برای **ظاهر شدن async** (بعد از fetch) از `await findBy`.

## ۱۰.۳ یک تست کامل

```jsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

test("فیلتر کردن بازارها با جست‌وجو", async () => {
  const user = userEvent.setup();
  render(<MarketList markets={[{ id: "M01", symbol: "BTC" }, { id: "M02", symbol: "ETH" }]} />);

  await user.type(screen.getByRole("searchbox", { name: "جست‌وجو" }), "bt");

  expect(screen.getByText("BTC")).toBeInTheDocument();
  expect(screen.queryByText("ETH")).not.toBeInTheDocument();
});
```

- **Arrange، Act، Assert**: آماده‌سازی، عمل کاربر، بررسی نتیجه.
- **`userEvent` بهتر از `fireEvent` است**: userEvent دنباله‌ی واقعی رویدادها را شبیه‌سازی می‌کند (focus، keydown، input، keyup، click)، ولی fireEvent فقط یک رویداد می‌فرستد.
- **cleanup**: بعد از هر تست DOM پاک می‌شود (در Vitest با تنظیم globals یا فراخوانی دستی) تا تست‌ها مستقل باشند و ترتیب اجرا اثری نداشته باشد.
- **await کجا لازم است؟** هر جا تغییر async باشد. تست شمارنده‌ی همگام با `fireEvent` نیازی به await ندارد. `userEvent` نسخه‌ی ۱۴ همیشه async است.
- `waitFor(() => expect(...))` برای وقتی است که assertion باید تا برقرار شدن تکرار شود. `findBy` میان‌بُر همین است.

## ۱۰.۴ تست کامپوننتی که داده می‌گیرد

```tsx
// MSW: شبکه را در سطح درخواست mock می‌کند، نه تابع fetch یا hook را
const server = setupServer(
  http.get("/api/markets", () => HttpResponse.json({ items: [{ id: "1", symbol: "BTC" }], total: 1 })),
);
beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function renderWithClient(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } }); // تازه برای هر تست
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

test("نمایش خطا و بازیابی با Retry", async () => {
  let requests = 0;
  server.use(http.get("/api/markets", () => {
    requests++;
    if (requests === 1) return new HttpResponse(null, { status: 500 });
    return HttpResponse.json({ items: [{ id: "1", symbol: "BTC" }], total: 1 });
  }));
  const user = userEvent.setup();
  renderWithClient(<Markets />);

  expect(await screen.findByRole("alert")).toHaveTextContent("خطا");
  await user.click(screen.getByRole("button", { name: "تلاش دوباره" }));
  expect(await screen.findByText("BTC")).toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(requests).toBe(2);
});
```

در این نمونه، `Markets` هنگام خطا یک دکمه با نام «تلاش دوباره» نشان می‌دهد و آن را به `refetch` وصل می‌کند. موقتاً ارتباط دکمه با `refetch` را قطع کن تا ببینی تست واقعاً شکست می‌خورد.

- **QueryClient تازه برای هر تست** تا cache بین تست‌ها نشت نکند، و `retry: false` تا تست خطا منتظر سه retry نماند.
- **MSW** همان درخواست‌های واقعی را رهگیری می‌کند. کد واقعی fetch، parse و مدیریت خطا اجرا می‌شود و همان handlerها در Storybook و development هم قابل استفاده‌اند.
- هر سه حالت **loading، error و empty** را تست کن، نه فقط success.

## ۱۰.۵ انواع تست و نقش هرکدام

- **Unit**: منطق خالص (فرمت عدد، محاسبه‌ی کارمزد، reducer، utilهای decimal). سریع و فراوان.
- **Integration (کامپوننت)**: کامپوننت با فرزندان و hookهایش و شبکه‌ی mock‌شده، با Testing Library. **بیشترین ارزش در فرانت.** این همان «trophy» تست است.
- **E2E** با Playwright یا Cypress: مرورگر واقعی و مسیرهای حیاتی (ورود، ثبت سفارش، برداشت). کندتر و شکننده‌تر، پس تعدادشان کم باشد.
- **Static**: TypeScript و ESLint، که ارزان‌ترین لایه‌ی اطمینان‌اند.
- **Visual regression** (Chromatic، Playwright screenshot) برای design system، و **a11y** (axe) خودکار.

### ابزار

**Vitest** سریع است، با Vite یکپارچه است و API سازگار با Jest دارد. **Jest** قدیمی‌تر و رایج است. هر دو معمولاً روی **jsdom** اجرا می‌شوند که DOM شبیه‌سازی‌شده است: layout و CSS واقعی، `IntersectionObserver` و `matchMedia` ندارد و باید mock شوند. برای چیزهایی که به layout واقعی نیاز دارند، E2E یا Vitest browser mode.

**Server Component**ها: Testing Library هنوز Server Component async را کامل پشتیبانی نمی‌کند. منطق داده را در تابع جدا با unit test و کل مسیر را با E2E تست کن.

## ۱۰.۶ چه چیزی را تست نکنیم و تست flaky

تست نکن: جزئیات پیاده‌سازی، کتابخانه‌های ثالث (فرض کن React Query کار می‌کند)، snapshot بزرگ کل صفحه (هر تغییری آن را می‌شکند و همه کورکورانه آپدیتش می‌کنند)، و استایل‌های جزئی.

**تست flaky** گاهی سبز و گاهی قرمز می‌شود. علت‌های رایج: وابستگی به زمان واقعی (از `vi.useFakeTimers()` استفاده کن)، شبکه‌ی واقعی (MSW)، ترتیب اجرا و state مشترک (cleanup و QueryClient تازه)، انیمیشن، و انتظار با `setTimeout` ثابت به جای `findBy`. تست flaky را **قرنطینه و درست کن**؛ تست‌هایی که همه به شکستنشان عادت کرده‌اند، ارزش کل مجموعه را از بین می‌برند.

**Coverage**: عدد coverage نشان می‌دهد چه کدی اجرا شده، نه اینکه درست بررسی شده باشد. ۱۰۰٪ coverage با assertionهای ضعیف بی‌ارزش است. coverage را برای پیدا کردن بخش‌های **بدون** تست استفاده کن، نه به عنوان هدف.

## سؤالات مصاحبه — فصل ۱۰

:::question{id="test-178a5ee5" level="basic"}
#### در شمارنده‌ی درس ۱۲ چه رفتاری را تست می‌کنی؟ چرا فقط وجود دکمه را بررسی نمی‌کنیم؟

رفتار: «کاربر روی Add کلیک می‌کند و عدد نمایش‌داده‌شده یک واحد زیاد می‌شود»، و اگر Reset یا محدودیت وجود دارد، آن هم. وجود دکمه چیزی درباره‌ی درست کار کردن نمی‌گوید؛ دکمه‌ای که onClick ندارد هم وجود دارد. تست باید وقتی رفتار خراب است بشکند.

:::

:::question{id="test-41a4df2b" level="basic"}
#### چرا انتخاب دکمه با role و نام Add مفید است؟

چون همان روشی است که کاربر و تکنولوژی کمکی عنصر را می‌شناسند. به ساختار DOM، کلاس یا data-testid وابسته نیست و با refactor نمی‌شکند. غیرمستقیم دسترس‌پذیری را هم تست می‌کند: اگر دکمه `<div>` باشد یا نام قابل دسترس نداشته باشد، پیدا نمی‌شود. اولویت queryها در Testing Library همین را می‌گوید: اول role، بعد label، بعد text، و testid در آخر.

:::

:::question{id="test-1a031a64" level="basic"}
#### getBy، queryBy و findBy چه فرقی دارند؟ چرا برای نبودن M02 از queryByText استفاده شد؟

`getBy` اگر پیدا نکند خطا می‌دهد. `queryBy` مقدار `null` برمی‌گرداند. `findBy` یک Promise است که تا ظاهر شدن عنصر صبر می‌کند (برای تغییر async). برای assert کردن نبودن، `getBy` قبل از رسیدن به expect خطا می‌دهد، پس `queryByText` و `.not.toBeInTheDocument()` درست است.

:::

:::question{id="test-a5da928d" level="basic"}
#### cleanup بعد از هر تست چه کمکی می‌کند؟ چرا در تست درس ۱۴ await نداریم؟

cleanup DOM رندرشده را پاک می‌کند تا تست‌ها مستقل باشند و عنصری از تست قبلی در تست بعدی پیدا نشود. ترتیب اجرا هم نباید اثری داشته باشد. آن تست await نداشت چون تغییر همگام بود (رندر و فیلتر بدون fetch). هر جا تغییر async باشد (fetch، timer، userEvent نسخه‌ی ۱۴) باید `await findBy` یا `waitFor` استفاده شود.

:::

:::question{id="test-26d0c510" level="mid"}
#### چرا userEvent بهتر از fireEvent است؟

userEvent دنباله‌ی واقعی رویدادهای تعامل را شبیه‌سازی می‌کند. تایپ یعنی focus، keydown، keypress، input و keyup برای هر کاراکتر، و کلیک یعنی pointerdown، mousedown، focus، pointerup، mouseup و click. fireEvent فقط یک رویداد مصنوعی می‌فرستد و ممکن است باگ‌هایی را که در تعامل واقعی رخ می‌دهند (مثلاً handler روی keydown یا blur) نبیند. userEvent همچنین عنصر disabled را کلیک نمی‌کند، مثل کاربر واقعی.

:::

:::question{id="test-8d74b479" level="mid"}
#### کامپوننتی که با TanStack Query داده می‌گیرد را چطور تست می‌کنی؟

برای هر تست یک QueryClient تازه با `retry: false` می‌سازم تا cache نشت نکند و تست خطا معطل retry نماند. شبکه را با MSW در سطح درخواست mock می‌کنم، نه با mock کردن fetch یا hook، تا کد واقعی fetch و مدیریت خطا اجرا شود. سه حالت loading، error (با `server.use` برای پاسخ 500) و empty را جدا تست می‌کنم. برای انتظار از `findBy` استفاده می‌کنم و برای mutation، invalidation و ظاهر شدن داده‌ی جدید را بررسی می‌کنم.

:::

:::question{id="test-9e0df797" level="mid"}
#### هرم یا trophy تست را توضیح بده. در فرانت تمرکز روی کدام است؟

پایه‌ی آن static analysis است (TypeScript و ESLint). بعد unit برای منطق خالص، بعد integration برای کامپوننت‌ها با فرزندان و شبکه‌ی mock، و در رأس E2E برای مسیرهای حیاتی. در فرانت بیشترین ارزش در integration است، چون رفتار واقعی را با هزینه‌ی معقول تست می‌کند. unit برای منطق مالی حساس (محاسبه‌ی کارمزد و decimal) ضروری است و E2E برای ورود و ثبت سفارش در مرورگر واقعی.

:::

:::question{id="test-bba8ccea" level="senior"}
#### چه چیزهایی را تست نمی‌کنی؟ تست flaky را چطور پیدا و درست می‌کنی؟

جزئیات پیاده‌سازی (state داخلی، تعداد رندر)، کتابخانه‌های ثالث، snapshot بزرگ و استایل جزئی را تست نمی‌کنم. تست flaky را با اجرای مکرر در CI (retry گزارش‌شده) پیدا می‌کنم. علت‌های رایج: زمان واقعی (fake timers)، شبکه‌ی واقعی (MSW)، state مشترک (cleanup و client تازه)، انیمیشن، و `setTimeout` ثابت به جای `findBy`. تست flaky را قرنطینه می‌کنم و همان هفته درست می‌کنم، چون عادت به نادیده گرفتن تست قرمز کل مجموعه را بی‌ارزش می‌کند.

:::

:::question{id="test-36c3b161" level="senior"}
#### coverage چه معنایی دارد و چه معنایی ندارد؟

نشان می‌دهد چه خطوط و شاخه‌هایی هنگام تست اجرا شده‌اند، نه اینکه رفتارشان درست بررسی شده باشد. تست بدون assertion هم coverage را بالا می‌برد. coverage را برای پیدا کردن بخش‌های بدون تست، به‌خصوص منطق حساس، استفاده می‌کنم و نه به عنوان هدف عددی، چون هدف عددی تست‌های کم‌ارزش تولید می‌کند. برای منطق مالی مثل محاسبه‌ی مقدار و کارمزد، coverage شاخه‌ای بالا و تست مقادیر مرزی را الزامی می‌دانم.

:::

:::question{id="test-78ab90c6" level="senior"}
#### Server Component و Server Action را چطور تست می‌کنی؟

Testing Library هنوز Server Component async را کامل پشتیبانی نمی‌کند. منطق را از کامپوننت جدا می‌کنم: تابع گرفتن و تبدیل داده با unit test، و Server Action به عنوان یک تابع با ورودی FormData (با mock کردن auth و دیتابیس) برای اعتبارسنجی، دسترسی و خطا. کامپوننت‌های نمایشی را جدا با props تست می‌کنم و کل مسیر را با Playwright E2E.

:::
