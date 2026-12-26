---
title: "CSS و چیدمان"
order: 9
chapter: 9
legacyId: "sec-css"
---

مصاحبه‌های خارجی CSS را جدی می‌پرسند: box model، Flexbox، Grid، responsive، positioning و stacking context. برای محصول فارسی، **RTL** هم یک مزیت واقعی برای توست.

## ۹.۱ Box model

هر عنصر یک جعبه است با چهار لایه، از داخل به بیرون: **content**، **padding**، **border** و **margin**.

- **`box-sizing: content-box`** (پیش‌فرض): `width` فقط عرض محتواست و padding و border به آن **اضافه** می‌شوند.
- **`box-sizing: border-box`**: `width` شامل content، padding و border است. margin همیشه بیرون است.

مثال: `width: 200px; padding: 20px; border: 2px solid`

- content-box: عرض بیرونی ۲۰۰ + ۲×۲۰ + ۲×۲ = **۲۴۴px**
- border-box: عرض بیرونی **۲۰۰px** و محتوا ۲۰۰ − ۴۰ − ۴ = ۱۵۶px

::viz[box model با اعداد واقعی]{name="box-model" caption="اسلایدرها را تغییر بده و box-sizing را عوض کن. فرمول پایین همان حسابی است که در مصاحبه باید بلند بگویی."}

```js
*, *::before, *::after { box-sizing: border-box; } /* reset رایج */
```

**چرا input با `width: 100%` از ظرف بیرون می‌زند؟** با content-box، ۱۰۰٪ برای محتوا محاسبه می‌شود و padding و border اضافه می‌شوند. با border-box درست می‌شود.

**Margin collapse**: margin عمودی دو بلوک مجاور در جریان عادی **ادغام** می‌شود و بزرگ‌ترِ آن دو اعمال می‌شود، نه مجموعشان. margin فرزند اول هم ممکن است از والد بیرون بزند. در flex و grid item، و وقتی والد padding یا border یا `display: flow-root` دارد، این اتفاق نمی‌افتد. margin افقی هیچ‌وقت collapse نمی‌شود.

**display**: `block` تمام عرض را می‌گیرد و خط جدید شروع می‌کند؛ `inline` در جریان متن است و width/height عمودی نمی‌پذیرد؛ `inline-block` در خط است ولی ابعاد را می‌پذیرد.

## ۹.۲ Flexbox

Flexbox برای چیدمان **یک‌بعدی** است: یک ردیف یا یک ستون.

- **محور اصلی (main axis)** با `flex-direction` تعیین می‌شود (`row` یا `column`). **محور عرضی (cross axis)** عمود بر آن است.
- **`justify-content`**: توزیع روی محور اصلی (`flex-start`، `center`، `space-between`، …).
- **`align-items`**: تراز روی محور عرضی (`stretch` پیش‌فرض، `center`، …).
- با `flex-direction: column` جای این دو عوض می‌شود.
- در RTL، `flex-start` از **راست** شروع می‌شود؛ جهت محور اصلی از `direction` پیروی می‌کند.
- **`gap`**: فاصله‌ی بین آیتم‌ها، بدون نیاز به margin.
- **`flex-wrap: wrap`**: آیتم‌ها به جای فشرده شدن یا بیرون زدن به خط بعد می‌روند. پایه‌ی چیدمان موبایل بدون media query است.

::viz[محور اصلی و محور عرضی در Flexbox]{name="flex-axes" caption="جهت، تراز و RTL را عوض کن و ببین justify-content و align-items هر کدام روی کدام محور کار می‌کنند."}

### flex: grow، shrink، basis

`flex: 1` یعنی `flex-grow: 1; flex-shrink: 1; flex-basis: 0%`: آیتم‌ها فضا را مساوی تقسیم می‌کنند. `flex: none` یعنی اندازه‌ی ثابت.

:::warn[تله‌ی min-width در flex]
آیتم flex به‌طور پیش‌فرض `min-width: auto` دارد، یعنی از اندازه‌ی محتوایش کوچک‌تر نمی‌شود. متن بلند بدون فاصله یا یک جدول، ظرف را بیرون می‌زند. راه‌حل: `min-width: 0` روی آیتم (و `overflow: hidden` یا `text-overflow: ellipsis` برای متن).

:::

```css
.toolbar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.toolbar .search { flex: 1 1 240px; min-width: 0; } /* حداقل ۲۴۰ و بقیه‌ی فضا */
.table-wrap { overflow-x: auto; } /* جدول عریض فقط داخل ظرف خودش اسکرول بخورد */
```

**چرا `overflow-x: auto` روی ظرف جدول؟** تا جدول عریض فقط داخل ظرف خودش اسکرول افقی بخورد و کل صفحه در موبایل اسکرول افقی نشود.

## ۹.۳ Grid

Grid برای چیدمان **دوبعدی** است: سطر و ستون با هم.

```css
.cards {
  display: grid;
  grid-template-columns: 1fr;               /* موبایل: یک ستون */
  gap: 16px;
}
@media (min-width: 768px) {
  .cards { grid-template-columns: 1fr 1fr; } /* از ۷۶۸px به بالا: دو ستون مساوی */
}

/* واکنش‌گرا بدون media query */
.auto { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px; }

/* layout با نام‌گذاری ناحیه */
.trade {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
  grid-template-areas: "chart book" "orders orders";
}
.chart { grid-area: chart; }
```

- **`fr`**: کسری از **فضای باقی‌مانده**. `1fr 1fr` یعنی دو ستون مساوی. `minmax(0, 1fr)` از بیرون زدن محتوای بلند جلوگیری می‌کند.
- **`gap`**: فاصله‌ی **بین** خانه‌ها. padding کارت فاصله‌ی **داخل** هر کارت است.
- **`auto-fit` و `auto-fill`**: هر دو تا جایی که جا باشد ستون می‌سازند. اگر آیتم کم باشد، `auto-fit` ستون‌های خالی را جمع می‌کند و آیتم‌ها کش می‌آیند؛ `auto-fill` ستون‌های خالی را نگه می‌دارد.

**Flex یا Grid؟** Grid وقتی layout از بیرون تعریف می‌شود (صفحه، کارت‌های هم‌اندازه، داشبورد). Flex وقتی محتوا اندازه را تعیین می‌کند (نوار ابزار، دکمه‌ها کنار هم، تراز داخل یک کارت). اغلب ترکیبشان استفاده می‌شود.

## ۹.۴ Responsive

- **Mobile-first**: استایل پایه برای موبایل نوشته می‌شود و با `@media (min-width: ...)` برای صفحه‌های بزرگ‌تر اضافه می‌شود.
- **`min-width: 768px`** یعنی «وقتی عرض viewport حداقل ۷۶۸ پیکسل است».
- **viewport meta** لازم است: `<meta name="viewport" content="width=device-width, initial-scale=1">`.
- **Container queries**: کامپوننت بر اساس عرض **ظرف خودش** تغییر می‌کند، نه viewport. یک کارت در sidebar باریک و در main عریض درست نمایش داده می‌شود.

```css
.card-wrap { container-type: inline-size; }
@container (min-width: 400px) { .card { display: flex; } }
```

- **واحدها**: `rem` نسبت به font-size ریشه است (برای فونت و فاصله، و به تنظیمات کاربر احترام می‌گذارد). `em` نسبت به font-size خود عنصر است. `%` نسبت به والد است. `vh` و `vw` نسبت به viewport. `100vh` در موبایل نوار آدرس را حساب نمی‌کند، پس از **`dvh`** (dynamic) یا `svh` استفاده کن. `ch` عرض کاراکتر «0» است و برای محدود کردن طول خط مفید است.
- **`clamp(min, preferred, max)`**: اندازه‌ی سیال، مثل `font-size: clamp(1rem, 2.5vw, 1.5rem)`.

## ۹.۵ Specificity و cascade

وقتی چند قانون روی یک عنصر اعمال شوند، ترتیب تصمیم این است: **origin و `!important`** ← **cascade layer** (`@layer`) ← **specificity** ← **ترتیب در کد** (آخری برنده است).

Specificity به صورت سه عدد (id, class, element) شمرده می‌شود:

- `#buy` → (1,0,0)
- `.btn.primary` → (0,2,0)؛ کلاس، attribute و pseudo-class
- `button` → (0,0,1)؛ عنصر و pseudo-element
- `:where()` specificity صفر دارد؛ `:is()` و `:not()` specificity بیشترین آرگومانشان را می‌گیرند.
- style مستقیم روی عنصر در همان origin و درجه‌ی اهمیت بر selectorها اولویت دارد. یک قانون مهمِ نویسنده می‌تواند inline عادی را کنار بزند و قانون مهم کاربر از قانون مهم نویسنده بالاتر است.

`@layer reset, base, components, utilities;` ترتیب لایه‌ها را صریح می‌کند و در اعلان‌های عادی، لایه‌ی آخر اولویت دارد و اعلان عادی بیرون لایه از لایه‌های نام‌گذاری‌شده بالاتر است. برای اعلان‌های `!important` ترتیب برعکس است. ابتدا لایه تعیین می‌شود و سپس specificity داخل همان لایه مقایسه می‌شود. برای مدیریت تداخل استایل کتابخانه‌ها مفید است.

## ۹.۶ Position و stacking context

| مقدار | رفتار |
|---|---|
| `static` | پیش‌فرض، در جریان عادی |
| `relative` | در جریان می‌ماند؛ نسبت به جای خودش جابه‌جا می‌شود و مرجع absolute فرزندان است |
| `absolute` | از جریان خارج می‌شود؛ نسبت به نزدیک‌ترین والد positioned |
| `fixed` | نسبت به viewport (مگر والدی `transform` داشته باشد) |
| `sticky` | تا رسیدن به آستانه عادی است، بعد می‌چسبد؛ درون والد اسکرول‌شونده‌اش |

**چرا sticky کار نمی‌کند؟** یکی از والدها `overflow: hidden` یا `auto` دارد، `top` تعیین نشده، یا والد ارتفاع کافی ندارد.

**Stacking context**: `z-index` فقط **درون یک stacking context** مقایسه می‌شود. عنصری با `z-index: 9999` داخل contextی با `z-index: 1` هرگز روی عنصری در context خواهر با `z-index: 2` قرار نمی‌گیرد. موارد سازنده‌ی context جدید: `position` به‌علاوه‌ی `z-index` غیر auto، `opacity < 1`، `transform`، `filter`، `will-change`، `isolation: isolate` و `position: fixed` یا `sticky`. راه‌حل modal: **portal** به body، و یک مقیاس z-index محدود و مستند (مثلاً dropdown 10، modal 100، toast 1000).

::viz[چرا z-index: 9999 کار نمی‌کند]{name="stacking-context" caption="transform را روی کارت A روشن کن تا باگ را ببینی، بعد با portal درستش کن."}

## ۹.۷ RTL و logical properties

```css
/* ❌ فیزیکی: در RTL برعکس می‌شود */
.item { margin-left: 8px; padding-right: 16px; text-align: left; }
/* ✅ منطقی: خودکار با جهت تطبیق پیدا می‌کند */
.item { margin-inline-start: 8px; padding-inline-end: 16px; text-align: start; }
```

- `inline` محور متن است (افقی در فارسی و انگلیسی) و `block` محور عمودی. `start` در RTL یعنی راست.
- `dir="rtl"` و `lang="fa"` روی `<html>`. در CSS، `[dir="rtl"]` یا `:dir(rtl)`.
- **چیزهایی که نباید mirror شوند**: اعداد و قیمت، نمودار قیمت (محور زمان چپ‌به‌راست است)، کد، آیکون پخش، لوگو، ساعت. فلش‌های جهت‌دار (بازگشت، بعدی) و آیکون منو **باید** mirror شوند.
- **متن دوطرفه (bidi)**: کلمه یا عدد انگلیسی وسط جمله‌ی فارسی، به‌خصوص با علامت‌ها، ترتیب را به هم می‌ریزد. با `<bdi>` یا `unicode-bidi: isolate` جدا کن. برای ورودی‌هایی مثل ایمیل و آدرس کیف پول از `dir="ltr"` استفاده کن، و برای محتوای کاربر از `dir="auto"`.
- **فونت فارسی**: Vazirmatn یا IRANSans، با `font-feature-settings` یا `font-variant-numeric: tabular-nums` برای ستون اعداد هم‌عرض در جدول.

## ۹.۸ روش‌های استایل‌دهی

| روش | مزیت | عیب |
|---|---|---|
| CSS Modules | scope محلی، CSS واقعی، بدون runtime | اشتراک token نیاز به CSS variable دارد |
| Tailwind | سرعت، سیستم طراحی یکپارچه، bundle کوچک | HTML شلوغ، یادگیری کلاس‌ها |
| CSS-in-JS runtime (styled-components، Emotion) | استایل پویا با props | هزینه‌ی runtime؛ با Server Component سازگار نیست چون به Context و اجرای کلاینت نیاز دارد |
| CSS-in-JS بدون runtime (vanilla-extract، Panda) | type-safe، بدون runtime | پیکربندی build |

## ۹.۹ Performance رندر در CSS

- **Reflow (layout)**: محاسبه‌ی دوباره‌ی هندسه، که با تغییر width، height، top، font و محتوا رخ می‌دهد. گران است و ممکن است کل صفحه را درگیر کند.
- **Repaint**: رنگ‌آمیزی دوباره، مثلاً با تغییر color یا background.
- **Composite**: `transform` و `opacity` روی GPU و بدون layout و paint انجام می‌شوند. **انیمیشن را با این دو بساز.**
- **Layout thrashing**: خواندن و نوشتن متناوب اندازه‌ها در حلقه (`el.offsetHeight` و بعد `el.style.height = ...`) باعث layout اجباری مکرر می‌شود. خواندن‌ها را با هم و نوشتن‌ها را با هم انجام بده.
- **`content-visibility: auto`**: رندر بخش‌های خارج از دید را به تعویق می‌اندازد.

## ۹.۱۰ تم تاریک

```css
:root { --bg: #fff; --ink: #111; }
[data-theme="dark"] { --bg: #0b0b0c; --ink: #eee; }
@media (prefers-color-scheme: dark) { :root:not([data-theme]) { --bg: #0b0b0c; --ink: #eee; } }
body { background: var(--bg); color: var(--ink); }
```

برای جلوگیری از **چشمک تم اشتباه** در SSR (صفحه سفید رندر می‌شود و بعد تاریک)، یک اسکریپت inline کوچک در `<head>` تم ذخیره‌شده را قبل از paint روی `<html>` تنظیم می‌کند. `suppressHydrationWarning` روی `<html>` برای همین اختلاف عمدی است.

### تمرین عملی: فرم خرید با HTML و CSS

بدون React یک فرم با label، `fieldset`، دکمه‌ی submit و اعتبارسنجی بومی بساز. ارسال با Enter و عبور با Tab را امتحان کن. یک خطای سمت سرور را با متن قابل مشاهده و `aria-describedby` به فیلد مربوط وصل کن. صفحه را با متن فارسی طولانی، شماره‌ی انگلیسی، بزرگ‌نمایی ۲۰۰٪ و viewport باریک بررسی کن. بعد یک والد با `overflow: auto` اضافه کن و توضیح بده چرا رفتار sticky عوض شده است. معیار قبولی این است که فرم با کیبورد کامل شود، ترتیب فوکوس منطقی بماند و خطا فقط با رنگ منتقل نشود.

## سؤالات مصاحبه — فصل ۹

:::question{id="css-2b016fd5" level="basic"}
#### تفاوت content-box و border-box چیست؟ width=200، padding=20 و border=2 چه عرض بیرونی می‌دهد؟

در content-box، `width` فقط محتواست و padding و border اضافه می‌شوند: ۲۰۰ + ۴۰ + ۴ = ۲۴۴px. در border-box، `width` شامل padding و border است و عرض بیرونی ۲۰۰px می‌ماند (محتوا ۱۵۶px). margin در هر دو بیرون است. برای همین reset رایج `box-sizing: border-box` روی همه‌ی عناصر است: اندازه‌ها قابل پیش‌بینی می‌شوند و input با `width: 100%` از ظرف بیرون نمی‌زند.

:::

:::question{id="css-1e2c4710" level="mid"}
#### Margin collapse چیست و کجا رخ نمی‌دهد؟

margin عمودی بلوک‌های مجاور در جریان عادی ادغام می‌شود و بزرگ‌ترِ آن‌ها اعمال می‌شود. margin بالای فرزند اول هم ممکن است از والد بیرون بزند. در flex و grid item، عناصر absolute و float، والد با padding یا border، و والد با `display: flow-root` رخ نمی‌دهد. margin افقی هم collapse نمی‌شود. راه مدرن: به جای margin برای فاصله‌گذاری بین فرزندان از `gap` استفاده کن.

:::

:::question{id="css-1f105c45" level="basic"}
#### flex-wrap چه مشکلی را حل می‌کند؟ justify-content و align-items کجا اثر دارند؟

بدون wrap، آیتم‌ها در یک خط فشرده می‌شوند یا بیرون می‌زنند. با `flex-wrap: wrap` به خط بعد می‌روند و چیدمان در موبایل بدون media query درست می‌شود. `justify-content` روی محور اصلی (جهت `flex-direction`) و `align-items` روی محور عرضی اثر دارد. با `flex-direction: column` جایشان عوض می‌شود، و در RTL شروع محور اصلی سمت راست است.

:::

:::question{id="css-18b10331" level="mid"}
#### flex: 1 دقیقاً یعنی چه؟ چرا آیتم flex با متن بلند کوچک نمی‌شود؟

`flex: 1` یعنی `flex-grow: 1`، `flex-shrink: 1` و `flex-basis: 0%`: آیتم‌ها فضای موجود را مساوی تقسیم می‌کنند. آیتم flex به‌طور پیش‌فرض `min-width: auto` دارد و از اندازه‌ی محتوای غیرقابل شکستنش کوچک‌تر نمی‌شود. یک URL بلند یا جدول باعث سرریز می‌شود. راه‌حل `min-width: 0` روی آیتم، و برای متن `overflow: hidden` و `text-overflow: ellipsis`. در grid معادلش `minmax(0, 1fr)` است.

:::

:::question{id="css-3397b343" level="basic"}
#### Grid برای چه چیدمانی مناسب است؟ دو مقدار 1fr چه می‌کنند؟ gap چه فرقی با padding دارد؟

Grid برای چیدمان دوبعدی (سطر و ستون با هم) است: صفحه‌ی کلی، شبکه‌ی کارت‌ها و داشبورد. `1fr 1fr` فضای باقی‌مانده را بین دو ستون مساوی تقسیم می‌کند. `gap` فاصله‌ی بین خانه‌های grid است و padding فاصله‌ی داخل هر کارت بین لبه و محتوا. gap در لبه‌های بیرونی فاصله نمی‌گذارد.

:::

:::question{id="css-cd660a53" level="basic"}
#### min-width: 768px در media query یعنی چه؟ mobile-first یعنی چه؟

یعنی «این قوانین وقتی اعمال شوند که عرض viewport حداقل ۷۶۸ پیکسل باشد». mobile-first یعنی استایل پایه برای کوچک‌ترین صفحه نوشته می‌شود و با media queryهای `min-width` برای صفحه‌های بزرگ‌تر قابلیت اضافه می‌شود. CSS ساده‌تر می‌شود و دستگاه ضعیف‌تر کد کمتری override می‌کند.

:::

:::question{id="css-b7acbd6e" level="mid"}
#### repeat(auto-fit, minmax(240px, 1fr)) چه می‌کند؟ auto-fit و auto-fill چه فرقی دارند؟

تا جایی که فضا اجازه دهد ستون‌هایی با حداقل ۲۴۰px می‌سازد و باقی فضا را بینشان تقسیم می‌کند: شبکه‌ی واکنش‌گرا بدون media query. اگر آیتم‌ها کمتر از ستون‌های ممکن باشند، `auto-fit` ستون‌های خالی را به صفر جمع می‌کند و آیتم‌ها کش می‌آیند تا عرض را پر کنند، ولی `auto-fill` ستون‌های خالی را نگه می‌دارد و آیتم‌ها در عرض ۲۴۰ تا ۱fr می‌مانند.

:::

:::question{id="css-ed3b17ce" level="basic"}
#### Specificity را توضیح بده.

وقتی چند قانون روی یک عنصر رقابت دارند، specificity بیشتر برنده است و در تساوی، قانون آخر. شمارش (id، class، element) است: id (1,0,0)؛ کلاس، attribute و pseudo-class (0,1,0)؛ عنصر و pseudo-element (0,0,1). inline style بالاتر از همه است و `!important` همه را دور می‌زند. `:where()` صفر است. `@layer` قبل از specificity بررسی می‌شود. در عمل specificity را پایین و یکنواخت نگه می‌دارم (کلاس‌ها، CSS Modules) و از id و `!important` پرهیز می‌کنم.

:::

:::question{id="css-b61fec3b" level="mid"}
#### Position‌ها را توضیح بده. sticky چرا گاهی کار نمی‌کند؟

`static` پیش‌فرض است. `relative` جابه‌جایی نسبت به خودش است و مرجع absolute فرزندان. `absolute` از جریان خارج و نسبت به نزدیک‌ترین والد positioned است. `fixed` نسبت به viewport است، مگر والدی `transform` داشته باشد. `sticky` تا آستانه عادی است و بعد می‌چسبد. sticky کار نمی‌کند اگر والدی `overflow: hidden` یا `auto` داشته باشد (اسکرول در آن والد اتفاق می‌افتد)، `top` تعیین نشده باشد، یا والد ارتفاع کافی نداشته باشد.

:::

:::question{id="css-c34f75d5" level="mid"}
#### Stacking context چیست؟ چرا z-index: 9999 کار نمی‌کند؟

z-index فقط بین عناصر یک stacking context مقایسه می‌شود. اگر والد context جدیدی بسازد (با `transform`، `opacity` کمتر از ۱، `filter`، position با z-index، یا `isolation`)، فرزند هر قدر هم z-index بالا داشته باشد از لایه‌ی والد بیرون نمی‌آید. راه‌حل برای modal و dropdown: portal به `body`، و مقیاس z-index محدود و مستند به جای اعداد دلخواه.

:::

:::question{id="css-6a377866" level="mid"}
#### در RTL از چه چیزهایی استفاده می‌کنی؟ چه چیزهایی نباید mirror شوند؟

logical properties مثل `margin-inline-start`، `padding-inline` و `text-align: start` و `inset-inline-end` تا یک استایل برای هر دو جهت کار کند. `dir` و `lang` روی html. برای متن دوطرفه، `<bdi>` یا `unicode-bidi: isolate`، و `dir="ltr"` برای ایمیل، آدرس کیف پول و کد.

نباید mirror شوند: اعداد، قیمت، نمودار قیمت (محور زمان)، کد، لوگو و آیکون پخش. باید mirror شوند: فلش‌های بازگشت و بعدی، و چیدمان کلی. اعداد جدول هم با `tabular-nums` هم‌عرض شوند.

:::

:::question{id="css-9011b47b" level="mid"}
#### CSS Modules، Tailwind و CSS-in-JS را مقایسه کن. چرا CSS-in-JS runtime با Server Component مشکل دارد؟

CSS Modules: CSS واقعی با scope محلی و بدون runtime. Tailwind: utility class، سیستم طراحی یکپارچه و CSS نهایی کوچک، ولی HTML شلوغ. CSS-in-JS runtime: استایل پویا با props، ولی هزینه‌ی runtime دارد و استایل را هنگام رندر در کلاینت تولید می‌کند. به Context و hook نیاز دارد که در Server Component وجود ندارد، پس آن کامپوننت‌ها باید client شوند. راه‌حل‌های بدون runtime مثل vanilla-extract و Panda این مشکل را ندارند.

:::

:::question{id="css-c891bf8f" level="senior"}
#### reflow و repaint چیست؟ چرا انیمیشن با transform و opacity سریع‌تر است؟

reflow یا layout محاسبه‌ی دوباره‌ی هندسه است و با تغییر ابعاد، موقعیت، فونت یا محتوا رخ می‌دهد. گران است و می‌تواند به عناصر دیگر سرایت کند. repaint رنگ‌آمیزی دوباره است. `transform` و `opacity` در مرحله‌ی composite روی GPU اعمال می‌شوند و layout و paint را درگیر نمی‌کنند، پس انیمیشن ۶۰fps روان می‌دهند. layout thrashing را هم با جدا کردن خواندن و نوشتن اندازه‌ها، و `requestAnimationFrame`، کم می‌کنم.

:::

:::question{id="css-cdcd1804" level="senior"}
#### Container query چه مزیتی بر media query دارد؟

media query به عرض viewport واکنش نشان می‌دهد، ولی یک کامپوننت ممکن است در جاهای مختلف با عرض متفاوت قرار بگیرد: یک کارت در sidebar باریک و در main عریض. container query به عرض ظرف خود کامپوننت واکنش نشان می‌دهد، پس کامپوننت واقعاً مستقل و قابل استفاده‌ی مجدد می‌شود و در design system و داشبورد با پنل‌های قابل تغییر اندازه بسیار مفید است. با `container-type: inline-size` روی ظرف و `@container (min-width: ...)`.

:::
