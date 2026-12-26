---
title: "سوال‌های UI Coding"
order: 6
part: 6
description: "کامپوننت‌هایی که در مصاحبه‌ها از صفر ساخته می‌شوند، با کد React (و یک نمونه‌ی Vanilla JS)، دسترس‌پذیری و follow-up‌های رایج."
---

:::note
#### چک‌لیست هر سوال UI

۱) state را کمینه و منبع حقیقت را واحد نگه دارید. ۲) حالت‌های loading، خالی و خطا. ۳) کیبورد و ARIA. ۴) props قابل تنظیم برای استفاده‌ی مجدد. ۵) پاک‌سازی تایمر و listener. ۶) اگر Vanilla خواستند، ساختار DOM و event delegation را جدا توضیح دهید.

نمونه‌های زیر با این CSS مشترک اجرا می‌شوند. در عرض ۳۲۰ پیکسل هم با Tab و Shift+Tab مسیر فوکوس را امتحان کنید. در صفحه‌خوان، نام کنترل، وضعیت انتخاب یا باز بودن، اعلان نتیجه و محل فوکوس پس از خطا یا بستن پنجره را بررسی کنید.

```css
.exercise-control:focus-visible,
.exercise-tablist :focus-visible,
.exercise-table :focus-visible,
.exercise-carousel :focus-visible,
.exercise-backdrop :focus-visible,
.exercise-list :focus-visible,
.exercise-code input:focus-visible,
.exercise-grid :focus-visible,
.ac :focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}
.exercise-tablist { display: flex; flex-wrap: wrap; gap: .5rem; }
.exercise-tablist button,
.exercise-carousel button,
.exercise-stars button { min-block-size: 2.75rem; min-inline-size: 2.75rem; }
.ac { min-inline-size: 0; overflow-wrap: anywhere; }
.ac label, .exercise-table label { display: block; }
.ac input, .exercise-table input { inline-size: min(100%, 24rem); }
.ac [role="option"] { padding: .375rem .5rem; cursor: pointer; }
.ac [role="option"][aria-selected="true"] { outline: 2px solid currentColor; outline-offset: -2px; }
.ac ul { max-block-size: 12rem; overflow: auto; margin-block: .5rem; }
.ac p:empty, .exercise-sr-only {
  position: absolute; inline-size: 1px; block-size: 1px;
  padding: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap;
}
.exercise-table-scroll { max-inline-size: 100%; overflow: auto; }
.exercise-table-scroll table { inline-size: 100%; border-collapse: collapse; }
.exercise-table-scroll td, .exercise-table-scroll th {
  padding: .5rem; border: 1px solid currentColor; overflow-wrap: anywhere;
}
.exercise-pager, .exercise-carousel-controls, .exercise-stars {
  display: flex; flex-wrap: wrap; gap: .5rem; align-items: center;
}
.exercise-carousel img { display: block; max-inline-size: 100%; block-size: auto; }
.exercise-carousel [aria-current="true"] { border: 3px double currentColor; }
.exercise-code { min-inline-size: 0; }
.exercise-code input { inline-size: min(100%, 16ch); font: inherit; }
.exercise-files { padding-inline-start: 1.25rem; overflow-wrap: anywhere; }
.exercise-files ul { padding-inline-start: 1.25rem; }
.exercise-files button { max-inline-size: 100%; overflow-wrap: anywhere; }
.exercise-backdrop {
  position: fixed; inset: 0; z-index: 20; display: grid; grid-template-rows: minmax(0, 1fr); place-items: center;
  padding: 1rem; background: rgb(0 0 0 / 55%);
}
.exercise-dialog {
  box-sizing: border-box; inline-size: min(100%, 36rem); max-block-size: 100%;
  min-block-size: 0; overflow: auto; overscroll-behavior: contain;
  padding: 1rem; background: Canvas; color: CanvasText; overflow-wrap: anywhere;
}
.exercise-grid {
  display: grid; grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: .5rem; max-inline-size: 12.5rem;
}
.exercise-grid button { aspect-ratio: 1; background: Canvas; color: CanvasText; }
.exercise-grid [aria-pressed="true"] { border: 3px double currentColor; }
.exercise-list { box-sizing: border-box; overflow: auto; }
.exercise-list ul { box-sizing: border-box; margin: 0; padding: 0; list-style: none; }
```

:::

:::question{id="g6-u1" n="U1" level="mid" companies="Amazon"}
#### Accordion دسترس‌پذیر با کیبورد

```jsx
function Accordion({ sections, allowMultiple = false }) {
  const [open, setOpen] = useState(() => new Set());
  const headerRefs = useRef([]);
  const baseId = useId();
  const toggle = (i) =>
    setOpen((prev) => {
      const next = new Set(allowMultiple ? prev : []);
      prev.has(i) ? next.delete(i) : next.add(i);
      return next;
    });
  const onKeyDown = (e, i) => {
    const n = sections.length;
    const focus = (j) => headerRefs.current[(j + n) % n]?.focus();
    if (e.key === "ArrowDown") { e.preventDefault(); focus(i + 1); }
    if (e.key === "ArrowUp")   { e.preventDefault(); focus(i - 1); }
    if (e.key === "Home")      { e.preventDefault(); focus(0); }
    if (e.key === "End")       { e.preventDefault(); focus(n - 1); }
  };
  return (
    <div className="accordion">
      {sections.map((s, i) => {
        const isOpen = open.has(i);
        const headerId = `${baseId}-h-${i}`, panelId = `${baseId}-p-${i}`;
        return (
          <div key={s.id ?? i}>
            <h3>
              <button type="button"
                ref={(el) => { headerRefs.current[i] = el; }}
                id={headerId}
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggle(i)}
                onKeyDown={(e) => onKeyDown(e, i)}
              >
                {s.title}
              </button>
            </h3>
            <div id={panelId} role="region" aria-labelledby={headerId} hidden={!isOpen}> {s.content}
            </div>
          </div>
        );
      })}
    </div>
  );
}
```

نکته‌ها: `button` داخل heading (Enter و Space رایگان)، `aria-expanded` و `aria-controls`، `hidden` برای پنهان کردن از screen reader، `useId` برای id‌های یکتا. Follow-up: انیمیشن باز و بسته شدن، حالت controlled.

:::

:::question{id="g6-u2" n="U2" level="mid" companies="Amazon، Atlassian"}
#### Tabs با الگوی ARIA و roving tabindex (+ همگام با URL)

```jsx
function Tabs({ tabs, defaultIndex = 0, syncWithUrl = false, dir = "ltr" }) {
  const [selectedId, setSelectedId] = useState(tabs[defaultIndex]?.id);
  const index = tabs.findIndex((t) => t.id === selectedId);
  const active = index < 0 ? 0 : index;
  useEffect(() => {
    if (!syncWithUrl) return;
    const readUrl = () => {
      const id = new URLSearchParams(window.location.search).get("tab");
      setSelectedId(tabs.some((t) => t.id === id) ? id : tabs[defaultIndex]?.id);
    };
    readUrl();
    window.addEventListener("popstate", readUrl);
    return () => window.removeEventListener("popstate", readUrl);
  }, [syncWithUrl, tabs, defaultIndex]);
  const refs = useRef([]);
  const baseId = useId();
  const select = (i) => {
    setSelectedId(tabs[i].id);
    refs.current[i]?.focus();
    if (syncWithUrl) {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", tabs[i].id);
      window.history.replaceState(window.history.state, "", url);
    }
  };
  const onKeyDown = (e) => {
    const n = tabs.length;
    const step = dir === "rtl" ? -1 : 1;
    const map = { ArrowRight: active + step, ArrowLeft: active - step, Home: 0, End: n - 1 };
    if (Object.hasOwn(map, e.key)) { e.preventDefault(); select((map[e.key] + n) % n); }
  };
  return (
    <div dir={dir}>
      <div className="exercise-tablist" role="tablist" aria-label="بخش‌ها" onKeyDown={onKeyDown}>
        {tabs.map((t, i) => (
          <button type="button"
            key={t.id}
            ref={(el) => { refs.current[i] = el; }}
            role="tab"
            id={`${baseId}-tab-${i}`}
            aria-selected={i === active}
            aria-controls={`${baseId}-panel-${i}`}
            tabIndex={i === active ? 0 : -1}      // roving tabindex: one tab stop
            onClick={() => select(i)}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tabs.map((t, i) => (
        <div key={t.id} role="tabpanel" id={`${baseId}-panel-${i}`}
             aria-labelledby={`${baseId}-tab-${i}`} hidden={i !== active} tabIndex={0}> {t.content}
        </div>
      ))}
    </div>
  );
}
```

:::

:::question{id="g6-u3" n="U3" level="senior" companies="Google، Amazon، Microsoft"}
#### Autocomplete با debounce، لغو درخواست، کش و الگوی combobox

```jsx
function Autocomplete({ fetchSuggestions, onSelect, minLength = 2, debounceMs = 250 }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [composing, setComposing] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [attempt, setAttempt] = useState(0);
  const [response, setResponse] = useState(null);
  const inputRef = useRef(null);
  const cache = useMemo(() => new Map(), [fetchSuggestions]);
  const inputId = useId();
  const listId = useId();
  const q = query.trim();
  const showList = open && !composing && q.length >= minLength;
  const current = response?.query === q && response.attempt === attempt && response.cache === cache
    ? response : null;
  const items = current?.items ?? [];
  const expanded = showList && items.length > 0;
  const active = expanded ? items[activeIndex] : undefined;

  useEffect(() => {
    if (active) document.getElementById(`${listId}-${activeIndex}`)?.scrollIntoView?.({ block: "nearest" });
  }, [active, activeIndex, listId]);

  useEffect(() => {
    if (!showList) return;
    const hit = cache.get(q);
    if (hit && Date.now() - hit.time < 60_000) {
      cache.delete(q);
      cache.set(q, hit);
      setResponse({ query: q, attempt, cache, items: hit.items });
      return;
    }
    cache.delete(q);
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const items = await fetchSuggestions(q, { signal: controller.signal });
        if (controller.signal.aborted) return;
        cache.set(q, { items, time: Date.now() });
        if (cache.size > 50) cache.delete(cache.keys().next().value);
        setResponse({ query: q, attempt, cache, items });
      } catch {
        if (!controller.signal.aborted) setResponse({ query: q, attempt, cache, error: true });
      }
    }, debounceMs);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [q, showList, attempt, cache, debounceMs, fetchSuggestions]);

  const close = () => { setOpen(false); setActiveIndex(-1); };
  const choose = (item) => { setQuery(item.label); close(); onSelect?.(item); };
  const onKeyDown = (e) => {
    if (composing || e.nativeEvent.isComposing) return;
    if (e.key === "Escape" && showList) { e.preventDefault(); close(); }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (q.length < minLength) return;
      e.preventDefault();
      setOpen(true);
      if (items.length) setActiveIndex((i) => e.key === "ArrowDown"
        ? (i + 1) % items.length : (i <= 0 ? items.length - 1 : i - 1));
    }
    if (e.key === "Enter" && active) { e.preventDefault(); choose(active); }
  };

  return (
    <div className="ac" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) close(); }}>
      <label htmlFor={inputId}>جست‌وجو</label>
      <input id={inputId} ref={inputRef} role="combobox" value={query}
        aria-expanded={expanded} aria-controls={expanded ? listId : undefined} aria-autocomplete="list"
        aria-activedescendant={active ? `${listId}-${activeIndex}` : undefined}
        onChange={(e) => { setQuery(e.target.value); setActiveIndex(-1); setOpen(true); }}
        onCompositionStart={() => setComposing(true)}
        onCompositionEnd={() => setComposing(false)}
        onKeyDown={onKeyDown}
      />
      {expanded && (
          <ul role="listbox" id={listId} aria-label="پیشنهادها">
            {items.map((item, i) => (
              <li key={item.id} id={`${listId}-${i}`} role="option" aria-selected={i === activeIndex}
                  onMouseDown={(e) => e.preventDefault()} onClick={() => choose(item)}>
                {item.label}
              </li>
            ))}
          </ul>
      )}
      <p role="status" aria-atomic="true">{showList && !current?.error
        ? !current ? "در حال جست‌وجو…" : items.length ? `${items.length} پیشنهاد` : "نتیجه‌ای نیست."
        : ""}</p>
      <p role="alert">{showList && current?.error ? "گرفتن پیشنهادها ناموفق بود." : ""}</p>
      {showList && current?.error && (
        <button type="button" onClick={() => {
          inputRef.current?.focus();
          setAttempt((n) => n + 1);
        }}>تلاش دوباره</button>
      )}
    </div>
  );
}
```

سه نکته‌ی اصلی: **debounce** با پاک‌سازی تایمر، **جلوگیری از پاسخ کهنه** با abort و بررسی signal بعد از await، و **کش محدود** با ۵۰ ورودی و اعتبار یک‌دقیقه‌ای. `fetchSuggestions` را پایدار نگه دارید تا effect و کش با هر رندر از نو ساخته نشوند. هنگام ترکیب حروف با IME، جست‌وجو تا اتمام ترکیب صبر می‌کند. کنترل‌های انتخاب و aria فقط به گزینه‌های قابل مشاهده اشاره می‌کنند.

:::

:::question{id="g6-u4" n="U4" level="mid" companies="Shopify، Netflix"}
#### Data Table با صفحه‌بندی، مرتب‌سازی و فیلتر

```jsx
function DataTable({ rows, columns, pageSizeOptions = [5, 10, 20] }) {
  const filterId = useId();
  const [sort, setSort] = useState({ key: null, dir: "asc" });
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(pageSizeOptions[0]);
  const processed = useMemo(() => {
    const f = filter.trim().toLowerCase();
    let out = f
      ? rows.filter((r) => columns.some((c) =>
String(r[c.key]).toLowerCase().includes(f)))
      : rows;
    if (sort.key !== null) {
      const dir = sort.dir === "asc" ? 1 : -1;
      out = [...out].sort((a, b) => {                     // copy: never mutate props
        const x = a[sort.key], y = b[sort.key];
        return (typeof x === "number" && typeof y === "number" ? x - y
          : String(x).localeCompare(String(y))) * dir;
      });
    }
    return out;
  }, [rows, columns, filter, sort]);
  const pageCount = Math.max(1, Math.ceil(processed.length / pageSize));
  const safePage = Math.min(page, pageCount - 1);
  const visible = processed.slice(safePage * pageSize, (safePage + 1) * pageSize);
  const toggleSort = (key) =>
    setSort((s) => ({ key, dir: s.key === key && s.dir === "asc" ? "desc" : "asc" }));
  return (
    <div className="exercise-table">
      <label htmlFor={filterId}>فیلتر ردیف‌ها</label>
      <input id={filterId} value={filter}
             onChange={(e) => { setFilter(e.target.value); setPage(0); }} />
      <div className="exercise-table-scroll exercise-control" role="region" aria-label="جدول نتایج" tabIndex={0}>
      <table>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} scope="col" aria-sort={sort.key === c.key ? (sort.dir === "asc" ?
"ascending" : "descending") : undefined}>
                <button type="button" onClick={() => toggleSort(c.key)}>{c.label}</button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {visible.length === 0
            ? <tr><td colSpan={columns.length}>داده‌ای نیست.</td></tr>
            : visible.map((r) => (
                <tr key={r.id}>{columns.map((c) => <td key={c.key}>{c.render ?
c.render(r) : r[c.key]}</td>)}</tr>
              ))}
        </tbody>
      </table>
      </div>
      <div className="exercise-pager">
        <select value={pageSize} aria-label="ردیف در هر صفحه"
                onChange={(e) => { setPageSize(Number(e.target.value)); setPage(0); }}>
          {pageSizeOptions.map((n) => <option key={n} value={n}>{n} ردیف</option>)}
        </select>
        <button type="button" aria-disabled={safePage === 0}
                onClick={() => { if (safePage > 0) setPage(safePage - 1); }}>قبلی</button>
        <span role="status" aria-atomic="true">صفحهٔ {safePage + 1} از {pageCount}، {processed.length} نتیجه</span>
        <button type="button" aria-disabled={safePage >= pageCount - 1}
                onClick={() => { if (safePage < pageCount - 1) setPage(safePage + 1); }}>بعدی</button>
      </div>
    </div>
  );
}
```

Follow-up‌ها: صفحه‌بندی سمت سرور (state به query params تبدیل شود و درخواست با abort)، virtualization برای هزاران ردیف، مرتب‌سازی چندستونه، و نگه داشتن state در URL.

:::

:::question{id="g6-u5" n="U5" level="mid" companies="Airbnb، Shopify، Netflix"}
#### Image Carousel با پخش خودکار، مدت جدا برای هر اسلاید و کیبورد

```jsx
function Carousel({ images, defaultDuration = 3000, dir = "ltr" }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const preference = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!preference) return;
    if (!preference.matches) setPlaying(true);
    const stopOnReducedMotion = (e) => { if (e.matches) setPlaying(false); };
    preference.addEventListener("change", stopOnReducedMotion);
    return () => preference.removeEventListener("change", stopOnReducedMotion);
  }, []);
  const [hovering, setHovering] = useState(false);
  const playbackRef = useRef(null);
  const n = images.length;
  const current = n ? index % n : 0;
  const go = (i) => setIndex(((i % n) + n) % n);
  const rotating = playing && !hovering && n > 1;
  const duration = images[current]?.duration ?? defaultDuration;
  useEffect(() => {
    if (!rotating) return;
    const timer = setTimeout(() => setIndex((current + 1) % n), duration);
    return () => clearTimeout(timer);
  }, [current, rotating, n, duration]);
  if (n === 0) return null;
  const step = dir === "rtl" ? -1 : 1;
  return (
    <section className="exercise-carousel" dir={dir} aria-roledescription="کاروسل" aria-label="تصاویر"
             onMouseEnter={() => setHovering(true)} onMouseLeave={() => setHovering(false)}
             onFocus={(e) => {
               if (!e.currentTarget.contains(e.relatedTarget) &&
                   (e.target !== playbackRef.current || e.target.matches(":focus-visible"))) {
                 setPlaying(false);
               }
             }}
             onKeyDown={(e) => {
               if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
               e.preventDefault();
               go(current + (e.key === "ArrowRight" ? step : -step));
             }}>
      {n > 1 && <button type="button" ref={playbackRef} onClick={() => setPlaying((p) => !p)}>
        {playing ? "توقف پخش" : "شروع پخش"}
      </button>}
      <div aria-live={rotating ? "off" : "polite"} aria-atomic="true">
        <img src={images[current].src} alt={images[current].alt} width="600" height="400" />
        <p>{current + 1} / {n}</p>
      </div>
      {n > 1 && (
        <div className="exercise-carousel-controls">
          <button type="button" aria-label="اسلاید قبلی" onClick={() => go(current - 1)}>‹</button>
          <button type="button" aria-label="اسلاید بعدی" onClick={() => go(current + 1)}>›</button>
          <div className="exercise-carousel-controls" role="group" aria-label="انتخاب اسلاید">
            {images.map((img, i) => (
              <button type="button" key={img.id ?? i} aria-label={`اسلاید ${i + 1}`}
                      aria-current={i === current} onClick={() => go(i)}>{i + 1}</button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
```

چرا setTimeout و نه setInterval؟ چون با مدت متغیر هر اسلاید و با کلیک دستی کاربر، تایمر باید از نو شروع شود؛ با تغییر اسلاید تایمر قبلی پاک می‌شود. وقتی فوکوس وارد کاروسل شود، پخش تا درخواست دوباره‌ی کاربر متوقف می‌ماند؛ خروج ماوس نباید آن را از نو روشن کند. با `prefers-reduced-motion: reduce` پخش خودکار شروع نمی‌شود. Follow-up: پیش‌بارگذاری تصویر بعدی و حرکت لمسی.

:::

:::question{id="g6-u6" n="U6" level="senior" companies="Stripe"}
#### Auth Code Input (کد تأیید ۶ رقمی)

```jsx
function normalizeDigits(value) {
  return value.replace(/[۰-۹٠-٩]/g, (digit) => String(digit.charCodeAt(0) & 15)).replace(/\D/g, "");
}

function CodeInput({ length = 6, onComplete }) {
  const [code, setCode] = useState("");
  const inputId = useId();
  const hintId = useId();
  const update = (value) => {
    const next = normalizeDigits(value).slice(0, length);
    setCode(next);
    if (next.length === length && next !== code) onComplete?.(next);
  };
  return (
    <div className="exercise-code">
      <label htmlFor={inputId}>کد تأیید</label>
      <p id={hintId}>کد {length} رقمی را وارد کنید.</p>
      <input id={inputId} type="text" dir="ltr" name="verification-code"
        autoComplete="one-time-code" inputMode="numeric" value={code}
        aria-describedby={hintId}
        onChange={(e) => update(e.target.value)}
        onPaste={(e) => {
          e.preventDefault();
          const text = normalizeDigits(e.clipboardData.getData("text"));
          if (text.length >= length) { update(text); return; }
          const { selectionStart, selectionEnd } = e.currentTarget;
          update(code.slice(0, selectionStart) + text + code.slice(selectionEnd));
        }}
      />
    </div>
  );
}
```

یک input بومی برای کد استفاده کن تا صفحه‌خوان یک برچسب و یک توقف Tab داشته باشد. paste کل کد، ارقام فارسی و عربی، Backspace، کد با صفر ابتدایی و `autocomplete="one-time-code"` را بررسی کن. اگر طرح بصری چند خانه دارد، آن‌ها را با CSS روی همان یک فیلد نمایش بده. تکمیل کد می‌تواند callback را صدا بزند؛ برای ارسال فرم، شرایط و پیام نتیجه را روشن کن.

:::

:::question{id="g6-u7" n="U7" level="mid" companies="Atlassian"}
#### File Explorer (درخت پوشه‌ها)

```jsx
// data: [{ id, name, children?: [...] }]
function FileExplorer({ data }) {
  const sorted = (nodes) => [...nodes].sort((a, b) =>
    Number(Array.isArray(b.children)) - Number(Array.isArray(a.children)) || a.name.localeCompare(b.name));
  return (
    <ul className="exercise-files" aria-label="فایل‌ها">
      {sorted(data).map((node) => <TreeNode key={node.id} node={node} sorted={sorted} />)}
    </ul>
  );
}
function TreeNode({ node, sorted }) {
  const [expanded, setExpanded] = useState(false);
  const isFolder = Array.isArray(node.children);
  return (
    <li>
      {isFolder ? (
        <button type="button" aria-expanded={expanded} onClick={() => setExpanded((e) => !e)}>
          <span aria-hidden="true">{expanded ? "▾" : "▸"}</span> {node.name}
        </button>
      ) : (
        <span>{node.name}</span>
      )}
      {isFolder && expanded && node.children.length > 0 && (
        <ul>
          {sorted(node.children).map((child) => (
            <TreeNode key={child.id} node={child} sorted={sorted} />))}
        </ul>
      )}
    </li>
  );
}
```

این نسخه از فهرست تودرتو و دکمه‌ی باز و بسته کردن استفاده می‌کند. Follow-up برای نسخه‌ی ARIA tree: ناوبری کامل کیبورد درخت (↑↓ بین آیتم‌های قابل دیدن، → باز کردن، ← بستن یا رفتن به والد) با roving tabindex؛ و نسخه‌ی «flat DOM» که درخت به یک لیست تخت از آیتم‌های قابل دیدن با تورفتگی بر اساس level تبدیل می‌شود (برای virtualization مفید است).

:::

:::question{id="g6-u8" n="U8" level="mid"}
#### Modal با Portal، focus trap و بستن با Esc

```jsx
function Modal({ open, onClose, title, children }) {
  const [host, setHost] = useState(null);
  const dialogRef = useRef(null);
  const headingRef = useRef(null);
  const titleId = useId();
  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    const portal = document.createElement("div");
    const siblings = [...document.body.children].filter((el) => !el.hasAttribute("inert"));
    document.body.append(portal);
    for (const el of siblings) el.setAttribute("inert", "");
    document.body.style.overflow = "hidden";
    setHost(portal);
    return () => {
      portal.remove();
      for (const el of siblings) el.removeAttribute("inert");
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [open]);

  const focusables = () => [...dialogRef.current.querySelectorAll(
    'a[href], button, input, select, textarea, [tabindex]'
  )].filter((el) => el.tabIndex >= 0 && !el.matches(":disabled, [type=hidden]") &&
    !el.closest("[hidden], [inert]") && el.getClientRects().length > 0 &&
    getComputedStyle(el).visibility === "visible");

  useEffect(() => {
    if (open && host?.isConnected) headingRef.current?.focus();
  }, [open, host]);

  if (!open || !host?.isConnected) return null;
  return createPortal(
    <div className="exercise-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="exercise-dialog" ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={titleId}
           tabIndex={-1} onKeyDown={(e) => {
             if (e.key === "Escape") { e.preventDefault(); onClose(); }
             if (e.key !== "Tab") return;
             const list = focusables();
             const first = list[0], last = list[list.length - 1];
             const focused = document.activeElement;
             if (!first || !list.includes(focused) || focused === (e.shiftKey ? first : last)) {
               e.preventDefault();
               (e.shiftKey ? last : first)?.focus();
             }
           }}>
        <h2 id={titleId} ref={headingRef} tabIndex={-1}>{title}</h2>
        {children}
        <button type="button" onClick={onClose}>بستن</button>
      </div>
    </div>,
    host,
  );
}
```

این نمونه برای یک مودال در هر لحظه است. فوکوس ابتدا به عنوان مودال می‌رود تا محتوای بلند از ابتدای پنجره خوانده شود. با Tab وارد کنترل‌ها می‌شوید و پس از بستن، فوکوس به دکمهٔ بازکننده برمی‌گردد. برای مودال‌های تودرتو و مدیریت دقیق‌تر فوکوس معمولاً از یک ابزار آماده استفاده کنید. امروز عنصر بومی `<dialog>` با `showModal()` بخش زیادی از این کار (focus trap، Esc، inert کردن پس‌زمینه، `::backdrop`) را رایگان انجام می‌دهد؛ گفتن این نکته امتیاز دارد.

:::

:::question{id="g6-u9" n="U9" level="mid" companies="Amazon (infinite scrolling)"}
#### اسکرول بی‌نهایت با IntersectionObserver

```jsx
function useInfiniteList(fetchPage) {
  const [items, setItems] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const request = useRef(null);
  const sentinelRef = useRef(null);

  useEffect(() => () => request.current?.abort(), []);
  const loadMore = useCallback(async () => {
    if (!hasMore || (request.current && !request.current.signal.aborted)) return;
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setError(null);
    try {
      const { items: next, nextCursor } = await fetchPage(cursor, { signal: controller.signal });
      if (controller.signal.aborted) return;
      setItems((prev) => [...new Map([...prev, ...next].map((p) => [p.id, p])).values()]);
      setCursor(nextCursor);
      setHasMore(nextCursor != null);
    } catch (error) {
      if (!controller.signal.aborted) setError(error ?? new Error("Page failed"));
    } finally {
      if (request.current === controller) {
        request.current = null;
        if (!controller.signal.aborted) setLoading(false);
      }
    }
  }, [cursor, hasMore, fetchPage]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || error || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) loadMore(); },
      { rootMargin: "400px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [loadMore, error, hasMore]);
  return { items, loading, error, hasMore, sentinelRef, loadMore };
}

function Feed({ fetchPage }) {
  const { items, loading, error, hasMore, sentinelRef, loadMore } = useInfiniteList(fetchPage);
  return (
    <>
      <ul>{items.map((p) => <li key={p.id}>{p.title}</li>)}</ul>
      <p role="status" aria-atomic="true">{loading ? "در حال بارگذاری…" :
        !hasMore ? "مطلب دیگری نیست." : items.length ? `${items.length} مطلب بارگذاری شد.` : ""}</p>
      {error && <p role="alert">بارگذاری صفحه ناموفق بود.</p>}
      <button type="button" aria-disabled={loading || !hasMore}
              onClick={() => { if (!loading && hasMore) loadMore(); }}>
        {error ? "تلاش دوباره" : "نمایش بیشتر"}
      </button>
      {hasMore && <div ref={sentinelRef} />}
    </>
  );
}
```

:::

:::question{id="g6-u10" n="U10" level="basic" companies="سبک Amazon و Spotify"}
#### Star Rating با Vanilla JS (بدون فریم‌ورک)

```js
function createStarRating(container, { max = 5, value = 0, onChange } = {}) {
  let current = value, hover = 0;
  const controller = new AbortController();
  const stars = Array.from({ length: max }, (_, i) => {
    const star = document.createElement("button");
    star.type = "button";
    star.setAttribute("role", "radio");
    star.setAttribute("aria-label", `${i + 1} ستاره`);
    star.dataset.value = String(i + 1);
    return star;
  });
  container.classList.add("exercise-stars");
  container.replaceChildren(...stars);

  function render() {
    stars.forEach((star, i) => {
      const rating = i + 1;
      star.textContent = rating <= (hover || current) ? "★" : "☆";
      star.setAttribute("aria-checked", String(rating === current));
      star.tabIndex = rating === (current || 1) ? 0 : -1;
    });
  }
  function select(rating) {
    const changed = current !== rating;
    current = rating;
    render();
    stars[rating - 1].focus();
    if (changed) onChange?.(rating);
  }
  const options = { signal: controller.signal };
  container.addEventListener("click", (e) => {
    const star = e.target.closest("button[data-value]");
    if (star && stars.includes(star)) select(Number(star.dataset.value));
  }, options);
  container.addEventListener("mouseover", (e) => {
    const star = e.target.closest("button[data-value]");
    if (star && stars.includes(star)) { hover = Number(star.dataset.value); render(); }
  }, options);
  container.addEventListener("mouseleave", () => { hover = 0; render(); }, options);
  container.addEventListener("keydown", (e) => {
    const i = stars.indexOf(e.target);
    if (i < 0) return;
    const right = getComputedStyle(container).direction === "rtl" ? -1 : 1;
    const steps = { ArrowRight: right, ArrowDown: 1, ArrowLeft: -right, ArrowUp: -1 };
    const step = Object.hasOwn(steps, e.key) ? steps[e.key] : undefined;
    if (step === undefined) return;
    e.preventDefault();
    hover = 0;
    select((i + step + max) % max + 1);
  }, options);
  render();
  return { getValue: () => current, destroy: () => { controller.abort(); container.replaceChildren(); } };
}

// <div id="rating" role="radiogroup" aria-label="امتیاز"></div>
// createStarRating(document.getElementById("rating"), { onChange: console.log });
```

در این نمونه دکمه‌ها یک بار ساخته می‌شوند. تغییر متن و attribute فوکوس را حفظ می‌کند. با `destroy()` هم listenerها و هم دکمه‌ها حذف می‌شوند.

:::

:::question{id="g6-u11" n="U11" level="mid" companies="Amazon (like button)"}
#### دکمه‌ی لایک با به‌روزرسانی خوش‌بینانه

```jsx
function LikeButton(props) {
  return <LikeToggle key={props.postId} {...props} />;
}

function LikeToggle({ postId, initialLiked, initialCount }) {
  const [liked, setLiked] = useState(initialLiked);
  const [count, setCount] = useState(initialCount);
  const [error, setError] = useState(null);
  const pending = useRef(false);
  const [saving, setSaving] = useState(false);
  const toggle = async () => {
    if (pending.current) return;                     // ignore double clicks while in flight
    pending.current = true;
    setSaving(true);
    const prev = { liked, count };
    const nextLiked = !liked;
    setLiked(nextLiked);                             // optimistic
    setCount((c) => c + (nextLiked ? 1 : -1));
    setError(null);
    try {
      const res = await fetch(`/api/posts/${postId}/like`, { method: nextLiked ? "POST" : "DELETE" });
      if (!res.ok) throw new Error();
      if (res.status === 204) return; // the API returned no body
      const data = await res.json();
      setLiked(data.liked ?? nextLiked);
      setCount(data.likeCount);                      // reconcile with server truth
    } catch {
      setLiked(prev.liked);                          // rollback
      setCount(prev.count);
      setError("ثبت پسندیدن انجام نشد. دوباره تلاش کنید.");
    } finally {
      pending.current = false;
      setSaving(false);
    }
  };
  return (
    <>
      <button type="button" aria-pressed={liked} aria-disabled={saving} onClick={toggle}>
        <span aria-hidden="true">{liked ? "♥" : "♡"} </span>پسندیدن
      </button>
      <span role="status" aria-atomic="true">{count} پسند</span>
      {error && <span role="alert">{error}</span>}
    </>
  );
}
```

:::

:::question{id="g6-u12" n="U12" level="mid" companies="Uber"}
#### Grid Lights (روشن کردن خانه‌ها و خاموش شدن به ترتیب معکوس)

صورت رایج: گرید ۳×۳ بدون خانه‌ی وسط؛ با کلیک خانه‌ها روشن می‌شوند و وقتی همه روشن شدند، به ترتیب معکوس کلیک با فاصله‌ی زمانی خاموش می‌شوند.

```jsx
const CONFIG = [[1, 1, 1], [1, 0, 1], [1, 1, 1]];
function GridLights() {
  const [order, setOrder] = useState([]);           // indices in activation order
  const [deactivating, setDeactivating] = useState(false);
  const total = CONFIG.flat().filter(Boolean).length;
  useEffect(() => {
    if (!deactivating) return;
    if (order.length === 0) { setDeactivating(false); return; }
    const t = setTimeout(() => setOrder((o) => o.slice(0, -1)), 300);  // pop last
    return () => clearTimeout(t);
  }, [deactivating, order]);
  const activate = (i) => {
    if (deactivating || order.includes(i)) return;
    const next = [...order, i];
    setOrder(next);
    if (next.length === total) setDeactivating(true);
  };
  return (
    <>
    <div className="exercise-grid">
      {CONFIG.flat().map((on, i) =>
        on ? (
          <button type="button" key={i} aria-label={`ردیف ${Math.floor(i / 3) + 1}، ستون ${i % 3 + 1}`}
                  aria-pressed={order.includes(i)} aria-disabled={deactivating}
                  onClick={() => activate(i)}>
            <span aria-hidden="true">{order.includes(i) ? "●" : "○"}</span>
          </button>
        ) : <span key={i} aria-hidden="true" />
      )}
    </div>
    <p role="status">{deactivating ? "خانه‌ها به ترتیب معکوس خاموش می‌شوند." : "شبکه آماده است."}</p>
    </>
  );
}
```

در زمان خاموش شدن، دکمه‌ها با `aria-disabled` در دسترس فوکوس می‌مانند و handler جلوی تغییر را می‌گیرد. نشانهٔ پر و خالی در کنار `aria-pressed` وضعیت را بدون اتکا به رنگ نشان می‌دهد.

:::

:::question{id="g6-u13" n="U13" level="senior"}
#### لیست مجازی (virtualized) با ارتفاع ثابت

```jsx
function VirtualList({
  items, itemHeight = 40, height = 400, overscan = 5, renderItem,
  label = "فهرست نتایج", pageSize = 100,
}) {
  const regionId = useId();
  const [scrollTop, setScrollTop] = useState(0);
  const [focusedId, setFocusedId] = useState(null);
  const [paged, setPaged] = useState(false);
  const [page, setPage] = useState(0);
  const viewport = useRef(null);
  const maxScroll = Math.max(0, items.length * itemHeight - height);
  const offset = Math.min(scrollTop, maxScroll);
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const currentPage = Math.min(page, pageCount - 1);
  const start = paged ? currentPage * pageSize : Math.max(0, Math.floor(offset / itemHeight) - overscan);
  const end = paged ? Math.min(items.length, start + pageSize)
    : Math.min(items.length, Math.ceil((offset + height) / itemHeight) + overscan);
  const indices = Array.from({ length: end - start }, (_, i) => start + i);
  const focused = useMemo(() => focusedId === null ? -1 : items.findIndex((item) => item.id === focusedId),
    [items, focusedId]);

  // اگر کاربر اسکرول کند، ردیف دارای فوکوس همچنان در DOM می‌ماند.
  if (!paged && focused >= 0) {
    if (focused >= 0 && focused < start) indices.unshift(focused);
    if (focused >= end) indices.push(focused);
  }

  return (
    <>
      <button type="button" aria-controls={regionId} onClick={() => {
        if (viewport.current) viewport.current.scrollTop = 0;
        setScrollTop(0);
        setPage(0);
        setPaged((value) => !value);
      }}>{paged ? "نمایش پنجره‌ای" : "نمایش صفحه‌بندی‌شده"}</button>
      <div ref={viewport} id={regionId} className="exercise-list"
           role="region" aria-label={label} tabIndex={0}
           style={paged ? undefined : { height }}
           onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
           onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setFocusedId(null); }}>
        <ul role="list" style={paged ? undefined : { height: items.length * itemHeight, position: "relative" }}>
          {indices.map((i) => {
            const item = items[i];
            return (
              <li key={item.id} aria-posinset={i + 1} aria-setsize={items.length}
                  onFocus={() => setFocusedId(item.id)}
                  style={paged ? undefined : {
                    position: "absolute", top: i * itemHeight, height: itemHeight, insetInline: 0,
                  }}>
                {renderItem(item, i)}
              </li>
            );
          })}
        </ul>
      </div>
      {paged && (
        <div className="exercise-pager">
          <button type="button" aria-disabled={currentPage === 0}
                  onClick={() => { if (currentPage > 0) setPage(currentPage - 1); }}>قبلی</button>
          <span role="status">صفحهٔ {currentPage + 1} از {pageCount}</span>
          <button type="button" aria-disabled={currentPage + 1 >= pageCount}
                  onClick={() => { if (currentPage + 1 < pageCount) setPage(currentPage + 1); }}>بعدی</button>
        </div>
      )}
    </>
  );
}
```

با ۱۰۰٬۰۰۰ آیتم، حالت پنجره‌ای فقط حدود ۲۰ ردیف و در صورت نیاز ردیف دارای فوکوس را در DOM می‌گذارد. برای خواندن پیوسته با صفحه‌خوان یا وقتی که حرکت میان ردیف‌ها مهم‌تر است، حالت صفحه‌بندی‌شده همهٔ ردیف‌های صفحه را در جریان عادی DOM می‌گذارد. شمارهٔ هر آیتم و اندازهٔ کل فهرست را با `aria-posinset` و `aria-setsize` مشخص کن. برای ارتفاع متغیر باید ارتفاع ردیف‌ها را اندازه بگیری و موقعیت را با جمع پیشوندی و جست‌وجوی دودویی پیدا کنی.

:::
