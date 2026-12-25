---
title: "سوال‌های UI Coding"
order: 6
part: 6
description: "کامپوننت‌هایی که در مصاحبه‌ها از صفر ساخته می‌شوند، با کد React (و یک نمونه‌ی Vanilla JS)، دسترس‌پذیری و follow-up‌های رایج."
---

:::note
#### چک‌لیست هر سوال UI

۱) state را کمینه و منبع حقیقت را واحد نگه دارید. ۲) حالت‌های loading، خالی و خطا. ۳) کیبورد و ARIA. ۴) props قابل تنظیم برای استفاده‌ی مجدد. ۵) پاک‌سازی تایمر و listener. ۶) اگر Vanilla خواستند: ساختار DOM، event delegation و یک تابع `render()`.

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
              <button
                ref={(el) => (headerRefs.current[i] = el)}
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
function Tabs({ tabs, defaultIndex = 0, syncWithUrl = false }) {
  const [active, setActive] = useState(() => {
    if (!syncWithUrl) return defaultIndex;
    const fromUrl = new URLSearchParams(location.search).get("tab");
    const i = tabs.findIndex((t) => t.id === fromUrl);
    return i === -1 ? defaultIndex : i;
  });
  const refs = useRef([]);
  const baseId = useId();
  const select = (i) => {
    setActive(i);
    refs.current[i]?.focus();
    if (syncWithUrl) {
      const url = new URL(location.href);
      url.searchParams.set("tab", tabs[i].id);
      history.replaceState(null, "", url);
    }
  };
  const onKeyDown = (e) => {
    const n = tabs.length;
    const map = { ArrowRight: active + 1, ArrowLeft: active - 1, Home: 0, End: n - 1 }; if (e.key in map) { e.preventDefault(); select((map[e.key] + n) % n); }
  };
  // note: in RTL, swap ArrowRight/ArrowLeft
  return (
    <div>
      <div role="tablist" aria-label="Sections" onKeyDown={onKeyDown}>
        {tabs.map((t, i) => (
          <button
            key={t.id}
            ref={(el) => (refs.current[i] = el)}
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

```js
function Autocomplete({ fetchSuggestions, onSelect, minLength = 2, debounceMs = 250 }) {const [query, setQuery] = useState("");
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("idle");      // idle | loading | error | success const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const cache = useRef(new Map());
  const listId = useId();
  useEffect(() => {
    const q = query.trim();
    if (q.length < minLength) { setItems([]); setStatus("idle"); return; }
    if (cache.current.has(q)) { setItems(cache.current.get(q)); setStatus("success"); return; }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setStatus("loading");
      try {
        const result = await fetchSuggestions(q, { signal: controller.signal });
        cache.current.set(q, result);
        setItems(result);
        setStatus("success");
        setActiveIndex(-1);
      } catch (err) {
        if (err.name !== "AbortError") setStatus("error");
      }
    }, debounceMs);
    return () => { clearTimeout(timer); controller.abort(); };  // cancels stale requests}, [query, minLength, debounceMs, fetchSuggestions]);
  const choose = (item) => {
    setQuery(item.label);
    setOpen(false);
    onSelect?.(item);
  };
  const onKeyDown = (e) => {
    if (!open && e.key === "ArrowDown") { setOpen(true); return; }
    if (e.key === "ArrowDown") { e.preventDefault(); setActiveIndex((i) => Math.min(i + 1, items.length - 1)); }
    if (e.key === "ArrowUp")   { e.preventDefault(); setActiveIndex((i) => Math.max(i - 1, 0)); }
    if (e.key === "Enter" && activeIndex >= 0) { e.preventDefault();
choose(items[activeIndex]); }
    if (e.key === "Escape") setOpen(false);
  };
  const showList = open && query.trim().length >= minLength;
  return (
    <div className="ac">
      <input
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined} value={query}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
        onKeyDown={onKeyDown}
        onBlur={() => setTimeout(() => setOpen(false), 100)}  // allow click on option />
      {showList && (
        <ul role="listbox" id={listId}>
          {status === "loading" && <li aria-live="polite">Loading…</li>}
          {status === "error" && <li role="alert">Something went wrong</li>}
          {status === "success" && items.length === 0 && <li>No results</li>}
          {items.map((item, i) => (
            <li key={item.id} id={`${listId}-${i}`} role="option" aria-selected={i === activeIndex}
                onMouseDown={(e) => e.preventDefault()} onClick={() => choose(item)}>
              <Highlight text={item.label} query={query} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
function Highlight({ text, query }) {
  const i = text.toLowerCase().indexOf(query.toLowerCase());
  if (i === -1 || !query) return text;
  return <>{text.slice(0, i)}<mark>{text.slice(i, i + query.length)}</mark>{text.slice(i + query.length)}</>;
}
```

سه نکته‌ی اصلی که مصاحبه‌کننده دنبالش است: **debounce** (تایمر در effect با cleanup)، **race condition** (abort در cleanup تا جواب کهنه state را بازنویسی نکند)، و **کش**. `fetchSuggestions` باید از والد پایدار (memo‌شده) بیاید

وگرنه effect بی‌دلیل اجرا می‌شود.

:::

:::question{id="g6-u4" n="U4" level="mid" companies="Shopify، Netflix"}
#### Data Table با صفحه‌بندی، مرتب‌سازی و فیلتر

```jsx
function DataTable({ rows, columns, pageSizeOptions = [5, 10, 20] }) {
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
    if (sort.key) {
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
  const safePage = Math.min(page, pageCount - 1);         // stay valid after filtering const visible = processed.slice(safePage * pageSize, (safePage + 1) * pageSize);
  const toggleSort = (key) =>
    setSort((s) => ({ key, dir: s.key === key && s.dir === "asc" ? "desc" : "asc" })); return (
    <div>
      <input placeholder="Filter…" aria-label="Filter rows" value={filter}
             onChange={(e) => { setFilter(e.target.value); setPage(0); }} />
      <table>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} aria-sort={sort.key === c.key ? (sort.dir === "asc" ?
"ascending" : "descending") : "none"}>
                <button onClick={() => toggleSort(c.key)}>{c.label}</button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {visible.length === 0
            ? <tr><td colSpan={columns.length}>No data</td></tr>
            : visible.map((r) => (
                <tr key={r.id}>{columns.map((c) => <td key={c.key}>{c.render ?
c.render(r) : r[c.key]}</td>)}</tr>
              ))}
        </tbody>
      </table>
      <div className="pager">
        <select value={pageSize} aria-label="Rows per page"
                onChange={(e) => { setPageSize(Number(e.target.value)); setPage(0); }}> {pageSizeOptions.map((n) => <option key={n} value={n}>{n} / page</option>)}
        </select>
        <button disabled={safePage === 0} onClick={() => setPage(safePage -
1)}>Prev</button>
        <span>Page {safePage + 1} of {pageCount}</span>
        <button disabled={safePage >= pageCount - 1} onClick={() => setPage(safePage + 1)}>Next</button>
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
function Carousel({ images, defaultDuration = 3000 }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = images.length;
  const go = useCallback((i) => setIndex(((i % n) + n) % n), [n]);
  useEffect(() => {
    if (paused || n < 2) return;
    const duration = images[index].duration ?? defaultDuration;   // per-slide duration const t = setTimeout(() => go(index + 1), duration);          // setTimeout, not
setInterval
    return () => clearTimeout(t);
  }, [index, paused, n, images, defaultDuration, go]);
  if (n === 0) return null;
  return (
    <section aria-roledescription="carousel" aria-label="Photos"
             onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}
             onKeyDown={(e) => {
               if (e.key === "ArrowRight") go(index + 1);
               if (e.key === "ArrowLeft") go(index - 1);
             }}>
      <div aria-live={paused ? "polite" : "off"}>
        <img src={images[index].src} alt={images[index].alt} width="600" height="400" /> <p>{index + 1} / {n}</p>
      </div>
      <button aria-label="Previous slide" onClick={() => go(index - 1)}>‹</button>
      <button aria-label="Next slide" onClick={() => go(index + 1)}>›</button>
      <button onClick={() => setPaused((p) => !p)}>{paused ? "Play" : "Pause"}</button> <div role="group" aria-label="Choose slide">
        {images.map((img, i) => (
          <button key={img.src} aria-label={`Slide ${i + 1}`} aria-current={i === index} onClick={() => go(i)} />
        ))}
      </div>
    </section>
  );
}
```

چرا setTimeout و نه setInterval؟ چون با مدت متغیر هر اسلاید و با کلیک دستی کاربر، تایمر باید از نو شروع شود؛ effect با وابستگی `index` این را خودکار انجام می‌دهد. Follow-up: پیش‌بارگذاری تصویر بعدی، swipe لمسی، اسلاید بی‌نهایت با انیمیشن، احترام به prefers-reduced-motion.

:::

:::question{id="g6-u6" n="U6" level="senior" companies="Stripe"}
#### Auth Code Input (کد تأیید ۶ رقمی)

```js
function CodeInput({ length = 6, onComplete }) {
  const [digits, setDigits] = useState(() => Array(length).fill(""));
  const refs = useRef([]);
  const focus = (i) => refs.current[Math.max(0, Math.min(i, length - 1))]?.focus();
  const update = (next) => {
    setDigits(next);
    if (next.every((d) => d !== "")) onComplete?.(next.join(""));
  };
  const onChange = (i, value) => {
    const chars = value.replace(/\D/g, "");          // digits only
    if (!chars) return;
    const next = [...digits];
    for (let k = 0; k < chars.length && i + k < length; k++) next[i + k] = chars[k]; //typing or autofill
    update(next);
    focus(i + chars.length);
  };
  const onKeyDown = (i, e) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      const next = [...digits];
      if (next[i]) next[i] = "";
      else if (i > 0) { next[i - 1] = ""; focus(i - 1); }
      setDigits(next);
    }
    if (e.key === "ArrowLeft") focus(i - 1);
    if (e.key === "ArrowRight") focus(i + 1);
  };
  const onPaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
    if (!pasted) return;
    const next = Array(length).fill("").map((_, k) => pasted[k] ?? "");
    update(next);
    focus(pasted.length);
  };
  return (
    <fieldset dir="ltr">
      <legend>Enter the {length}-digit code</legend>
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => (refs.current[i] = el)}
          value={d}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}   // SMS autofill on mobile maxLength={length}                                  // allow autofill of the whole code
          aria-label={`Digit ${i + 1}`}
          onChange={(e) => onChange(i, e.target.value)}
          onKeyDown={(e) => onKeyDown(i, e)}
          onPaste={onPaste}
          onFocus={(e) => e.target.select()}
        />
      ))}
    </fieldset>
  );
}
```

موارد مرزی که امتیاز می‌آورند: paste کل کد، autofill پیامک با `autocomplete="one-time-code"`، Backspace روی خانه‌ی خالی، فقط ارقام، `dir="ltr"` در صفحه‌ی فارسی، و ارسال خودکار وقتی کامل شد.

:::

:::question{id="g6-u7" n="U7" level="mid" companies="Atlassian"}
#### File Explorer (درخت پوشه‌ها)

```jsx
// data: [{ id, name, children?: [...] }]
function FileExplorer({ data }) {
  const sorted = (nodes) =>
    [...nodes].sort((a, b) =>
      Boolean(b.children) - Boolean(a.children) || a.name.localeCompare(b.name)); //
folders first
  return (
    <ul role="tree" aria-label="Files">
      {sorted(data).map((node) => <TreeNode key={node.id} node={node} level={1} sorted= {sorted} />)}
    </ul>
  );
}
function TreeNode({ node, level, sorted }) {
  const [expanded, setExpanded] = useState(false);
  const isFolder = Array.isArray(node.children);
  return (
    <li role="treeitem" aria-level={level} aria-expanded={isFolder ? expanded :
undefined}>
      {isFolder ? (
        <button onClick={() => setExpanded((e) => !e)}>
          {expanded ? "▾" : "▸"} {node.name}
        </button>
      ) : (
        <span>{node.name}</span>
      )}
      {isFolder && expanded && node.children.length > 0 && (
        <ul role="group">
          {sorted(node.children).map((child) => (
            <TreeNode key={child.id} node={child} level={level + 1} sorted={sorted} />))}
        </ul>
      )}
    </li>
  );
}
```

Follow-up‌ها (همان III و II سوال): ناوبری کامل کیبورد درخت (↑↓ بین آیتم‌های قابل دیدن، → باز کردن، ← بستن یا رفتن به والد) با roving tabindex؛ و نسخه‌ی «flat DOM» که درخت به یک لیست تخت از آیتم‌های قابل دیدن با تورفتگی بر اساس level تبدیل می‌شود (برای virtualization مفید است).

:::

:::question{id="g6-u8" n="U8" level="mid"}
#### Modal با Portal، focus trap و بستن با Esc

```js
function Modal({ open, onClose, title, children }) {
  const dialogRef = useRef(null);
  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement;
    const dialog = dialogRef.current;
    const focusables = () => dialog.querySelectorAll(
      'a[href], button:not([disabled]), input, select, textarea,
[tabindex]:not([tabindex="-1"])');
    (focusables()[0] ?? dialog).focus();
    document.body.style.overflow = "hidden";             // lock background scroll
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key !== "Tab") return;
      const list = focusables();
      if (list.length === 0) return;
      const first = list[0], last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault();
last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault();
first.focus(); }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
      previouslyFocused?.focus();                         // restore focus
    };
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <div className="backdrop" onClick={onClose}>
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="modal-title" tabIndex={-1} onClick={(e) => e.stopPropagation()}>
        <h2 id="modal-title">{title}</h2>
        {children}
        <button onClick={onClose}>Close</button>
      </div>
    </div>,
    document.body,
  );
}
```

امروز عنصر بومی `<dialog>` با `showModal()` بخش زیادی از این کار (focus trap، Esc، inert کردن پس‌زمینه، `::backdrop`) را رایگان انجام می‌دهد؛ گفتن این نکته امتیاز دارد.

:::

:::question{id="g6-u9" n="U9" level="mid" companies="Amazon (infinite scrolling)"}
#### اسکرول بی‌نهایت با IntersectionObserver

```js
function useInfiniteList(fetchPage) {
  const [items, setItems] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const loadingRef = useRef(false);                    // sync guard against double-
trigger
  const loadMore = useCallback(async () => {
    if (loadingRef.current || !hasMore) return;
    loadingRef.current = true; setLoading(true);
    try {
      const { items: next, nextCursor } = await fetchPage(cursor);
      setItems((prev) => [...prev, ...next]);
      setCursor(nextCursor);
      setHasMore(Boolean(nextCursor));
    } finally {
      loadingRef.current = false; setLoading(false);
    }
  }, [cursor, hasMore, fetchPage]);
  const sentinelRef = useRef(null);
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && loadMore(),
      { rootMargin: "400px" },                         // prefetch before reaching the end
    );
    io.observe(el);
    return () => io.disconnect();
  }, [loadMore]);
  return { items, loading, hasMore, sentinelRef };
}
function Feed({ fetchPage }) {
  const { items, loading, hasMore, sentinelRef } = useInfiniteList(fetchPage);
  return (
    <>
      <ul>{items.map((p) => <li key={p.id}>{p.title}</li>)}</ul>
      {loading && <p role="status">Loading…</p>}
      {hasMore ? <div ref={sentinelRef} /> : <p>No more posts</p>}
    </>
  );
}
```

:::

:::question{id="g6-u10" n="U10" level="basic" companies="سبک Amazon و Spotify"}
#### Star Rating با Vanilla JS (بدون فریم‌ورک)

```jsx
<div id="rating" role="radiogroup" aria-label="Rating"></div>
function createStarRating(container, { max = 5, value = 0, onChange } = {}) {
  let current = value, hover = 0;
  function render() {
    container.innerHTML = "";                       // simple full re-render
    for (let i = 1; i <= max; i++) {
      const star = document.createElement("button");
      star.type = "button";
      star.textContent = i <= (hover || current) ? "★" : "☆";
      star.setAttribute("role", "radio");
      star.setAttribute("aria-checked", String(i === current));
      star.setAttribute("aria-label", `${i} star${i > 1 ? "s" : ""}`);
      star.tabIndex = i === (current || 1) ? 0 : -1;
      star.dataset.value = String(i);
      container.appendChild(star);
    }
  }
  // event delegation: one listener per event type on the container
  container.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-value]");
    if (!btn) return;
    current = Number(btn.dataset.value);
    render();
    onChange?.(current);
  });
  container.addEventListener("mouseover", (e) => {
    const btn = e.target.closest("button[data-value]");
    hover = btn ? Number(btn.dataset.value) : 0;
    render();
  });
  container.addEventListener("mouseleave", () => { hover = 0; render(); });
  container.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowUp") current = Math.min(max, current + 1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") current = Math.max(1,
current - 1);
    else return;
    e.preventDefault();
    render();
    container.querySelector(`[data-value="${current}"]`).focus();
    onChange?.(current);
  });
  render();
  return { getValue: () => current };
}
createStarRating(document.getElementById("rating"), { onChange: (v) => console.log(v) });
```

در Vanilla JS نشان دادن الگوی «state + render + event delegation» مهم‌تر از جزئیات است. بهینه‌سازی بعدی: به جای ساختن دوباره‌ی DOM فقط متن و attribute را به‌روز کنید.

:::

:::question{id="g6-u11" n="U11" level="mid" companies="Amazon (like button)"}
#### دکمه‌ی لایک با به‌روزرسانی خوش‌بینانه

```js
function LikeButton({ postId, initialLiked, initialCount }) {
  const [liked, setLiked] = useState(initialLiked);
  const [count, setCount] = useState(initialCount);
  const [error, setError] = useState(null);
  const pending = useRef(false);
  const toggle = async () => {
    if (pending.current) return;                     // ignore double clicks while in flight
    pending.current = true;
    const prev = { liked, count };
    const nextLiked = !liked;
    setLiked(nextLiked);                             // optimistic
    setCount((c) => c + (nextLiked ? 1 : -1));
    setError(null);
    try {
      const res = await fetch(`/api/posts/${postId}/like`, { method: nextLiked ? "POST" : "DELETE" });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setCount(data.likeCount);                      // reconcile with server truth
    } catch {
      setLiked(prev.liked);                          // rollback
      setCount(prev.count);
      setError("Could not update like. Try again.");
    } finally {
      pending.current = false;
    }
  };
  return (
    <>
      <button aria-pressed={liked} onClick={toggle}>{liked ? "♥ Liked" : "♡ Like"} ·
{count}</button>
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
    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 60px)", gap: 8 }}>
      {CONFIG.flat().map((on, i) =>
        on ? (
          <button key={i} aria-label={`Cell ${i}`} aria-pressed={order.includes(i)}
                  disabled={deactivating} onClick={() => activate(i)}
                  style={{ height: 60, background: order.includes(i) ? "#0bbf6a" : "#fff"}} />
        ) : <span key={i} />
      )}
    </div>
  );
}
```

:::

:::question{id="g6-u13" n="U13" level="senior"}
#### لیست مجازی (virtualized) با ارتفاع ثابت

```jsx
function VirtualList({ items, itemHeight = 40, height = 400, overscan = 5, renderItem }) {
  const [scrollTop, setScrollTop] = useState(0);
  const start = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
  const end = Math.min(items.length, Math.ceil((scrollTop + height) / itemHeight) +
overscan);
  return (
    <div style={{ height, overflowY: "auto" }} onScroll={(e) =>
setScrollTop(e.currentTarget.scrollTop)}>
      <div style={{ height: items.length * itemHeight, position: "relative" }}>
        {items.slice(start, end).map((item, k) => {
          const i = start + k;
          return (
            <div key={item.id} style={{ position: "absolute", top: i * itemHeight,
height: itemHeight, insetInline: 0 }}>
              {renderItem(item, i)}
            </div>
          );
        })}
      </div>
    </div>
  );
}
```

با ۰۰۰٬۱۰۰ آیتم فقط حدود ۲۰ گره در DOM هست. برای ارتفاع متغیر باید ارتفاع هر آیتم بعد از رندر اندازه‌گیری و کش شود و موقعیت‌ها با جمع پیشوندی (prefix sum) و جست‌وجوی دودویی پیدا شوند.

:::
