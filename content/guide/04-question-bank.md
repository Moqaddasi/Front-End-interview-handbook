---
title: "بانک سوال و جواب مفهومی"
order: 4
part: 4
description: "سوال‌های پرتکرار مصاحبه با جواب کامل. هرجا سوال در گزارش یک شرکت آمده، نام شرکت کنار آن ذکر شده است."
---

## ۴.۱ جاوااسکریپت

:::question{id="g4-1" n="1" level="basic"}
#### انواع داده در جاوااسکریپت کدام‌اند؟

هفت نوع اولیه (primitive): `string`، `number`، `bigint`، `boolean`، `undefined`، `null`، `symbol`؛ و یک نوع مرجع: `object` (آرایه، تابع، Date، Map و… همه object هستند). primitive‌ها immutable‌اند و با مقدار مقایسه می‌شوند؛ object‌ها با رفرنس.

دام‌ها: `typeof null === "object"` (باگ تاریخی)، `typeof function(){} === "function"`، `typeof` `NaN === "number"`. برای تشخیص آرایه از `Array.isArray` استفاده کنید.

:::

:::question{id="g4-2" n="2" level="basic" companies="GitLab"}
#### جاوااسکریپت مقدار را پاس می‌دهد یا رفرنس؟

همیشه **pass by value** است، اما برای object‌ها «مقدار» خودِ رفرنس است (call by sharing). پس تغییر دادن property داخل تابع روی object بیرونی اثر دارد، ولی جایگزین کردن کل متغیر اثری ندارد.

```js
function mutate(o) { o.x = 2; }        // affects caller
function reassign(o) { o = { x: 3 }; } // does NOT affect caller
const a = { x: 1 };
mutate(a);   // a.x === 2
reassign(a); // a.x is still 2
```

:::

:::question{id="g4-3" n="3" level="basic"}
#### تفاوت `var`، `let` و `const` چیست؟ Hoisting و TDZ را توضیح دهید.

- `var`: function-scoped، hoist می‌شود و با `undefined` مقداردهی اولیه می‌شود، دوباره‌تعریف مجاز است، در سطح global به `window` می‌چسبد.

- `let`/ `const`: block-scoped؛ hoist می‌شوند ولی تا خط تعریف در **Temporal Dead Zone** هستند و دسترسی به آن‌ها `ReferenceError` می‌دهد. `const` فقط اتصال را ثابت می‌کند، نه محتوای object را.

- تعریف تابع (function declaration) کامل hoist می‌شود؛ function expression فقط به اندازه‌ی متغیرش.

```js
for (var i = 0; i < 3; i++) setTimeout(() => console.log(i)); // 3 3 3
for (let j = 0; j < 3; j++) setTimeout(() => console.log(j)); // 0 1 2 (new binding per iteration)
```

:::

:::question{id="g4-4" n="4" level="basic" companies="دیوار، Google"}
#### Closure چیست؟ کاربرد و دام‌هایش؟

Closure ترکیب یک تابع با محیط واژگانی (lexical environment) است که در آن تعریف شده؛ یعنی تابع حتی بعد از پایان اجرای تابع بیرونی به متغیرهای آن دسترسی دارد. کاربردها: داده‌ی خصوصی و module pattern، factory، memoization، debounce/throttle، نگه داشتن state در callback‌ها و hook‌های React.

```js
function createCounter() {
  let count = 0;                 // private
  return {
    inc: () => ++count,
    get: () => count,
  };
}
const c = createCounter(); c.inc(); c.get(); // 1
```

دام‌ها: حلقه با `var` (سوال قبل)، نگه داشتن رفرنس به داده‌ی بزرگ و نشت حافظه، و در React «stale closure» (مقدار قدیمی state داخل callback یا effect).

:::

:::question{id="g4-5" n="5" level="mid" companies="Booking.com، Spotify"}
#### `this` در جاوااسکریپت چطور تعیین می‌شود؟

مقدار `this` به **نحوه‌ی فراخوانی** بستگی دارد نه محل تعریف (به‌جز arrow function). ترتیب اولویت:

1. **new**: `new Foo()` ← شیء تازه ساخته‌شده.

2. **صریح**: `call`/ `apply`/ `bind` ← آرگومان اول.

3. **ضمنی**: `obj.method()` ← `obj`.

4. **پیش‌فرض**: فراخوانی ساده ← `undefined` در strict mode و `globalThis` در غیر آن.

**Arrow function** خودش `this` ندارد و `this` محیط بیرونی را می‌گیرد؛ با bind هم عوض نمی‌شود. **bind** تابع جدیدی برمی‌گرداند که `this` آن برای همیشه قفل است (bind دوباره اثری ندارد، ولی `new` آن را نادیده می‌گیرد).

```js
const obj = {
  name: "A",
  regular() { return this.name; },
  arrow: () => this?.name,
  delayed() { setTimeout(function () { console.log(this?.name); }); },  // undefined
  delayedArrow() { setTimeout(() => console.log(this.name)); },         // "A"
};
const f = obj.regular; f();                 // undefined (lost binding)
const g = obj.regular.bind({ name: "B" });
g.bind({ name: "C" })();                    // "B" — bind only works once
```

:::

:::question{id="g4-6" n="6" level="basic"}
#### فرق `call`، `apply` و `bind`؟

هر سه `this` را تعیین می‌کنند. `call(thisArg, a, b)` و `apply(thisArg, [a, b])` فوراً اجرا می‌کنند (فرق فقط در شکل آرگومان‌ها)؛ `bind(thisArg, a)` اجرا نمی‌کند و تابع جدیدی با this ثابت و آرگومان‌های از پیش پرشده (partial application) برمی‌گرداند. پیاده‌سازی bind در بخش ۵ آمده.

:::

:::question{id="g4-7" n="7" level="mid" companies="Zalando، Spotify"}
#### Event Loop را توضیح دهید؛ microtask و macrotask چه فرقی دارند؟

جاوااسکریپت تک‌نخی است و یک call stack دارد. کارهای ناهمگام (تایمر، شبکه، رویداد) توسط محیط (مرورگر/Node) انجام می‌شوند و callback‌شان در صف قرار می‌گیرد. چرخه‌ی event loop:

1. یک macrotask از صف اجرا می‌شود (کل اسکریپت اولیه هم یک macrotask است).

2. وقتی stack خالی شد، **همه‌ی microtask‌ها** اجرا می‌شوند (حتی آن‌هایی که حین اجرا اضافه شوند).

3. در صورت نیاز مرورگر رندر می‌کند (requestAnimationFrame قبل از paint).

4. تکرار.

**Microtask:** `Promise.then/catch/finally`، ادامه‌ی بعد از `await`، `queueMicrotask`، `MutationObserver`. **Macrotask:** `setTimeout`، `setInterval`، رویدادهای I/O و UI، `MessageChannel`.

```js
console.log("1");
setTimeout(() => console.log("2"), 0);
Promise.resolve().then(() => console.log("3")).then(() => console.log("4"));
queueMicrotask(() => console.log("5"));
(async () => { console.log("6"); await null; console.log("7"); })();
console.log("8");
// 1 6 8 3 5 7 4 2
```

توضیح: کد همگام (1، 6، 8)؛ سپس microtask‌ها به ترتیب ورود (3، 5، 7)؛ then دوم بعد از اجرای then اول وارد صف می‌شود (4)؛ و در آخر macrotask (2).

:::

:::question{id="g4-8" n="8" level="mid" companies="Spotify"}
#### خروجی این کد چیست؟ (Promise داخل setTimeout و برعکس)

```js
setTimeout(() => {
  console.log("A");
  Promise.resolve().then(() => console.log("B"));
}, 0);
setTimeout(() => console.log("C"), 0);
Promise.resolve().then(() => {
  console.log("D");
  setTimeout(() => console.log("E"), 0);
});
console.log("F");
// F D A B C E
```

F همگام است. D تنها microtask اولیه است و تایمر E را به انتهای صف macrotask اضافه می‌کند. بعد تایمر A اجرا می‌شود و microtask B بلافاصله بعد از آن (قبل از تایمر بعدی) اجرا می‌شود. بعد C و در آخر E.

:::

:::question{id="g4-9" n="9" level="basic"}
#### Promise چیست و چه حالت‌هایی دارد؟ async/await چه رابطه‌ای با آن دارد؟

Promise نماینده‌ی نتیجه‌ی آینده‌ی یک عملیات ناهمگام است با سه حالت: **pending**، **fulfilled**، **rejected**؛ وقتی settle شد دیگر تغییر نمی‌کند. `then` همیشه یک Promise جدید برمی‌گرداند و زنجیره را ممکن می‌کند؛ اگر داخل then یک Promise برگردانید، زنجیره منتظر آن می‌ماند.

`async` باعث می‌شود تابع همیشه Promise برگرداند؛ `await` اجرای تابع را تا settle شدن Promise متوقف می‌کند (بقیه‌ی تابع microtask می‌شود). خطا با try/catch گرفته می‌شود. دام رایج: await پشت‌سرهم برای کارهای مستقل که باید با `Promise.all` موازی اجرا شوند؛ و `forEach` با async که منتظر نمی‌ماند (از `for...of` یا `Promise.all(arr.map(...))` استفاده کنید).

:::

:::question{id="g4-10" n="10" level="mid"}
#### تفاوت `Promise.all`، `allSettled`، `race` و `any`؟

- **all:** وقتی همه fulfilled شوند با آرایه‌ی نتایج (به ترتیب ورودی) resolve می‌شود؛ با اولین reject، reject می‌شود.

- **allSettled:** منتظر همه می‌ماند و هرگز reject نمی‌شود؛ آرایه‌ای از `{status, value|reason}`.

- **race:** با اولین settle شدن (چه موفق چه ناموفق) settle می‌شود؛ کاربرد: timeout.

- **any:** با اولین موفق resolve می‌شود؛ اگر همه شکست بخورند با `AggregateError` reject می‌شود.

پیاده‌سازی هر چهار در بخش ۵.

:::

:::question{id="g4-11" n="11" level="mid"}
#### Prototype و زنجیره‌ی prototype را توضیح دهید. کلاس‌ها در JS چطور کار می‌کنند؟

هر object یک لینک داخلی `[[Prototype]]` به object دیگر دارد (با `Object.getPrototypeOf`). وقتی property روی خود object نباشد، در زنجیره‌ی prototype جست‌وجو می‌شود تا به `null` برسد. توابع (غیر arrow) یک property به نام `prototype` دارند که prototype اشیای ساخته‌شده با `new` می‌شود.

`class` عمدتاً syntactic sugar روی همین مکانیزم است، با تفاوت‌هایی: کد کلاس همیشه strict است، بدون new قابل فراخوانی نیست، hoist نمی‌شود (TDZ)، و فیلدهای خصوصی `#x` دارد.

```js
function Animal(name) { this.name = name; }
Animal.prototype.speak = function () { return this.name + " makes a sound"; };
function Dog(name) { Animal.call(this, name); }
Dog.prototype = Object.create(Animal.prototype);
Dog.prototype.constructor = Dog;
// equivalent: class Dog extends Animal { constructor(n) { super(n); } }
```

:::

:::question{id="g4-12" n="12" level="mid"}
#### `new` دقیقاً چه کار می‌کند؟

```js
function myNew(Ctor, ...args) {
  const obj = Object.create(Ctor.prototype);   // 1. new object linked to prototype
  const result = Ctor.apply(obj, args);        // 2. run constructor with this = obj
  return result !== null && (typeof result === "object" || typeof result === "function") ? result                                   // 3. explicit object return wins
    : obj;                                     // 4. otherwise return obj
}
```

:::

:::question{id="g4-13" n="13" level="basic"}
#### فرق `==` و `===`؟ Type coercion چه موقع رخ می‌دهد؟

`===` بدون تبدیل نوع مقایسه می‌کند؛ `==` قبل از مقایسه تبدیل نوع انجام می‌دهد (مثلاً `"1" == 1` و `null ==` `undefined` درست‌اند ولی `null == 0` غلط). `NaN` با هیچ‌چیز حتی خودش برابر نیست؛ `Object.is` برای NaN و `+0/-0` دقیق است. تنها کاربرد قابل‌دفاع `==` بررسی `x == null` برای null یا undefined است. در عملگر `+` اگر یکی رشته باشد الحاق انجام می‌شود: `1 + "2" === "12"` ولی `"3" - 1 === 2`.

:::

:::question{id="g4-14" n="14" level="basic" companies="GitLab"}
#### فرق `map`، `forEach`، `filter` و `reduce`؟

`forEach` فقط برای side effect است و `undefined` برمی‌گرداند و نمی‌شود با break متوقفش کرد؛ `map` آرایه‌ی جدیدی هم‌اندازه با نتیجه‌ی callback برمی‌گرداند (زنجیره‌پذیر و بدون تغییر آرایه‌ی اصلی)؛ `filter` آیتم‌هایی که callback برایشان truthy است؛ `reduce` آرایه را به یک مقدار تبدیل می‌کند. استفاده از map فقط برای side effect (و دور ریختن نتیجه) code smell است.

:::

:::question{id="g4-15" n="15" level="mid"}
#### فرق Shallow copy و Deep copy؟ `structuredClone` چیست؟

کپی سطحی (`{...obj}`، `Object.assign`، `arr.slice()`) فقط لایه‌ی اول را کپی می‌کند و object‌های تودرتو مشترک می‌مانند. `JSON.parse(JSON.stringify(x))` تابع، undefined، Date، Map/Set و ارجاع حلقوی را از دست می‌دهد. `structuredClone` بومی مرورگر است و Date، Map، Set، typed arrays و ارجاع حلقوی را پشتیبانی می‌کند ولی تابع و DOM node را نه. پیاده‌سازی deepClone در بخش ۵.

:::

:::question{id="g4-16" n="16" level="mid"}
#### Map و Set در مقابل Object و Array؛ WeakMap چه کاربردی دارد؟

- **Map:** کلید از هر نوع (حتی object)، ترتیب درج حفظ می‌شود، `size` مستقیم، بدون کلیدهای ارثی prototype، برای افزودن/حذف مکرر بهینه‌تر.

- **Set:** مقادیر یکتا، بررسی عضویت O(1) به جای `includes` با O(n).

- **WeakMap/WeakSet:** کلیدها فقط object و با ارجاع ضعیف؛ اگر جای دیگری ارجاعی به کلید نباشد garbage collect می‌شود. کاربرد: ذخیره‌ی metadata برای DOM node یا کش memoize بدون نشت حافظه. قابل پیمایش نیست.

:::

:::question{id="g4-17" n="17" level="senior"}
#### Generator و Iterator چیست؟

Iterator شیئی با متد `next()` است که `{value, done}` برمی‌گرداند؛ هر شیء با `[Symbol.iterator]` در `for...of` و spread قابل استفاده است. Generator (`function*`) اجرای تابع را با `yield` متوقف و از سر می‌گیرد؛ برای دنباله‌های تنبل (lazy) و بی‌نهایت، و پایه‌ی کتابخانه‌هایی مثل redux-saga. `async function*` و `for` `await...of` برای جریان‌های داده‌ی ناهمگام.

```js
function* range(start, end, step = 1) {
  for (let i = start; i < end; i += step) yield i;
}
[...range(0, 5)]; // [0,1,2,3,4]
```

:::

:::question{id="g4-18" n="18" level="basic"}
#### Event delegation، bubbling و capturing را توضیح دهید.

رویداد DOM سه فاز دارد: **capturing** (از window به سمت هدف)، **target**، **bubbling** (از هدف به سمت بالا). `addEventListener(type, fn, { capture: true })` در فاز capture گوش می‌دهد. **Event delegation** یعنی یک listener روی والد بگذارید و با `event.target.closest(selector)` آیتم را تشخیص دهید؛ مزیت: حافظه‌ی کمتر و کار کردن برای آیتم‌هایی که بعداً اضافه می‌شوند. `stopPropagation` انتشار را متوقف می‌کند و `preventDefault` رفتار پیش‌فرض مرورگر را. رویدادهایی مثل `focus`، `blur` و `mouseenter` bubble نمی‌شوند (از `focusin`/ `focusout` استفاده کنید).

```js
document.querySelector("#list").addEventListener("click", (e) => {
  const item = e.target.closest("li[data-id]");
  if (!item) return;
  console.log("clicked", item.dataset.id);
});
```

:::

:::question{id="g4-19" n="19" level="basic" companies="Google، Airbnb، Uber، Shopify، Microsoft"}
#### Debounce و Throttle چه فرقی دارند؟

**Debounce:** اجرا را تا وقتی فراخوانی‌ها متوقف شوند به تعویق می‌اندازد (مثلاً ۳۰۰ms بعد از آخرین تایپ)؛ مناسب جست‌وجو و ذخیره‌ی خودکار. **Throttle:** حداکثر یک بار در هر بازه‌ی زمانی اجرا می‌کند؛ مناسب اسکرول، resize، mousemove و ارسال «در حال نوشتن». پیاده‌سازی کامل (با cancel، flush و leading/trailing) در بخش ۵.

:::

:::question{id="g4-20" n="20" level="mid" companies="Meta"}
#### Currying و Partial application؟

Currying یعنی تبدیل `f(a, b, c)` به `f(a)(b)(c)`؛ partial application یعنی ثابت کردن چند آرگومان و گرفتن تابعی با آرگومان‌های کمتر (مثل `bind`). کاربرد: ساختن توابع تخصصی و ترکیب‌پذیر. پیاده‌سازی در بخش ۵.

:::

:::question{id="g4-21" n="21" level="mid" companies="Zalando"}
#### Memoization چیست؟

کش کردن خروجی یک تابع خالص (pure) بر اساس ورودی‌هایش تا محاسبه‌ی تکراری انجام نشود. باید درباره‌ی کلید کش (سریال‌سازی آرگومان‌ها یا Map تودرتو)، محدودیت حافظه (LRU)، و اینکه فقط برای توابع خالص درست است صحبت کنید. در React معادلش `useMemo`، `useCallback` و `React.memo` است. پیاده‌سازی در بخش ۵.

:::

:::question{id="g4-22" n="22" level="mid"}
#### ماژول‌های ES و CommonJS چه فرقی دارند؟

**ESM** (`import/export`): ایستا و قابل تحلیل در زمان build، که tree-shaking را ممکن می‌کند؛ بارگذاری ناهمگام؛ live binding (مقدار export‌شده اگر تغییر کند دیده می‌شود)؛ `import()` پویا برای code splitting؛ top-level await. **CommonJS** (`require/module.exports`): پویا و همگام، کپی مقدار در زمان require، استاندارد قدیمی Node.

:::

:::question{id="g4-23" n="23" level="senior"}
#### Garbage collection و نشت حافظه در فرانت‌اند؟

موتورها با الگوریتم mark-and-sweep اشیایی را که از ریشه‌ها (global، stack) قابل دسترسی نیستند آزاد می‌کنند. منابع رایج نشت: listener‌های حذف‌نشده، تایمر و interval پاک‌نشده، closure‌هایی که داده‌ی بزرگ نگه می‌دارند، DOM node‌های جداشده که هنوز در متغیر هستند، کش بی‌حد، و subscription‌های لغونشده در useEffect. ابزار تشخیص: تب Memory در DevTools (heap snapshot و مقایسه‌ی دو snapshot) و Performance monitor.

:::

:::question{id="g4-24" n="24" level="basic"}
#### Optional chaining و Nullish coalescing؟ فرق `??` با `||`؟

`a?.b?.c` اگر هر حلقه null یا undefined باشد `undefined` برمی‌گرداند به جای خطا. `a ?? b` فقط وقتی a برابر null یا undefined باشد b را برمی‌گرداند؛ اما `a || b` برای همه‌ی مقادیر falsy (مثل `0`، `""`، `false`) هم b را برمی‌گرداند. پس برای مقدار پیش‌فرض عددی مثل `count ?? 10` از ?? استفاده کنید.

:::

:::question{id="g4-25" n="25" level="basic"}
#### چرا `0.1 + 0.2!== 0.3`؟

اعداد در JS ممیز شناور ۶۴ بیتی IEEE 754 هستند و 0.1 در مبنای ۲ دقیق قابل نمایش نیست. مقایسه با تلورانس (`Math.abs(a - b) < Number.EPSILON`) انجام دهید؛ برای پول با واحد کوچک‌تر (ریال، سنت) به صورت عدد صحیح یا کتابخانه‌ی decimal کار کنید. اعداد صحیح بزرگ‌تر از `Number.MAX_SAFE_INTEGER` را با `BigInt` نگه دارید (مهم در اپ‌های مالی و کریپتو).

:::

:::question{id="g4-26" n="26" level="mid"}
#### فرق `Object.freeze`، `Object.seal` و `const`؟

`const` فقط اتصال متغیر را ثابت می‌کند. `seal` اضافه و حذف property را می‌بندد ولی تغییر مقدار مجاز است. `freeze` هر سه را می‌بندد ولی **سطحی** است؛ object‌های تودرتو باید جداگانه (deep freeze) منجمد شوند.

:::

:::question{id="g4-27" n="27" level="mid"}
#### Strict mode چه تغییراتی ایجاد می‌کند؟

انتساب به متغیر تعریف‌نشده خطا می‌دهد (به جای ساختن global)، `this` در فراخوانی ساده `undefined` است، پارامترهای تکراری ممنوع است، نوشتن روی property فقط‌خواندنی خطا می‌دهد، `with` ممنوع است. ماژول‌های ES و کلاس‌ها به‌طور خودکار strict هستند.

:::

:::question{id="g4-28" n="28" level="senior"}
#### Proxy و Reflect چه کاربردی دارند؟

Proxy عملیات روی یک object (get، set، has، deleteProperty و…) را رهگیری می‌کند. Reflect همان عملیات پیش‌فرض را به شکل تابع ارائه می‌دهد. کاربرد: سیستم reactivity در Vue 3 و MobX، اعتبارسنجی، لاگ کردن، مقدار پیش‌فرض.

```js
const state = new Proxy({ count: 0 }, {
  set(target, key, value) {
    console.log(`${String(key)}: ${target[key]} -> ${value}`);
    return Reflect.set(target, key, value);
  },
});
state.count++; // count: 0 -> 1
```

:::

## ۴.۲ TypeScript

:::question{id="g4-29" n="29" level="basic" companies="Trendyol"}
#### فرق `type` و `interface`؟

- **interface** فقط شکل object را تعریف می‌کند، با `extends` گسترش می‌یابد، و **declaration merging** دارد (دو تعریف هم‌نام ادغام می‌شوند؛ برای گسترش type‌های کتابخانه مفید است).

- **type** هر نوعی را نام‌گذاری می‌کند: union، intersection، tuple، primitive، mapped و conditional types؛ ادغام نمی‌شود.

- قاعده‌ی عملی: برای API عمومی object‌ها interface و برای union و تبدیل‌ها type. مهم‌تر از انتخاب، یکدست بودن در کدبیس است.

:::

:::question{id="g4-30" n="30" level="mid"}
#### فرق `any`، `unknown` و `never`؟

`any` بررسی نوع را خاموش می‌کند. `unknown` هر مقداری را می‌پذیرد ولی قبل از استفاده باید narrow شود (امن‌تر برای ورودی خارجی مثل `JSON.parse` یا catch). `never` نوعی بدون هیچ مقدار است: تابعی که هرگز برنمی‌گردد، یا شاخه‌ای که نباید رخ دهد؛ برای exhaustive check:

```ts
type Shape = { kind: "circle"; r: number } | { kind: "square"; size: number };
function area(s: Shape): number {
  switch (s.kind) {
    case "circle": return Math.PI * s.r ** 2;
    case "square": return s.size ** 2;
    default: {
      const _exhaustive: never = s; // compile error if a new kind is added
      return _exhaustive;
    }
  }
}
```

:::

:::question{id="g4-31" n="31" level="mid"}
#### Generic چیست؟ یک مثال با محدودیت (constraint).

```ts
function pluck<T, K extends keyof T>(items: T[], key: K): T[K][] {
  return items.map((item) => item[key]);
}
const names = pluck([{ id: 1, name: "a" }], "name"); // string[]
// pluck(users, "age")  -> compile error if "age" is not a key
```

Generic اجازه می‌دهد تابع یا کامپوننت با انواع مختلف کار کند و رابطه‌ی بین ورودی و خروجی حفظ شود. `extends` نوع را محدود می‌کند.

:::

:::question{id="g4-32" n="32" level="mid"}
#### Utility type‌های پرکاربرد را نام ببرید.

`Partial<T>`، `Required<T>`، `Readonly<T>`، `Pick<T, K>`، `Omit<T, K>`، `Record<K, V>`، `Exclude`، `Extract`، `NonNullable`، `ReturnType`، `Parameters`، `Awaited`. مثال: فرم ویرایش با `Partial<User>`، props بدون children با `Omit<Props, "children">`.

```ts
// how Partial and Pick are built (mapped types)
type MyPartial<T> = { [K in keyof T]?: T[K] };
type MyPick<T, K extends keyof T> = { [P in K]: T[P] };
```

:::

:::question{id="g4-33" n="33" level="mid"}
#### Type narrowing و type guard؟

TypeScript نوع را با بررسی‌های زمان اجرا محدود می‌کند: `typeof`، `instanceof`، `in`، مقایسه با literal، discriminated union (فیلد مشترک مثل `kind`)، و type predicate سفارشی:

```ts
interface ApiError { message: string; code: number }
function isApiError(x: unknown): x is ApiError {
  return typeof x === "object" && x !== null && "message" in x && "code" in x;
}
```

:::

:::question{id="g4-34" n="34" level="senior"}
#### Conditional type و `infer`؟

```ts
type ElementOf<T> = T extends (infer U)[] ? U : never;       // ElementOf<string[]> = string
type MyReturnType<F> = F extends (...args: any[]) => infer R ? R : never;
type MyAwaited<T> = T extends Promise<infer U> ? MyAwaited<U> : T;
```

Conditional type‌ها روی union به‌صورت توزیعی (distributive) اعمال می‌شوند: `Exclude<"a"|"b", "a">` برابر `"b"` است.

:::

:::question{id="g4-35" n="35" level="mid"}
#### `as const` و `satisfies` چه کار می‌کنند؟

`as const` مقادیر را به literal‌ترین و readonly‌ترین نوع ممکن تبدیل می‌کند (مثلاً آرایه‌ی رشته‌ها به tuple از literal‌ها؛ برای ساختن union از یک لیست). `satisfies` بررسی می‌کند مقدار با یک نوع سازگار باشد بدون اینکه نوع استنتاج‌شده را گسترده کند.

```ts
const ROLES = ["admin", "editor", "viewer"] as const;
type Role = typeof ROLES[number];            // "admin" | "editor" | "viewer"
const theme = { primary: "#1f5eff", radius: 8 } satisfies Record<string, string |
number>;
theme.radius.toFixed();                       // still number, not string | number
```

:::

:::question{id="g4-36" n="36" level="mid"}
#### تایپ کردن کامپوننت‌ها و hook‌های React با TypeScript؟

```ts
type ButtonProps = React.ComponentPropsWithoutRef<"button"> & {
  variant?: "primary" | "ghost";
};
function Button({ variant = "primary", ...rest }: ButtonProps) {
  return <button data-variant={variant} {...rest} />;
}
// generic component
type ListProps<T> = { items: T[]; render: (item: T) => React.ReactNode; getKey: (item: T)
=> string };
function List<T>({ items, render, getKey }: ListProps<T>) {
  return <ul>{items.map((i) => <li key={getKey(i)}>{render(i)}</li>)}</ul>;
}
const [user, setUser] = useState<User | null>(null);
const inputRef = useRef<HTMLInputElement>(null);
```

:::

:::question{id="g4-37" n="37" level="mid"}
#### Structural typing یعنی چه؟

TypeScript نوع‌ها را بر اساس **شکل** مقایسه می‌کند نه نام (برخلاف Java یا C#)؛ هر شیئی که property‌های لازم را داشته باشد سازگار است. استثنا: object literal‌ی که مستقیماً پاس داده می‌شود excess property check دارد. برای جلوگیری از اشتباه بین دو string هم‌شکل (مثل UserId و OrderId) از branded type استفاده می‌شود: `type UserId` `= string & { __brand: "UserId" }`.

:::

:::question{id="g4-38" n="38" level="mid"}
#### Enum یا union of literals؟

enum معمولی در زمان اجرا کد تولید می‌کند. در TypeScript جدید، برای `enum Phase { Init, Done }` مقدار ثابت `42` معتبر نیست، اما متغیری با نوع عمومی `number` می‌تواند پذیرفته شود. برای مجموعه‌ی مقادیر رشته‌ای، union مثل `"sm" | "md" | "lg"` در زمان کامپایل بررسی و سپس حذف می‌شود. اگر در زمان اجرا هم فهرست را می‌خواهی، از آرایه‌ی `as const` نوع union را استخراج کن.

:::

## ۴.۳ React

:::question{id="g4-39" n="39" level="basic" companies="اسنپ"}
#### JSX چیست و چطور بدون JSX رندر کنیم؟

JSX سینتکس است و در build به فراخوانی تابع تبدیل می‌شود: در transform قدیمی `React.createElement(type, props,...children)` و از React 17 به بعد `jsx()` از `react/jsx-` `runtime` (دیگر لازم نیست React را import کنید). خروجی یک «React element» است: یک object ساده که توصیف UI است، نه گره‌ی DOM.

```js
import { createElement as h } from "react";
import { createRoot } from "react-dom/client";
const app = h("ul", { className: "list" },
  h("li", { key: "a" }, "first"),
  h("li", { key: "b" }, "second"));
createRoot(document.getElementById("root")).render(app);
```

:::

:::question{id="g4-40" n="40" level="mid"}
#### Virtual DOM و Reconciliation چطور کار می‌کنند؟

با هر تغییر state، کامپوننت دوباره اجرا می‌شود و درخت جدیدی از element‌ها می‌سازد. React درخت جدید را با قبلی مقایسه (diff) می‌کند و حداقل تغییرات را روی DOM اعمال می‌کند. برای اینکه diff در O(n) انجام شود دو فرض دارد: (۱) element‌هایی با type متفاوت درخت کاملاً متفاوتی می‌سازند و کل زیردرخت unmount/mount می‌شود؛ (۲) فرزندان یک لیست با `key` شناسایی می‌شوند.

از React 16، معماری **Fiber** کار رندر را به واحدهای کوچک قابل توقف تقسیم می‌کند؛ دو فاز دارد: **render** (محاسبه، قابل توقف و بدون side effect) و **commit** (اعمال روی DOM، همگام). این پایه‌ی concurrent features مثل `useTransition` است.

:::

:::question{id="g4-41" n="41" level="basic"}
#### چرا `key` مهم است و چرا index بد است؟

key هویت پایدار آیتم بین رندرها است. با index، وقتی آیتمی درج، حذف یا جابه‌جا شود، React آیتم‌ها را اشتباه تطبیق می‌دهد: state داخلی کامپوننت‌ها (مثل مقدار input یا وضعیت باز/بسته) به آیتم اشتباه می‌چسبد و رندرهای اضافه رخ می‌دهد. index فقط وقتی قابل قبول است که لیست ثابت باشد و هرگز مرتب یا فیلتر نشود. ترفند مفید: تغییر key یک کامپوننت آن را کاملاً reset می‌کند.

:::

:::question{id="g4-42" n="42" level="mid"}
#### چه چیزی باعث re-render می‌شود؟

- تغییر state خود کامپوننت (با مقدار جدید؛ اگر `Object.is` برابر باشد React معمولاً رندر را رد می‌کند).

- re-render والد (حتی اگر props تغییر نکرده باشد — مگر کامپوننت با `React.memo` پوشانده شده باشد).

- تغییر مقدار Context‌ی که کامپوننت مصرف می‌کند.

- تغییر در store‌های خارجی از طریق `useSyncExternalStore` (مثل Redux و Zustand).

نکته: «re-render» یعنی اجرای دوباره‌ی تابع کامپوننت، نه لزوماً تغییر DOM.

:::

:::question{id="g4-43" n="43" level="mid"}
#### `useEffect` را کامل توضیح دهید: dependency، cleanup و دام‌ها.

useEffect کد را **بعد از commit** اجرا می‌کند. معمولاً paint قبل از Effect غیرتعاملی است؛ در تعامل‌هایی مثل کلیک Effect ممکن است قبل از paint اجرا شود. از این hook استفاده کنید تا کامپوننت را با یک سیستم خارجی (شبکه، subscription، DOM، تایمر) همگام کنید. آرایه‌ی وابستگی: بدون آرایه بعد از هر رندر، `[]` فقط بعد از mount، `[a, b]` وقتی a یا b تغییر کند. تابع cleanup قبل از اجرای بعدی effect و هنگام unmount اجرا می‌شود. در StrictMode حالت development، React عمداً mount → unmount → mount می‌کند تا cleanup‌های ناقص را آشکار کند.

```js
useEffect(() => {
  const controller = new AbortController();
  setStatus("loading");
  fetch(`/api/users/${id}`, { signal: controller.signal })
    .then((r) => r.json())
    .then((data) => { setUser(data); setStatus("success"); })
    .catch((e) => { if (e.name !== "AbortError") setStatus("error"); });
  return () => controller.abort();   // prevents race when id changes quickly
}, [id]);
```

دام‌ها: وابستگی جاافتاده (stale closure)، object یا تابع ساخته‌شده در هر رندر در لیست وابستگی (حلقه‌ی بی‌نهایت)، استفاده از effect برای محاسبه‌ی داده‌ی مشتق (باید در خود رندر یا با useMemo محاسبه شود)، و همگام کردن state با props. «You might not need an effect» را بخوانید.

:::

:::question{id="g4-44" n="44" level="mid"}
#### فرق `useEffect` و `useLayoutEffect`؟

useLayoutEffect همگام بعد از تغییرات DOM و **قبل از paint** اجرا می‌شود؛ برای اندازه‌گیری DOM و تنظیم موقعیت (tooltip، popover) بدون چشمک زدن. چون paint را مسدود می‌کند فقط وقتی لازم است استفاده کنید. در SSR اجرا نمی‌شود.

:::

:::question{id="g4-45" n="45" level="mid"}
#### `useMemo`، `useCallback` و `React.memo`؟ کی استفاده نکنیم؟

`useMemo(fn, deps)` نتیجه‌ی محاسبه را کش می‌کند؛ `useCallback(fn, deps)` خود تابع را (معادل `useMemo(() => fn, deps)`)؛ `React.memo(Component)` رندر دوباره را وقتی props به‌صورت سطحی برابرند رد می‌کند. useCallback به‌تنهایی کاری نمی‌کند؛ ارزشش وقتی است که تابع به یک کامپوننت memo‌شده یا وابستگی یک effect داده شود. خود memoization هزینه دارد (مقایسه و حافظه)؛ اول با React Profiler اندازه بگیرید. React Compiler (از React 19) بخش زیادی از این کار را خودکار انجام می‌دهد.

:::

:::question{id="g4-46" n="46" level="basic"}
#### `useRef` چه کاربردهایی دارد؟ فرقش با state؟

ref یک ظرف ثابت `{ current }` است که بین رندرها باقی می‌ماند و تغییرش re-render ایجاد نمی‌کند. کاربردها: دسترسی به گره‌ی DOM (فوکوس، اندازه‌گیری، اسکرول)، نگه داشتن id تایمر یا AbortController، نگه داشتن مقدار قبلی، و نگه داشتن آخرین نسخه‌ی callback برای جلوگیری از stale closure. هر چیزی که در UI نمایش داده می‌شود باید state باشد نه ref.

:::

:::question{id="g4-47" n="47" level="mid"}
#### قوانین Hook‌ها چیست و چرا؟ یک custom hook بنویسید.

(۱) فقط در سطح بالای کامپوننت یا hook دیگر فراخوانی شوند — نه داخل شرط، حلقه یا callback؛ (۲) فقط در کامپوننت‌های تابعی یا custom hook‌ها. دلیل: React state هر hook را بر اساس **ترتیب فراخوانی** در هر رندر نگه

می‌دارد.

```js
function useDebouncedValue(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}
function useLocalStorage(key, initial) {
  const [value, setValue] = useState(() => {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : initial;}
    catch { return initial; }
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  }, [key, value]);
  return [value, setValue];
}
```

:::

:::question{id="g4-48" n="48" level="mid"}
#### state به‌روزرسانی batch می‌شود؟ updater function چه زمانی لازم است؟

از React 18 همه‌ی به‌روزرسانی‌ها (حتی داخل setTimeout و Promise) به‌طور خودکار batch می‌شوند و یک رندر انجام می‌شود. state در همان رندر عوض نمی‌شود (snapshot است)؛ پس وقتی state جدید به قبلی وابسته است از شکل تابعی استفاده کنید:

```js
setCount(count + 1); setCount(count + 1);   // +1 only (same snapshot)
setCount(c => c + 1); setCount(c => c + 1); // +2
```

:::

:::question{id="g4-49" n="49" level="basic"}
#### Controlled و Uncontrolled component؟

در controlled، مقدار input از state می‌آید و با onChange به‌روز می‌شود (React منبع حقیقت است؛ برای اعتبارسنجی لحظه‌ای و فرمت کردن). در uncontrolled، DOM مقدار را نگه می‌دارد و با ref یا FormData خوانده می‌شود (`defaultValue`)؛ کد کمتر و رندر کمتر، و در React 19 با form actions رایج‌تر شده. کتابخانه‌هایی مثل React Hook Form برای کارایی از رویکرد uncontrolled استفاده می‌کنند.

:::

:::question{id="g4-50" n="50" level="mid"}
#### Context چه زمانی مناسب است و مشکل کارایی‌اش چیست؟

Context برای داده‌ای است که در عمق زیادی لازم است و کم تغییر می‌کند: تم، زبان و جهت (RTL)، کاربر واردشده. مشکل: هر تغییر value همه‌ی مصرف‌کننده‌ها را re-render می‌کند؛ اگر value یک object جدید در هر رندر باشد، حتی بی‌دلیل. راه‌حل‌ها: memo کردن value، جدا کردن context‌ها (state و dispatch جدا)، یا استفاده از store خارجی با selector (Zustand، Redux) برای state‌های پرتغییر. Context جایگزین state management نیست بلکه ابزار انتقال است.

:::

:::question{id="g4-51" n="51" level="basic"}
#### Prop drilling چیست و چه راه‌حل‌هایی دارد؟

پاس دادن props از چند لایه کامپوننتی که خودشان به آن نیاز ندارند. راه‌حل‌ها به ترتیب سادگی: **composition** (پاس دادن کامپوننت به عنوان children یا prop تا لایه‌های میانی حذف شوند)، Context، و store سراسری. اول composition را امتحان کنید.

:::

:::question{id="g4-52" n="52" level="mid" companies="دیجی‌کالا"}
#### مدیریت state: Redux، Zustand، React Query — هر کدام برای چه؟

- **state محلی** (useState/useReducer) برای UI یک کامپوننت.

- **Server state** (داده‌ی آمده از API) با React Query/TanStack Query یا SWR: کش، dedupe، refetch در پس‌زمینه، invalidation، retry، صفحه‌بندی و optimistic update. بیشتر «state سراسری» اپ‌ها در واقع server state است.

- **Client state سراسری** (سبد خرید، تنظیمات، فیلترهای پیچیده): Redux Toolkit برای اپ‌های بزرگ با devtools، middleware و الگوی قابل پیش‌بینی؛ Zustand یا Jotai برای سادگی و boilerplate کمتر.

- **URL state** برای فیلتر، صفحه و تب تا قابل اشتراک و bookmark باشد (Atlassian «تب با state در URL» را می‌پرسد).

:::

:::question{id="g4-53" n="53" level="mid"}
#### Redux چطور کار می‌کند؟

یک store واحد؛ state فقط با dispatch کردن action تغییر می‌کند؛ reducer‌ها توابع خالص `(state, action) =>` `newState` هستند و state را immutable به‌روز می‌کنند؛ کامپوننت‌ها با `useSelector` بخشی از state را می‌خوانند و فقط وقتی همان بخش تغییر کند رندر می‌شوند. middleware‌ها (thunk، saga) برای side effect. Redux Toolkit با `createSlice` و Immer boilerplate را کم می‌کند و RTK Query برای داده‌ی سرور است.

```js
function createStore(reducer, initialState) {
  let state = initialState;
  const listeners = new Set();
  return {
    getState: () => state,
    dispatch(action) { state = reducer(state, action); listeners.forEach((l) => l()); }, subscribe(l) { listeners.add(l); return () => listeners.delete(l); },
  };
}
```

:::

:::question{id="g4-54" n="54" level="mid"}
#### Error Boundary چیست؟

کامپوننتی (فعلاً فقط کلاسی، با `getDerivedStateFromError` و `componentDidCatch`) که خطاهای رندر در زیردرختش را می‌گیرد و UI جایگزین نشان می‌دهد تا کل اپ سفید نشود. خطاهای event handler، کد ناهمگام و SSR را نمی‌گیرد (آن‌ها را با try/catch مدیریت کنید). در عمل از کتابخانه‌ی `react-error-boundary` و چند boundary در سطوح مختلف (صفحه، ویجت) استفاده می‌شود.

:::

:::question{id="g4-55" n="55" level="mid"}
#### Suspense، lazy و code splitting؟

`React.lazy(() => import("./Page"))` کامپوننت را در یک chunk جدا بارگذاری می‌کند و `<Suspense` `fallback>` تا آماده شدن آن fallback نشان می‌دهد. بهترین نقطه‌ها برای split: route‌ها، مودال‌ها و ویجت‌های سنگین (ویرایشگر، نمودار). Suspense برای داده هم با فریم‌ورک‌ها (Next.js، React Query) و hook جدید `use` در 19 React کار می‌کند.

:::

:::question{id="g4-56" n="56" level="senior"}
#### `useTransition` و `useDeferredValue` چه مشکلی را حل می‌کنند؟

هر دو به React اجازه می‌دهند یک به‌روزرسانی را «غیرفوری» علامت بزند تا تعامل فوری (تایپ) مسدود نشود. `startTransition(() => setFilter(q))` به آپدیت اولویت پایین‌تری می‌دهد. خود callback فوری اجرا می‌شود. برای `isPending` از `useTransition` استفاده کنید. `useDeferredValue(value)` نسخه‌ای از مقدار برمی‌گرداند که با تأخیر به‌روز می‌شود؛ برای وقتی که کنترلی روی setState ندارید. این‌ها جایگزین debounce نیستند: debounce کار را کم می‌کند، transition اولویت می‌دهد.

:::

:::question{id="g4-57" n="57" level="senior"}
#### CSR، SSR، SSG، ISR و Server Components؟

- **CSR:** HTML خالی و رندر کامل در مرورگر؛ ساده ولی LCP و SEO ضعیف‌تر.

- **SSR:** HTML در هر درخواست روی سرور ساخته می‌شود و بعد **hydration** رخ می‌دهد (اتصال event handler‌ها)؛ محتوای سریع‌تر و SEO بهتر، ولی هزینه‌ی سرور و TTFB.

- **SSG:** HTML در زمان build؛ سریع‌ترین و قابل کش در CDN، برای محتوای ثابت.

- **ISR:** SSG با بازسازی دوره‌ای یا on-demand.

- **React Server Components:** کامپوننت‌هایی که فقط روی سرور اجرا می‌شوند، مستقیم به دیتابیس یا API دسترسی دارند و کدشان به bundle کلاینت نمی‌رود؛ کامپوننت‌های تعاملی با `"use client"` مشخص می‌شوند. streaming با Suspense امکان ارسال تدریجی HTML را می‌دهد.

Hydration mismatch وقتی رخ می‌دهد که HTML سرور با رندر اول کلاینت فرق کند (مثلاً استفاده از `Date.now()`، `window` یا localStorage در رندر).

:::

:::question{id="g4-58" n="58" level="mid"}
#### Portal چیست و چه زمانی لازم است؟

`createPortal(children, domNode)` فرزندان را در یک گره‌ی DOM دیگر (مثلاً انتهای body) رندر می‌کند، در حالی که در درخت React همان‌جا می‌مانند (context و bubbling رویدادهای React حفظ می‌شود). برای مودال، tooltip و dropdown لازم است تا از `overflow: hidden` و stacking context والد فرار کنند.

:::

:::question{id="g4-59" n="59" level="mid"}
#### Higher-Order Component، Render Props و Custom Hook؟

سه الگو برای استفاده‌ی مجدد منطق. HOC تابعی است که کامپوننت می‌گیرد و کامپوننت جدید برمی‌گرداند (`withAuth(Page)`)؛ render props یعنی پاس دادن تابعی که UI را رندر می‌کند. هر دو باعث «wrapper hell» و ابهام در منشأ props می‌شوند؛ custom hook‌ها امروز راه ترجیحی برای منطق‌اند، و HOC هنوز برای تزریق رفتار به کامپوننت‌ها (مثلاً در کتابخانه‌ها) کاربرد دارد.

:::

:::question{id="g4-60" n="60" level="basic"}
#### فرق رندر کردن `{cond && <X />}` و دام عدد صفر؟

اگر `cond` برابر `0` باشد، React عدد 0 را رندر می‌کند (چون عدد رندرشدنی است). از `{items.length > 0 &&...}` یا ternary استفاده کنید. `false`، `null` و `undefined` چیزی رندر نمی‌کنند.

:::

:::question{id="g4-61" n="61" level="senior"}
#### چطور یک اپ React کند را بهینه می‌کنید؟

1. **اندازه بگیرید:** React DevTools Profiler (کدام کامپوننت، چند بار، چرا)، تب Performance، Lighthouse و Web Vitals واقعی.

2. **رندرهای اضافه:** state را به پایین‌ترین جای ممکن ببرید (colocation)، context‌ها را جدا کنید، memo/useMemo/useCallback هدفمند، selector در store.

3. **لیست‌های بلند:** virtualization (react-window، TanStack Virtual)، صفحه‌بندی.

4. **کار سنگین:** useTransition/useDeferredValue، Web Worker برای محاسبه.

5. **bundle:** code splitting، tree-shaking، حذف کتابخانه‌های سنگین (moment ← date-fns/dayjs)، تحلیل با bundle analyzer.

6. **شبکه و رسانه:** کش داده، prefetch، بهینه‌سازی تصویر، SSR/streaming برای LCP.

:::

:::question{id="g4-62" n="62" level="basic"}
#### کامپوننت‌های کلاسی: lifecycle‌ها و معادل‌های hook؟

← `shouldComponentUpdate`:Mount: `constructor` ← `render` ← `componentDidMount`. Update Unmount. `componentDidUpdate` ← `getSnapshotBeforeUpdate` ← `render`: `componentWillUnmount`. معادل‌ها: didMount/didUpdate/willUnmount ≈ useEffect با وابستگی و cleanup؛ shouldComponentUpdate ≈ React.memo؛ getDerivedStateFromError فقط کلاسی است.

:::

## ۴.۴ HTML، CSS و دسترس‌پذیری

:::question{id="g4-63" n="63" level="basic" companies="Amazon، اسنپ"}
#### HTML معنایی چیست و چرا مهم است؟

استفاده از تگ متناسب با معنا: `header`، `nav`، `main`، `article`، `section`، `aside`، `footer`، `button` به جای `div` قابل کلیک، `label` برای input، سلسله‌مراتب درست `h1`– `h6`. مزایا: دسترس‌پذیری (screen reader و ناوبری با landmark)، رفتار پیش‌فرض رایگان (فوکوس و Enter/Space روی button)، SEO و نگهداری آسان‌تر. قانون اول ARIA: اگر عنصر بومی هست، از ARIA استفاده نکنید.

:::

:::question{id="g4-64" n="64" level="basic"}
#### Box model و `box-sizing`؟

هر جعبه از content، padding، border و margin تشکیل شده. با `content-box` (پیش‌فرض) عرض فقط محتوا است و padding و border به آن اضافه می‌شوند؛ با `border-box` عرض شامل padding و border است — به همین دلیل اکثر پروژه‌ها `*, *::before, *::after { box-sizing: border-box }` می‌گذارند. margin عمودی بین بلوک‌های مجاور collapse می‌شود (در flex و grid نه).

:::

:::question{id="g4-65" n="65" level="basic"}
#### Specificity و Cascade را توضیح دهید.

ترتیب تصمیم‌گیری: منشأ و اهمیت (`!important`، user agent، author)، **cascade layers** (`@layer`)، specificity، و در نهایت ترتیب در کد. specificity به شکل سه‌تایی (id، class/attribute/pseudo-class، element/pseudo-element) محاسبه می‌شود: `#nav.item a` = (1,1,1). استایل inline بالاتر از همه است (به‌جز important). `:where()` specificity صفر دارد و `:is()`/ `:not()` specificity بالاترین آرگومانشان را می‌گیرند.

:::

:::question{id="g4-66" n="66" level="basic"}
#### Flexbox یا Grid؟

Flexbox **یک‌بعدی** است (سطر یا ستون) و برای چیدمان محتوامحور مناسب است: نوار ناوبری، تراز آیکن و متن، توزیع فضا. Grid **دوبعدی** است و برای چیدمان صفحه و کارت‌ها با سطر و ستون هم‌زمان. ترکیب هر دو رایج است. نمونه‌ی گرید واکنش‌گرا بدون media query:

```css
.cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 16px; }
.center { display: grid; place-items: center; }          /* center anything */
.row { display: flex; align-items: center; gap: 8px; }
.row .spacer { margin-inline-start: auto; }              /* push to the end, RTL-safe */
```

:::

:::question{id="g4-67" n="67" level="mid"}
#### انواع `position` و stacking context؟

`static` (پیش‌فرض)، `relative` (نسبت به جای خودش و مرجع فرزندان absolute)، `absolute` (نسبت به نزدیک‌ترین والد positioned، خارج از جریان)، `fixed` (نسبت به viewport — مگر والدی transform داشته باشد)، `sticky` (تا رسیدن به آستانه relative و بعد چسبنده؛ با overflow والد خراب می‌شود). **Stacking context** با -z index روی عنصر positioned، opacity کمتر از ۱، transform، filter و… ساخته می‌شود و z-index فقط داخل همان context مقایسه می‌شود — دلیل رایج «z-index کار نمی‌کند».

:::

:::question{id="g4-68" n="68" level="basic"}
#### چطور یک عنصر را وسط‌چین کنیم؟

افقی برای بلوک: `margin-inline: auto` با عرض مشخص. هر دو محور: `display: grid; place-items:` `center` یا flex با `justify-content` و `align-items: center`. برای absolute: `inset: 0; margin:` `auto` با ابعاد مشخص، یا `top: 50%; left: 50%; transform: translate(-50%, -50%)`.

:::

:::question{id="g4-69" n="69" level="basic"}
#### واحدهای CSS: `px`، `em`، `rem`، `%`، `vh/dvh`، `ch`؟

`rem` نسبت به font-size ریشه (برای مقیاس‌پذیری و احترام به تنظیمات کاربر)، `em` نسبت به font-size خود عنصر (برای padding وابسته به متن؛ مراقب ترکیب تودرتو)، `%` نسبت به والد، `vh` ارتفاع viewport (در موبایل با نوار آدرس مشکل دارد؛ `dvh`/ `svh` راه‌حل‌اند)، `ch` عرض کاراکتر صفر (برای عرض خوانا مثل `max-width: 65ch`). `clamp(1rem, 2.5vw, 2rem)` برای تایپوگرافی سیال.

:::

:::question{id="g4-70" n="70" level="mid"}
#### طراحی واکنش‌گرا: media query، container query و mobile-first؟

mobile-first یعنی استایل پایه برای موبایل و افزودن با `@media (min-width: …)`. **Container query** (`container-type: inline-size` و `@container`) کامپوننت را بر اساس اندازه‌ی ظرفش واکنش‌گرا می‌کند نه viewport — برای کامپوننت‌های قابل استفاده‌ی مجدد عالی است. تصاویر واکنش‌گرا با `srcset`، `sizes` و `<picture>`. همچنین `prefers-reduced-motion` و `prefers-color-scheme`.

:::

:::question{id="g4-71" n="71" level="mid"}
#### RTL را در CSS چطور مدیریت می‌کنید؟

`dir="rtl"` روی html (نه فقط CSS `direction`)؛ استفاده از **logical properties**: `margin-inline-start` به جای `margin-left`، `padding-inline`، `inset-inline-end`، `text-align: start`؛ flex و grid خودشان با جهت هماهنگ می‌شوند. آیکن‌های جهت‌دار (فلش، «بعدی») باید آینه شوند (`:dir(rtl)` با `transform:` `scaleX(-1)`)؛ ولی لوگو، نمودار زمانی و کد نه. برای متن مخلوط فارسی و انگلیسی از `<bdi>` یا `unicode-bidi:` `isolate` استفاده کنید. فونت و ارقام فارسی را هم در نظر بگیرید (`Intl.NumberFormat("fa-IR")`).

:::

:::question{id="g4-72" n="72" level="basic" companies="Zalando"}
#### کامپوننت loading با سه نقطه بسازید.

```html
<span class="dots" role="status" aria-label="Loading"><i></i><i></i><i></i></span>
.dots { display: inline-flex; gap: 6px; }
.dots i { width: 8px; height: 8px; border-radius: 50%; background: currentColor;
          animation: bounce 1s infinite ease-in-out; }
.dots i:nth-child(2) { animation-delay: .15s; }
.dots i:nth-child(3) { animation-delay: .3s; }
@keyframes bounce { 0%, 80%, 100% { opacity: .3; transform: translateY(0); }
                    40% { opacity: 1; transform: translateY(-6px); } }
@media (prefers-reduced-motion: reduce) { .dots i { animation: none; } }
```

نکات امتیازآور: `role="status"` برای اعلام به screen reader، استفاده از `transform` و `opacity` (فقط composite، بدون layout)، و احترام به reduced motion.

:::

:::question{id="g4-73" n="73" level="mid"}
#### انیمیشن روان: چه property‌هایی ارزان‌اند؟

مراحل رندر: Style ← Layout ← Paint ← Composite. تغییر `width`، `top`، `margin` باعث layout (reflow) می‌شود و گران است؛ `color` و `background` باعث repaint؛ `transform` و `opacity` فقط composite و روی GPU. برای انیمیشن JS از `requestAnimationFrame` یا Web Animations API استفاده کنید. از خواندن و نوشتن یک‌درمیان DOM (`offsetHeight` بعد از تغییر استایل در حلقه) که باعث layout thrashing می‌شود پرهیز کنید. `will-change` را با احتیاط و موقت به کار ببرید.

:::

:::question{id="g4-74" n="74" level="basic"}
#### Pseudo-class و pseudo-element؟ چند مثال مفید.

pseudo-class حالت را انتخاب می‌کند (`:hover`، `:focus-visible`، `:nth-child()`، `:has()`، `:not()`، `:checked`، `:disabled`)؛ pseudo-element بخشی از عنصر را (`::before`، `::after`، `::placeholder`، `::marker`، `::selection`). `:has()` «انتخابگر والد» است: `.card:has(img)`. برای فوکوس، `:focus-` `visible` حلقه را فقط برای کیبورد نشان می‌دهد؛ هرگز outline را بدون جایگزین حذف نکنید.

:::

:::question{id="g4-75" n="75" level="mid" companies="Amazon، Airbnb، Shopify"}
#### دسترس‌پذیری (a11y): مهم‌ترین موارد چیست؟

- HTML معنایی و landmark‌ها؛ همه‌ی کنترل‌ها با کیبورد قابل دسترس (Tab، Enter، Space، Esc، فلش‌ها) و ترتیب فوکوس منطقی.

- هر input یک `label`؛ پیام خطای فرم با `aria-describedby` و `aria-invalid`.

- `alt` معنادار برای تصویر (و `alt=""` برای تزئینی).

- کنتراست رنگ حداقل 4.5:1 برای متن معمولی (WCAG AA)؛ رنگ تنها حامل معنا نباشد.

- مدیریت فوکوس در مودال (trap و برگرداندن فوکوس) و در تغییر route در SPA.

- محتوای پویا با `aria-live`؛ وضعیت‌ها با `aria-expanded`، `aria-selected`، `aria-pressed`.

- تست: کیبورد، screen reader (NVDA، VoiceOver)، axe و Lighthouse.

:::

:::question{id="g4-76" n="76" level="mid"}
#### `display: none`، `visibility: hidden`، `opacity: 0` و کلاس visually-hidden؟

`display: none` از layout و درخت دسترس‌پذیری حذف می‌کند؛ `visibility: hidden` فضا را نگه می‌دارد ولی نامرئی و غیرقابل فوکوس است؛ `opacity: 0` فضا را نگه می‌دارد و هنوز قابل کلیک و فوکوس است. برای متنی که فقط screen reader بخواند از کلاس visually-hidden (ابعاد ۱px، `clip-path: inset(50%)`، overflow hidden) استفاده می‌شود. `hidden` و `aria-hidden="true"` هم ابزارهای مرتبط‌اند.

:::

:::question{id="g4-77" n="77" level="basic"}
#### `defer` و `async` در تگ script؟

script معمولی پارس HTML را متوقف می‌کند تا دانلود و اجرا شود. `async` موازی دانلود و به محض آماده شدن اجرا می‌کند (ترتیب تضمین نیست؛ برای اسکریپت‌های مستقل مثل analytics). `defer` موازی دانلود و بعد از پارس کامل، به ترتیب و قبل از `DOMContentLoaded` اجرا می‌کند. `type="module"` به‌طور پیش‌فرض defer است.

:::

:::question{id="g4-78" n="78" level="mid"}
#### CSS-in-JS، CSS Modules یا Tailwind؟

CSS Modules: کلاس‌های محلی و بدون هزینه‌ی زمان اجرا. CSS-in-JS با،runtime (styled-components Emotion): استایل پویا و هم‌مکانی، ولی هزینه‌ی اجرا و ناسازگاری با Server Components؛ نسخه‌های zero-runtime

)vanilla-extract، StyleX، Linaria(این مشکل را ندارند. Tailwind: utility-first، سرعت توسعه و یکدستی design token، bundle کوچک با حذف کلاس‌های بلااستفاده؛ نقدش خوانایی markup است. جواب خوب، بده‌بستان‌ها و نیاز تیم را می‌گوید نه تعصب.

:::

## ۴.۵ مرورگر، شبکه و امنیت

:::question{id="g4-79" n="79" level="mid" companies="تپسی (مبانی مهندسی اینترنت)"}
#### وقتی آدرسی را در مرورگر وارد می‌کنید چه اتفاقی می‌افتد؟

1. **DNS:** نام دامنه به IP تبدیل می‌شود (کش مرورگر، سیستم‌عامل، resolver).

2. **اتصال:** TCP handshake و TLS handshake برای HTTPS (در 3/HTTP با QUIC روی UDP، سریع‌تر).

3. **درخواست HTTP** و دریافت پاسخ (ممکن است از CDN یا کش بیاید؛ redirect‌ها).

4. **پارس HTML** و ساخت DOM؛ CSS به CSSOM تبدیل می‌شود؛ script‌های همگام پارس را متوقف می‌کنند.

5. **Render tree** (DOM + CSSOM، بدون عناصر display:none) ← **Layout** (محاسبه‌ی هندسه) ← ← **Paint** **Composite** (لایه‌ها روی GPU).

6. اجرای JS، بارگذاری منابع دیگر، رویدادهای `DOMContentLoaded` و `load`.

به این زنجیره Critical Rendering Path می‌گویند؛ بهینه‌سازی‌اش یعنی کم کردن منابع مسدودکننده (CSS بحرانی inline، defer برای JS، preload فونت و تصویر LCP).

:::

:::question{id="g4-80" n="80" level="mid" companies="اسنپ، Trendyol"}
#### CORS چیست؟ preflight و متد OPTIONS کی ارسال می‌شود؟

Same-Origin Policy اجازه نمی‌دهد اسکریپت پاسخ درخواست به origin دیگر (پروتکل + دامنه + پورت متفاوت) را بخواند. CORS سازوکاری است که سرور با هدرها اعلام می‌کند چه origin‌هایی مجازند: `Access-Control-Allow-` `Origin`، `-Methods`، `-Headers`، `-Credentials`.

**Preflight:** برای درخواست‌های «غیرساده» — متد غیر از GET/HEAD/POST، هدر سفارشی (مثل `Authorization`)، یا Content-Type غیر از form/text (مثل `application/json`) — مرورگر اول یک درخواست `OPTIONS` می‌فرستد و فقط در صورت تأیید درخواست اصلی را ارسال می‌کند. `Access-Control-Max-Age` نتیجه‌ی preflight را کش می‌کند. با credentials، مقدار Allow-Origin نمی‌تواند `*` باشد. CORS را سرور حل می‌کند؛ در development با proxy دور زده می‌شود. CORS ابزار امنیتی سرور در برابر درخواست نیست؛ از خواندن پاسخ در مرورگر جلوگیری می‌کند.

:::

:::question{id="g4-81" n="81" level="mid" companies="Trendyol"}
#### کوکی‌ها چطور کار می‌کنند؟ attribute‌های مهم؟

سرور با هدر `Set-Cookie` کوکی را تنظیم می‌کند و مرورگر در درخواست‌های بعدی به همان دامنه آن را در هدر `Cookie` می‌فرستد. attribute‌ها:

- `HttpOnly`: از JS قابل دسترسی نیست (در برابر سرقت با XSS).

- `Secure`: فقط روی HTTPS.

- `SameSite=Strict|Lax|None`: کنترل ارسال در درخواست‌های cross-site (دفاع اصلی در برابر CSRF؛ پیش‌فرض مرورگرها Lax است؛ None نیاز به Secure دارد).

- `Domain`، `Path`، `Expires/Max-Age` (بدون آن، کوکی session است).

حجم حدود ۴KB و با هر درخواست ارسال می‌شوند، پس برای ذخیره‌ی داده‌ی حجیم مناسب نیستند.

:::

:::question{id="g4-82" n="82" level="basic"}
#### localStorage، sessionStorage، IndexedDB و کوکی؟

| ویژگی | Cookie | localStorage | sessionStorage | IndexedDB |
|---|---|---|---|---|
| ظرفیت | ۴KB~ | ~۵–۱۰MB | ۵MB~ | زیاد (بخشی از دیسک) |
| عمر | تا انقضا | دائمی | تا بستن تب | دائمی |
| ارسال به سرور | خودکار | خیر | خیر | خیر |
| API | رشته | همگام، رشته | همگام، رشته | ناهمگام، object و Blob |

localStorage همگام است و thread اصلی را مسدود می‌کند؛ برای داده‌ی حجیم یا آفلاین از IndexedDB استفاده کنید. هیچ‌کدام از storage‌های قابل دسترس با JS برای توکن حساس امن نیستند.

:::

:::question{id="g4-83" n="83" level="senior"}
#### توکن احراز هویت (JWT) را کجا نگه داریم؟

localStorage در برابر XSS آسیب‌پذیر است (هر اسکریپت تزریق‌شده توکن را می‌خواند). الگوی رایج امن‌تر: access token کوتاه‌عمر در حافظه (متغیر JS)، refresh token در کوکی `HttpOnly; Secure; SameSite`، و endpoint برای گرفتن access token جدید؛ به‌علاوه‌ی دفاع CSRF برای endpoint‌های مبتنی بر کوکی. در هر حال، دفاع اصلی جلوگیری از XSS است، چون XSS می‌تواند از طرف کاربر درخواست بزند حتی اگر توکن را نخواند.

:::

:::question{id="g4-84" n="84" level="mid"}
#### XSS چیست و چطور جلویش را بگیریم؟

تزریق اسکریپت مخرب در صفحه که در مرورگر قربانی با دسترسی‌های او اجرا می‌شود. انواع: Stored (در دیتابیس)، Reflected (از URL)، DOM-based (کد کلاینت ورودی را ناامن در DOM می‌گذارد).

- escape خروجی: React به‌طور پیش‌فرض متن را escape می‌کند؛ `dangerouslySetInnerHTML` و `innerHTML` را فقط با HTML پاک‌سازی‌شده (DOMPurify) استفاده کنید.

- مراقب URL‌های `javascript:` در `href`؛ پروتکل را اعتبارسنجی کنید.

- **Content-Security-Policy** برای محدود کردن منابع اسکریپت (nonce/hash، بدون `unsafe-inline`) و Trusted Types.

- کوکی‌های HttpOnly برای کاهش آسیب.

:::

:::question{id="g4-85" n="85" level="mid"}
#### CSRF چیست و دفاع‌ها؟ Clickjacking چطور؟

CSRF: سایت مخرب کاری می‌کند که مرورگر کاربرِ واردشده درخواستی به سایت هدف بفرستد و کوکی‌ها خودکار ضمیمه شوند. دفاع: `SameSite` برای کوکی، توکن CSRF (synchronizer یا double-submit)، بررسی هدر `Origin`، و عدم انجام تغییر با GET. Clickjacking: قرار دادن سایت شما در iframe نامرئی و فریب کاربر به کلیک؛ دفاع با `Content-` `Security-Policy: frame-ancestors 'self'` یا `X-Frame-Options: DENY`.

:::

:::question{id="g4-86" n="86" level="mid" companies="Zalando"}
#### HTTP caching: `Cache-Control`، ETag و cache busting؟

- `Cache-Control: max-age=31536000, immutable` برای asset‌های hash‌دار؛ `no-cache` یعنی ذخیره کن ولی قبل از استفاده با سرور اعتبارسنجی کن؛ `no-store` یعنی اصلاً ذخیره نکن؛ `private`/ `public` برای کش مشترک CDN؛ `stale-while-revalidate`.

- اعتبارسنجی: سرور `ETag` یا `Last-Modified` می‌فرستد، مرورگر بعداً `If-None-Match` می‌فرستد و اگر تغییری نباشد پاسخ `304 Not Modified` بدون بدنه می‌آید.

- **Cache busting:** تغییر نام فایل با hash محتوا (`app.3f9a2c.js`) تا بتوان کش طولانی گذاشت و با هر تغییر، مرورگر فایل جدید را بگیرد؛ خود `index.html` با `no-cache` سرو می‌شود تا همیشه به hash‌های جدید اشاره کند. روش قدیمی‌تر query string (`?v=2`) است که با بعضی proxy‌ها مشکل دارد.

:::

:::question{id="g4-87" n="87" level="mid"}
#### 2/HTTP،1.1/HTTP و 3/HTTP؟

1.1/HTTP: یک درخواست در هر زمان روی هر اتصال (head-of-line blocking)، به همین دلیل مرورگرها چند اتصال باز می‌کردند و bundling و sprite رایج شد. multiplexing:2/HTTP روی یک اتصال، فشرده‌سازی هدر (HPACK)، اولویت‌بندی؛ پس bundle خیلی بزرگ کمتر لازم است. 3/HTTP: روی QUIC/UDP، حذف head-of-line blocking در لایه‌ی TCP، اتصال سریع‌تر و مقاومت بهتر در تغییر شبکه (موبایل).

:::

:::question{id="g4-88" n="88" level="mid"}
#### REST، GraphQL، WebSocket، SSE و long polling؟

REST: منابع و متدهای HTTP، کش آسان، ولی over/under-fetching. GraphQL: یک endpoint، کلاینت دقیق فیلدهای لازم را می‌خواهد، تایپ قوی؛ کش HTTP سخت‌تر و ریسک کوئری سنگین. **WebSocket**: کانال دوطرفه‌ی دائمی (چت، بازی، معامله‌ی لحظه‌ای). **SSE**: یک‌طرفه از سرور، روی HTTP معمولی، reconnect خودکار (نوتیفیکیشن، فید قیمت، استریم پاسخ LLM). **Long polling**: درخواست باز می‌ماند تا داده برسد؛ fallback ساده.

:::

:::question{id="g4-89" n="89" level="basic"}
#### کدهای وضعیت HTTP مهم و idempotency؟

2xx موفق (200، Created، 204 No Content 201)، 3xx redirect (301 دائمی، 302/307 موقت، Not Modified 304)، 4xx خطای کلاینت (400، 401 احراز هویت نشده، 403 دسترسی ندارد، 404، 409 تعارض، 422 اعتبارسنجی، 429 درخواست زیاد)، 5xx خطای سرور (500، 502، 503، 504). GET، PUT و DELETE idempotent هستند (تکرار، نتیجه‌ی یکسان) ولی POST نه؛ برای retry امن پرداخت از Idempotency-Key استفاده می‌شود (Stripe).

:::

:::question{id="g4-90" n="90" level="senior"}
#### Service Worker و PWA؟

Service Worker اسکریپتی جدا از صفحه است که مثل proxy بین اپ و شبکه قرار می‌گیرد: کش منابع برای کار آفلاین (استراتژی‌های cache-first، network-first، stale-while-revalidate)، push notification و background sync. فقط روی HTTPS؛ lifecycle آن install ← activate ← fetch است و به‌روزرسانی‌اش نیاز به مدیریت دقیق دارد (نسخه‌ی قدیمی تا بسته شدن تب‌ها فعال می‌ماند). PWA = Service Worker + Web App Manifest + HTTPS برای نصب‌پذیری.

:::

:::question{id="g4-91" n="91" level="mid"}
#### Web Worker چه زمانی لازم است؟

برای محاسبه‌ی سنگین (پردازش تصویر، پارس فایل بزرگ، رمزنگاری، فیلتر کردن هزاران ردیف) بدون مسدود کردن UI. Worker به DOM دسترسی ندارد و با `postMessage` ارتباط می‌گیرد (داده کپی می‌شود مگر transferable باشد مثل ArrayBuffer). کتابخانه‌ی Comlink ارتباط را ساده می‌کند.

:::

:::question{id="g4-92" n="92" level="mid"}
#### Observer API‌ها: IntersectionObserver، ResizeObserver، MutationObserver؟

**IntersectionObserver**: تشخیص ورود عنصر به viewport بدون listener اسکرول؛ برای lazy load، اسکرول بی‌نهایت، analytics نمایش. **ResizeObserver**: تغییر اندازه‌ی یک عنصر (نه پنجره)؛ برای کامپوننت‌های واکنش‌گرا و نمودار. **MutationObserver**: تغییرات DOM (افزودن گره، تغییر attribute).

:::

## ۴.۶ کارایی (Performance)

:::question{id="g4-93" n="93" level="mid" companies="Google"}
#### Core Web Vitals چیست و چطور بهبودشان می‌دهید؟

- **LCP** (Largest Contentful Paint، هدف ≤ ۲.۵ ثانیه): زمان نمایش بزرگ‌ترین محتوای قابل دیدن. بهبود: TTFB سریع و CDN، SSR، `preload` و `fetchpriority="high"` برای تصویر LCP، عدم lazy load تصویر بالای صفحه، CSS بحرانی، تصاویر بهینه.

- **INP** (Interaction to Next Paint، هدف ≤ ۲۰۰ms، جایگزین FID از ۲۰۲۴): تأخیر پاسخ به تعاملات. بهبود: شکستن task‌های طولانی (بیش از ۵۰ms) با yield، کم کردن JS، useTransition، Web Worker، کم کردن رندرهای اضافه.

- **CLS** (Cumulative Layout Shift، هدف ≤ ۰.۱): پرش‌های غیرمنتظره‌ی چیدمان. بهبود: ابعاد مشخص یا `aspect-` `ratio` برای تصویر و ویدیو و تبلیغ، رزرو فضا برای محتوای پویا، `font-display` مناسب و متریک‌های fallback فونت.

داده‌ی آزمایشگاهی (Lighthouse) را از داده‌ی واقعی کاربران (CrUX، کتابخانه‌ی web-vitals) جدا کنید.

:::

:::question{id="g4-94" n="94" level="mid"}
#### bundle size را چطور کم می‌کنید؟

code splitting بر اساس route و کامپوننت (dynamic import)، tree-shaking (ESM، `sideEffects: false`)، import دقیق به جای کل کتابخانه (`lodash-es/debounce`)، جایگزین سبک (dayjs به جای moment)، حذف polyfill‌های غیرلازم با browserslist، minify و فشرده‌سازی Brotli، و تحلیل با bundle analyzer. بودجه‌ی کارایی (performance budget) در CI.

:::

:::question{id="g4-95" n="95" level="mid"}
#### بهینه‌سازی تصویر و فونت؟

تصویر: فرمت AVIF/WebP، اندازه‌ی مناسب با `srcset` و `sizes`، `loading="lazy"` و `decoding="async"` برای پایین صفحه، ابعاد مشخص، CDN تصویر. فونت: WOFF2، subset (فقط کاراکترهای لازم)، `font-display:` `swap` یا `optional`، `preload` برای فونت اصلی، self-host به جای سرویس خارجی، variable font به جای چند وزن. (برای فونت فارسی مثل Vazirmatn، نسخه‌ی subset و variable حجم را خیلی کم می‌کند.)

:::

:::question{id="g4-96" n="96" level="mid"}
#### Resource hint‌ها: preload، prefetch، preconnect؟

`preconnect`: اتصال (DNS + TCP + TLS) به یک origin مهم را زودتر برقرار کن. `dns-prefetch`: فقط DNS. `preload`: این منبع را برای همین صفحه با اولویت بالا بگیر (فونت، تصویر LCP). `prefetch`: این منبع احتمالاً برای ناوبری بعدی لازم است، با اولویت پایین بگیر. `modulepreload` برای ماژول‌های JS. preload زیاد اولویت‌ها را خراب می‌کند.

:::

:::question{id="g4-97" n="97" level="mid"}
#### Virtualization (windowing) چیست؟

فقط آیتم‌هایی که در viewport (به‌علاوه‌ی کمی بافر) هستند رندر می‌شوند و بقیه با یک فضای خالی با ارتفاع کل شبیه‌سازی می‌شوند؛ تعداد گره‌های DOM ثابت می‌ماند. چالش‌ها: ارتفاع متغیر آیتم‌ها (اندازه‌گیری و کش)، حفظ موقعیت اسکرول، جست‌وجوی Ctrl+F مرورگر، و دسترس‌پذیری. کتابخانه‌ها: TanStack Virtual، react-window. پیاده‌سازی ساده‌ی ارتفاع ثابت در بخش ۶.

:::

## ۴.۷ تست، ابزار و فرایند

:::question{id="g4-98" n="98" level="mid"}
#### انواع تست در فرانت‌اند و هرم/جام تست؟

**Unit** (توابع خالص و hook‌ها؛ Vitest/Jest)، **Integration/Component** (کامپوننت با فرزندانش؛ React Testing Library)، **E2E** (جریان کامل در مرورگر واقعی؛ Playwright، Cypress)، به‌علاوه‌ی تست بصری و تست دسترس‌پذیری. «Testing Trophy» بیشترین سرمایه‌گذاری را روی integration پیشنهاد می‌کند چون بهترین نسبت اطمینان به هزینه را دارد. TypeScript و ESLint لایه‌ی static هستند.

:::

:::question{id="g4-99" n="99" level="mid"}
#### فلسفه‌ی React Testing Library چیست؟ یک تست بنویسید.

تست را شبیه استفاده‌ی کاربر بنویسید، نه جزئیات پیاده‌سازی: عناصر را با نقش و متن (`getByRole`، `getByLabelText`) پیدا کنید نه کلاس یا state داخلی؛ با `user-event` تعامل کنید؛ برای ناهمگام از `findBy` استفاده کنید. شبکه را با MSW در سطح شبکه mock کنید.

```jsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
test("adds a todo", async () => {
  const user = userEvent.setup();
  render(<TodoApp />);
  await user.type(screen.getByLabelText(/new todo/i), "Buy milk");
  await user.click(screen.getByRole("button", { name: /add/i }));
  expect(screen.getByRole("listitem")).toHaveTextContent("Buy milk");
});
```

:::

:::question{id="g4-100" n="100" level="mid"}
#### Bundler چه کار می‌کند؟ Vite و webpack؟

bundler گراف وابستگی ماژول‌ها را می‌سازد، کد را transform (TS، JSX، CSS) و بهینه (minify، tree-shake، split) می‌کند و فایل‌های قابل سرو تولید می‌کند. webpack بسیار قابل تنظیم و قدیمی‌تر است. Vite در development کد برنامه را به شکل ESM سرو می‌کند. در Vite 8، Rolldown هم وابستگی‌ها را پیش‌باندل می‌کند و هم خروجی production را می‌سازد. در نسل قبلی این دو کار به‌ترتیب با esbuild و Rollup انجام می‌شد. source map برای دیباگ کد اصلی در production.

:::

:::question{id="g4-101" n="101" level="mid" companies="Booking.com"}
#### A/B تست در فرانت‌اند چطور انجام می‌شود؟

کاربران به‌صورت تصادفی و پایدار (بر اساس user id یا کوکی) به گروه‌های کنترل و آزمایش تقسیم می‌شوند و متریک هدف (نرخ تبدیل، کلیک) مقایسه می‌شود. نکات فنی: تخصیص سمت سرور یا edge برای جلوگیری از چشمک زدن (flicker) و CLS؛ feature flag برای فعال/غیرفعال کردن؛ ثبت دقیق exposure؛ حجم نمونه و معناداری آماری قبل از نتیجه‌گیری؛ اثر روی کارایی؛ پاک کردن کد آزمایش‌های تمام‌شده. سوال «مهم‌ترین متریک شرکت ما چیست» در Booking.com به همین فرهنگ آزمایش‌محور برمی‌گردد.

:::

:::question{id="g4-102" n="102" level="mid" companies="GitLab"}
#### Code review خوب چه ویژگی‌ای دارد؟ (برای دور MR review)

به ترتیب اهمیت: درستی و باگ‌ها (موارد مرزی، null، race، مدیریت خطا)، امنیت (XSS، داده‌ی حساس)، طراحی و خوانایی (نام‌گذاری، مسئولیت واحد، تکرار)، کارایی (رندر اضافه، حلقه‌ی تودرتو)، دسترس‌پذیری، تست و پوشش، سازگاری

با استانداردهای تیم. لحن: سوالی و محترمانه («اگر X خالی باشد چه می‌شود؟»)، تفکیک موارد مسدودکننده از nit، و پیشنهاد کد مشخص. در مصاحبه بلند فکر کنید و اولویت‌بندی کنید؛ لیست کردن ده‌ها nit نمره نمی‌آورد.

:::

:::question{id="g4-103" n="103" level="senior"}
#### Micro-frontend چیست و کی ارزش دارد؟

تقسیم یک اپ فرانت‌اند به بخش‌هایی که تیم‌های مستقل جداگانه توسعه و deploy می‌کنند (با Module Federation، iframe، Web Components یا ترکیب در زمان build/edge). مزایا: استقلال تیم‌ها و deploy، مهاجرت تدریجی از legacy. هزینه‌ها: تکرار وابستگی‌ها و bundle بزرگ‌تر، یکدستی UI سخت‌تر، پیچیدگی ارتباط و routing و تست. برای سازمان‌های بزرگ با چندین تیم مستقل معنا دارد، نه برای یک تیم ۵ نفره.

:::
