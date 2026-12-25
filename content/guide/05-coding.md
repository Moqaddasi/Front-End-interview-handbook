---
title: "سوال‌های پیاده‌سازی (JavaScript Coding)"
order: 5
part: 5
description: "توابع و ابزارهایی که در مصاحبه‌ها از شما می‌خواهند از صفر بنویسید، با کد کامل، نکته‌های امتیازآور و follow-up‌های رایج."
---

:::note
#### روند پیشنهادی برای هر سوال کدنویسی

۱) امضای تابع و نمونه‌ی ورودی/خروجی را تکرار کنید. ۲) موارد مرزی را بپرسید (آرایه‌ی خالی، this، خطا، ورودی غیرمعتبر). ۳) راه‌حل ساده‌ی درست را بنویسید. ۴) با یک مثال دستی trace کنید. ۵) پیچیدگی زمان و حافظه را بگویید. ۶) بهبود و follow-up.

:::

## ۵.۱ تایمر و کنترل اجرا

:::question{id="g5-c1" n="C1" level="mid" companies="Google، Airbnb، Uber، Shopify، Microsoft"}
#### Debounce با cancel، flush و حالت leading

```js
function debounce(fn, wait = 0, { leading = false, trailing = true } = {}) {
  let timer = null;
  let lastArgs, lastThis, result;
  function invoke() {
    const args = lastArgs, ctx = lastThis;
    lastArgs = lastThis = undefined;
    result = fn.apply(ctx, args);
    return result;
  }
  function debounced(...args) {
    lastArgs = args;
    lastThis = this;                       // keep the caller's this
    const callNow = leading && timer === null;
    clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      if (trailing && lastArgs) invoke();  // skip if leading call already consumed args}, wait);
    if (callNow) invoke();
    return result;
  }
  debounced.cancel = () => {
    clearTimeout(timer);
    timer = null;
    lastArgs = lastThis = undefined;
  };
  debounced.flush = () => {
    if (timer === null) return result;
    clearTimeout(timer);
    timer = null;
    return lastArgs ? invoke() : result;
  };
  return debounced;
}
```

**نکته‌های امتیازآور:** حفظ `this` و آرگومان‌ها (برای استفاده به عنوان متد)، استفاده از `function` نه arrow برای debounced، پاک کردن args بعد از اجرا. **Follow-up:** `maxWait` (اجرای اجباری بعد از حداکثر زمان، مثل lodash)، و اینکه در React باید debounced را با `useMemo` یا `useRef` ثابت نگه داشت و در unmount cancel کرد.

:::

:::question{id="g5-c2" n="C2" level="mid" companies="Uber، Microsoft"}
#### Throttle (leading + trailing)

```js
function throttle(fn, wait) {
  let last = 0;
  let timer = null;
  let pendingArgs, pendingThis;
  return function throttled(...args) {
    const now = Date.now();
    const remaining = wait - (now - last);
    if (remaining <= 0) {
      clearTimeout(timer);
      timer = null;
      last = now;
      fn.apply(this, args);              // leading edge
    } else {
      pendingArgs = args;                // remember the latest call
      pendingThis = this;
      if (!timer) {
        timer = setTimeout(() => {
          last = Date.now();
          timer = null;
          fn.apply(pendingThis, pendingArgs); // trailing edge with latest args
        }, remaining);
      }
    }
  };
}
```

حالت trailing تضمین می‌کند آخرین مقدار (مثلاً آخرین موقعیت اسکرول) از دست نرود. برای انیمیشن، throttle با `requestAnimationFrame` بهتر است.

:::

:::question{id="g5-c3" n="C3" level="basic"}
#### sleep، timeout و لغو با AbortController

```js
const sleep = (ms, { signal } = {}) => new Promise((resolve, reject) => {
  const t = setTimeout(resolve, ms);
  signal?.addEventListener("abort", () => { clearTimeout(t); reject(signal.reason); }, {once: true });
});
function withTimeout(promise, ms) {
  let t;
  const timeout = new Promise((_, reject) => {
    t = setTimeout(() => reject(new Error(`Timed out after ${ms}ms`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(t));
}
// fetch with timeout (modern): fetch(url, { signal: AbortSignal.timeout(5000) })
```

:::

## ۵.۲ Promise و ناهمگامی

:::question{id="g5-c4" n="C4" level="mid"}
#### پیاده‌سازی Promise.all

```js
function promiseAll(iterable) {
  return new Promise((resolve, reject) => {
    const items = Array.from(iterable);
    const results = new Array(items.length);
    let remaining = items.length;
    if (remaining === 0) return resolve(results);   // edge case: empty input
    items.forEach((item, i) => {
      Promise.resolve(item).then((value) => {         // non-promise values are allowed results[i] = value;                           // keep input order
        if (--remaining === 0) resolve(results);
      }, reject);                                     // first rejection wins
    });
  });
}
```

اشتباه رایج: `results.push` (ترتیب به هم می‌ریزد) و شمارش با `results.length` (با آرایه‌ی sparse غلط است).

:::

:::question{id="g5-c5" n="C5" level="mid"}
#### Promise.allSettled، race و any

```js
function promiseAllSettled(iterable) {
  return promiseAll(Array.from(iterable, (p) =>
    Promise.resolve(p).then(
      (value) => ({ status: "fulfilled", value }),
      (reason) => ({ status: "rejected", reason }),
    )));
}
function promiseRace(iterable) {
  return new Promise((resolve, reject) => {
    for (const p of iterable) Promise.resolve(p).then(resolve, reject);
  });
}
function promiseAny(iterable) {
  return new Promise((resolve, reject) => {
    const items = Array.from(iterable);
    const errors = new Array(items.length);
    let remaining = items.length;
    if (remaining === 0) return reject(new AggregateError([], "All promises were
rejected"));
    items.forEach((p, i) => {
      Promise.resolve(p).then(resolve, (err) => {
        errors[i] = err;
        if (--remaining === 0) reject(new AggregateError(errors, "All promises were
rejected"));
      });
    });
  });
}
```

:::

:::question{id="g5-c6" n="C6" level="mid" companies="Microsoft (retries)"}
#### Retry با exponential backoff و jitter

```js
async function retry(fn, { retries = 3, baseDelay = 300, factor = 2, shouldRetry = () => true } = {}) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn(attempt);
    } catch (err) {
      if (attempt >= retries || !shouldRetry(err)) throw err;
      const delay = baseDelay * factor ** attempt * (0.5 + Math.random() / 2); // jitter await new Promise((r) => setTimeout(r, delay));
    }
  }
}
// retry only on network errors / 5xx / 429, never on 400 or 401:
// retry(() => api.get(), { shouldRetry: (e) => !e.status || e.status >= 500 || e.status === 429 })
```

jitter از هجوم هم‌زمان هزاران کلاینت بعد از قطعی سرور جلوگیری می‌کند (thundering herd). فقط عملیات idempotent را بدون Idempotency-Key retry کنید.

:::

:::question{id="g5-c7" n="C7" level="senior"}
#### اجرای کارهای ناهمگام با محدودیت هم‌زمانی (Promise pool)

```js
async function mapLimit(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;                 // safe: JS is single-threaded between awaits
      results[i] = await fn(items[i], i);
    }
  }
  const workers = Array.from({ length: Math.min(limit, items.length) }, worker);
  await Promise.all(workers);
  return results;
}
// await mapLimit(urls, 3, (url) => fetch(url).then((r) => r.json()));
```

کاربرد: آپلود ۱۰۰ فایل با حداکثر ۳ درخواست هم‌زمان. Follow-up: ادامه دادن با وجود خطا (جمع کردن خطاها به سبک allSettled) و لغو با AbortSignal.

:::

:::question{id="g5-c8" n="C8" level="mid"}
#### Promisify و dedupe درخواست‌های هم‌زمان

```js
function promisify(fn) {
  return (...args) => new Promise((resolve, reject) => {
    fn(...args, (err, value) => (err ? reject(err) : resolve(value)));
  });
}
// share one in-flight request for the same key
const inflight = new Map();
function fetchOnce(url) {
  if (!inflight.has(url)) {
    const p = fetch(url).then((r) => r.json()).finally(() => inflight.delete(url));
    inflight.set(url, p);
  }
  return inflight.get(url);
}
```

:::

## ۵.۳ اشیا و توابع

:::question{id="g5-c9" n="C9" level="mid" companies="Google، Microsoft"}
#### Event Emitter (on، off، once، emit + اشتراک با unsubscribe)

```js
class EventEmitter {
  #events = new Map();   // name -> array of { fn }
  on(name, fn) {
    if (!this.#events.has(name)) this.#events.set(name, []);
    const list = this.#events.get(name);
    const entry = { fn };              // unique entry: same fn can subscribe twice
    list.push(entry);
    return {
      off: () => {
        const i = list.indexOf(entry);
        if (i !== -1) list.splice(i, 1);
      },
    };
  }
  off(name, fn) {
    const list = this.#events.get(name);
    if (!list) return this;
    const i = list.findIndex((e) => e.fn === fn);
    if (i !== -1) list.splice(i, 1);
    return this;
  }
  once(name, fn) {
    const sub = this.on(name, (...args) => {
      sub.off();
      fn.apply(this, args);
    });
    return sub;
  }
  emit(name, ...args) {
    const list = this.#events.get(name);
    if (!list || list.length === 0) return false;
    [...list].forEach((e) => e.fn.apply(this, args)); // copy: listeners may unsubscribe during emit
    return true;
  }
}
```

نکته‌ی کلیدی: کپی کردن لیست قبل از emit، چون listener ممکن است حین اجرا خودش را حذف کند (مثل once) و بدون کپی یک listener جا می‌افتد.

:::

:::question{id="g5-c10" n="C10" level="mid" companies="Google"}
#### Deep Equal

```js
function deepEqual(a, b, seen = new WeakMap()) {
  if (Object.is(a, b)) return true;                      // handles NaN, primitives, same ref
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false; // [] vs {} if (seen.get(a) === b) return true;                    // circular references
  seen.set(a, b);
  if (a instanceof Date) return a.getTime() === b.getTime();
  if (a instanceof RegExp) return a.toString() === b.toString();
  if (a instanceof Set) {
    if (a.size !== b.size) return false;
    for (const v of a) if (!b.has(v)) return false;
    return true;
  }
  if (a instanceof Map) {
    if (a.size !== b.size) return false;
    for (const [k, v] of a) if (!b.has(k) || !deepEqual(v, b.get(k), seen)) return false; return true;
  }
  const ka = Reflect.ownKeys(a), kb = Reflect.ownKeys(b);
  if (ka.length !== kb.length) return false;
  return ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && deepEqual(a[k], b[k], seen));
}
```

در مصاحبه معمولاً نسخه‌ی ساده (primitive، آرایه، object ساده) کافی است؛ بعد بگویید Date، Map/Set و ارجاع حلقوی را چطور اضافه می‌کنید.

:::

:::question{id="g5-c11" n="C11" level="mid"}
#### Deep Clone با پشتیبانی از ارجاع حلقوی

```js
function deepClone(value, seen = new WeakMap()) {
  if (typeof value !== "object" || value === null) return value;
  if (seen.has(value)) return seen.get(value);
  if (value instanceof Date) return new Date(value);
  if (value instanceof RegExp) return new RegExp(value.source, value.flags);
  if (value instanceof Map) {
    const m = new Map(); seen.set(value, m);
    value.forEach((v, k) => m.set(deepClone(k, seen), deepClone(v, seen)));
    return m;
  }
  if (value instanceof Set) {
    const s = new Set(); seen.set(value, s);
    value.forEach((v) => s.add(deepClone(v, seen)));
    return s;
  }
  const copy = Array.isArray(value) ? [] : Object.create(Object.getPrototypeOf(value)); seen.set(value, copy);                  // register before recursing
  for (const key of Reflect.ownKeys(value)) copy[key] = deepClone(value[key], seen);
  return copy;
}
```

:::

:::question{id="g5-c12" n="C12" level="mid" companies="Meta"}
#### Curry و جمع بی‌نهایت `sum(1)(2)(3)()`

```js
function curry(fn) {
  return function curried(...args) {
    if (args.length >= fn.length) return fn.apply(this, args);
    return (...more) => curried.apply(this, [...args, ...more]);
  };
}
const add3 = curry((a, b, c) => a + b + c);
add3(1)(2)(3); add3(1, 2)(3); add3(1)(2, 3); // all 6
// infinite currying: call with no args to get the result
function sum(a) {
  return (b) => (b === undefined ? a : sum(a + b));
}
sum(1)(2)(3)(); // 6
```

Follow-up: `fn.length` برای پارامترهای پیش‌فرض و rest صفر یا ناقص است؛ در آن حالت تعداد آرگومان را صریح بگیرید: `curry(fn, arity)`.

:::

:::question{id="g5-c13" n="C13" level="mid" companies="Zalando"}
#### Memoize (همگام و ناهمگام)

```js
function memoize(fn, resolver = (...args) => JSON.stringify(args)) {
  const cache = new Map();
  function memoized(...args) {
    const key = resolver(...args);
    if (cache.has(key)) return cache.get(key);
    const result = fn.apply(this, args);
    cache.set(key, result);
    if (result instanceof Promise) {
      result.catch(() => cache.delete(key));   // do not cache failures
    }
    return result;
  }
  memoized.clear = () => cache.clear();
  return memoized;
}
```

کش کردن خود Promise باعث می‌شود درخواست‌های هم‌زمان برای یک کلید فقط یک بار اجرا شوند. محدودیت‌ها: JSON.stringify برای object و تابع کلید مناسبی نیست؛ برای کش بی‌حد از LRU استفاده کنید.

:::

:::question{id="g5-c14" n="C14" level="basic" companies="Meta"}
#### classnames

```js
function classNames(...args) {
  const out = [];
  for (const arg of args) {
    if (!arg) continue;                                   // false, null, undefined, 0, ""
    if (typeof arg === "string" || typeof arg === "number") out.push(arg);
    else if (Array.isArray(arg)) {
      const inner = classNames(...arg);
      if (inner) out.push(inner);
    } else if (typeof arg === "object") {
      for (const [key, value] of Object.entries(arg)) if (value) out.push(key);
    }
  }
  return out.join(" ");
}
classNames("btn", { active: true, disabled: false }, ["lg", null]); // "btn active lg"
```

:::

:::question{id="g5-c15" n="C15" level="basic"}
#### compose و pipe

```js
const pipe = (...fns) => (x) => fns.reduce((acc, fn) => fn(acc), x);
const compose = (...fns) => (x) => fns.reduceRight((acc, fn) => fn(acc), x);
pipe((x) => x + 1, (x) => x * 2)(3);    // 8
compose((x) => x + 1, (x) => x * 2)(3); // 7
```

:::

:::question{id="g5-c16" n="C16" level="mid"}
#### get و set با مسیر رشته‌ای (`"a.b[0].c"`)

```js
const toPath = (path) =>
  Array.isArray(path) ? path : path.replace(/\[(\w+)\]/g,
".$1").split(".").filter(Boolean);
function get(obj, path, defaultValue) {
  let cur = obj;
  for (const key of toPath(path)) {
    if (cur == null) return defaultValue;
    cur = cur[key];
  }
  return cur === undefined ? defaultValue : cur;
}
function set(obj, path, value) {
  const keys = toPath(path);
  let cur = obj;
  keys.forEach((key, i) => {
    if (i === keys.length - 1) { cur[key] = value; return; }
    if (cur[key] == null || typeof cur[key] !== "object") {
      cur[key] = /^\d+$/.test(keys[i + 1]) ? [] : {};   // create array for numeric keys}
    cur = cur[key];
  });
  return obj;
}
```

:::

:::question{id="g5-c17" n="C17" level="senior" companies="Airbnb"}
#### Model شبیه Backbone با listener برای کلید خاص

```js
class Model {
  #attrs;
  #listeners = new Map();
  constructor(initial = {}) { this.#attrs = { ...initial }; }
  get(key) { return this.#attrs[key]; }
  has(key) { return Object.prototype.hasOwnProperty.call(this.#attrs, key); }
  set(key, value) {
    const prev = this.#attrs[key];
    if (this.has(key) && Object.is(prev, value)) return this;  // no-op: no event
    this.#attrs[key] = value;
    this.#emit(`change:${key}`, value, prev);
    this.#emit("change", key, value, prev);
    return this;
  }
  unset(key) {
    if (!this.has(key)) return this;
    const prev = this.#attrs[key];
    delete this.#attrs[key];
    this.#emit(`unset:${key}`, prev);
    this.#emit("change", key, undefined, prev);
    return this;
  }
  on(event, fn) {
    if (!this.#listeners.has(event)) this.#listeners.set(event, new Set());
    this.#listeners.get(event).add(fn);
    return () => this.off(event, fn);
  }
  off(event, fn) { this.#listeners.get(event)?.delete(fn); }
  #emit(event, ...args) {
    [...(this.#listeners.get(event) ?? [])].forEach((fn) => fn(...args));
  }
}
const m = new Model({ name: "Ali" });
m.on("change:name", (v, prev) => console.log(prev, "->", v));
m.set("name", "Sara"); // Ali -> Sara
```

:::

:::question{id="g5-c18" n="C18" level="mid" companies="Atlassian"}
#### API Client زنجیره‌ای

```js
function createApiClient(baseUrl, defaults = {}) {
  const make = (config) => ({
    path: (p) => make({ ...config, url: config.url + p }),
    query: (q) => make({ ...config, params: { ...config.params, ...q } }),
    headers: (h) => make({ ...config, headers: { ...config.headers, ...h } }),
    get: () => send({ ...config, method: "GET" }),
    post: (body) => send({ ...config, method: "POST", body }),
    delete: () => send({ ...config, method: "DELETE" }),
  });
  async function send({ url, params, headers, method, body }) {
    const qs = new URLSearchParams(params).toString();
    const res = await fetch(qs ? `${url}?${qs}` : url, {
      method,
      headers: { "Content-Type": "application/json", ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!res.ok) {
      const error = new Error(`HTTP ${res.status}`);
      error.status = res.status;
      throw error;
    }
    return res.status === 204 ? null : res.json();
  }
  return make({ url: baseUrl, params: {}, headers: defaults.headers ?? {} });
}
const api = createApiClient("/api");
const users = api.path("/users");             // immutable: safe to reuse
users.query({ page: 2 }).get();
users.path("/42").headers({ "X-Trace": "1" }).delete();
```

immutable بودن هر حلقه (ساختن config جدید) اجازه می‌دهد یک پیشوند را بارها و بدون تداخل استفاده کنید. Follow-up: interceptor، retry، لغو با AbortSignal و تایپ با TypeScript.

:::

:::question{id="g5-c19" n="C19" level="mid" companies="Shopify"}
#### LRU Cache با O(1)

```js
class LRUCache {
  constructor(capacity) {
    this.capacity = capacity;
    this.map = new Map();               // Map keeps insertion order
  }
  get(key) {
    if (!this.map.has(key)) return -1;
    const value = this.map.get(key);
    this.map.delete(key);               // move to most-recent position
    this.map.set(key, value);
    return value;
  }
  put(key, value) {
    if (this.map.has(key)) this.map.delete(key);
    this.map.set(key, value);
    if (this.map.size > this.capacity) {
      const oldest = this.map.keys().next().value;
      this.map.delete(oldest);
    }
  }
}
```

اگر مصاحبه‌کننده Map را قبول نکند: Hash Map + لیست پیوندی دوطرفه با گره‌های sentinel head و tail؛ get و put هر دو O(1).

:::

:::question{id="g5-c20" n="C20" level="mid" companies="نوع سوال Stripe"}
#### ادغام ردیف‌های داده بر اساس کاربر (نوع سوال Data Merging)

این یک نسخه‌ی نمونه از این دسته سوال است، نه متن دقیق سوال شرکت.

```js
// input: [{ user: 8, duration: 50, equipment: ["bench"] }, { user: 8, duration: 10,
equipment: ["dumbbell", "bench"] }]
// output: [{ user: 8, duration: 60, equipment: ["bench", "dumbbell"] }]
function mergeData(sessions) {
  const byUser = new Map();                       // keeps first-appearance order
  for (const { user, duration, equipment } of sessions) {
    const row = byUser.get(user);
    if (!row) byUser.set(user, { user, duration, equipment: new Set(equipment) });
    else {
      row.duration += duration;
      equipment.forEach((e) => row.equipment.add(e));
    }
  }
  return [...byUser.values()].map((r) => ({ ...r, equipment: [...r.equipment].sort() }));}
```

:::

## ۵.۴ Polyfill‌ها

:::question{id="g5-c21" n="C21" level="basic" companies="Amazon، Uber"}
#### Array.prototype.map، filter، reduce و square

```js
Array.prototype.myMap = function (callback, thisArg) {
  const len = this.length;
  const out = new Array(len);
  for (let i = 0; i < len; i++) {
    if (i in this) out[i] = callback.call(thisArg, this[i], i, this);   // skip holes
  }
  return out;
};
Array.prototype.myFilter = function (callback, thisArg) {
  const out = [];
  for (let i = 0; i < this.length; i++) {
    if (i in this && callback.call(thisArg, this[i], i, this)) out.push(this[i]);
  }
  return out;
};
Array.prototype.myReduce = function (callback, ...init) {
  const len = this.length;
  let i = 0, acc;
  if (init.length > 0) acc = init[0];
  else {
    while (i < len && !(i in this)) i++;
    if (i >= len) throw new TypeError("Reduce of empty array with no initial value");
    acc = this[i++];
  }
  for (; i < len; i++) if (i in this) acc = callback(acc, this[i], i, this);
  return acc;
};
Array.prototype.square = function () { return this.map((x) => x * x); };
```

نکته‌ها: نادیده گرفتن خانه‌های خالی آرایه‌ی sparse، پشتیبانی thisArg، و خطای reduce روی آرایه‌ی خالی بدون مقدار اولیه. بگویید در کد واقعی prototype بومی را تغییر نمی‌دهید.

:::

:::question{id="g5-c22" n="C22" level="mid"}
#### Function.prototype.bind و call

```js
Function.prototype.myBind = function (ctx, ...bound) {
  const fn = this;
  function boundFn(...args) {
    // when used with `new`, ignore ctx and use the new instance
    return fn.apply(this instanceof boundFn ? this : ctx, [...bound, ...args]);
  }
  if (fn.prototype) boundFn.prototype = Object.create(fn.prototype);
  return boundFn;
};
Function.prototype.myCall = function (ctx, ...args) {
  const target = ctx == null ? globalThis : Object(ctx);
  const key = Symbol("fn");                // avoid clobbering existing keys
  target[key] = this;
  try { return target[key](...args); }
  finally { delete target[key]; }
};
```

:::

:::question{id="g5-c23" n="C23" level="basic"}
#### Flatten آرایه با عمق دلخواه (بازگشتی و تکراری)

```js
function flatten(arr, depth = Infinity) {
  if (depth < 1) return arr.slice();
  return arr.reduce(
    (acc, x) => acc.concat(Array.isArray(x) ? flatten(x, depth - 1) : [x]),
    [],
  );
}
function flattenIterative(arr) {          // no recursion: safe for very deep input
  const stack = [...arr], out = [];
  while (stack.length) {
    const x = stack.pop();
    if (Array.isArray(x)) stack.push(...x);
    else out.push(x);
  }
  return out.reverse();
}
flatten([1, [2, [3, [4]]]], 1); // [1, 2, [3, [4]]]
```

:::

## ۵.۵ DOM

:::question{id="g5-c24" n="C24" level="mid" companies="Netflix"}
#### getElementsByTagName

```js
function getElementsByTagName(root, tagName) {
  const target = tagName.toUpperCase();
  const result = [];
  const stack = [...root.children].reverse();   // DFS, document order, root excluded
  while (stack.length) {
    const el = stack.pop();
    if (el.tagName === target) result.push(el);
    for (let i = el.children.length - 1; i >= 0; i--) stack.push(el.children[i]);
  }
  return result;
}
```

نسخه‌ی بازگشتی هم قابل قبول است؛ نسخه‌ی پشته‌ای در درخت‌های خیلی عمیق stack overflow نمی‌دهد. -Follow up: `getElementsByClassName` (با `classList.contains`) و پشتیبانی `"*"`.

:::

:::question{id="g5-c25" n="C25" level="mid" companies="Meta"}
#### گره‌ی متناظر در دو درخت DOM هم‌ساختار

```js
// Given rootA, rootB (identical structure) and a node inside rootA, return the matching node in rootB.
function getPath(root, node) {
  const path = [];
  while (node !== root) {
    const parent = node.parentNode;
    path.push(Array.prototype.indexOf.call(parent.childNodes, node));
    node = parent;
  }
  return path.reverse();
}
function findCorresponding(rootA, rootB, nodeA) {
  return getPath(rootA, nodeA).reduce((node, index) => node.childNodes[index], rootB);}
// Alternative: walk both trees in parallel (no path array)
function findCorrespondingParallel(rootA, rootB, target) {
  const stackA = [rootA], stackB = [rootB];
  while (stackA.length) {
    const a = stackA.pop(), b = stackB.pop();
    if (a === target) return b;
    stackA.push(...a.childNodes);
    stackB.push(...b.childNodes);
  }
  return null;
}
```

پیچیدگی روش اول O(d × b) با d عمق و b تعداد فرزندان (به خاطر indexOf)؛ روش موازی O(n). از `childNodes` استفاده شده تا گره‌های متنی هم پوشش داده شوند.

:::

:::question{id="g5-c26" n="C26" level="basic" companies="Meta"}
#### ثبت تاریخچه‌ی console.log

```js
function installConsoleHistory() {
  const original = console.log;
  const history = [];
  console.log = function (...args) {
    history.push(args);
    original.apply(console, args);      // keep normal behavior
  };
  return {
    history,
    restore() { console.log = original; },
  };
}
```

:::

:::question{id="g5-c27" n="C27" level="mid"}
#### Event delegation خودتان را بنویسید (`delegate(parent, selector, type, handler)`)

```js
function delegate(parent, selector, type, handler) {
  function listener(event) {
    const match = event.target.closest(selector);
    if (match && parent.contains(match)) handler.call(match, event, match);
  }
  parent.addEventListener(type, listener);
  return () => parent.removeEventListener(type, listener);
}
```

:::
