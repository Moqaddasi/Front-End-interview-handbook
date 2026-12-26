// @ts-nocheck
/*
 * Interactive visualisations (vanilla DOM). Ported as-is from the original single-file handbook.
 * Each entry in VIZ receives the stage element and may return { visible(), hidden() } hooks.
 * Mounted lazily by src/components/Viz.tsx when the figure scrolls into view.
 */
/* ===== هسته‌ی تصویرهای تعاملی ===== */
const VIZ = {};
const RM = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const faN = (n) => Number(n).toLocaleString("fa-IR");
const el = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") e.className = v;
    else if (k === "text") e.textContent = v;
    else if (k === "html") e.innerHTML = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v);
  }
  for (const c of kids) if (c != null) e.append(c);
  return e;
};
/* جدا کردن کلمه‌های لاتین در متن فارسی تا ترتیب جمله به هم نریزد */
const RUNX = /[0-9]*[A-Za-z][A-Za-z0-9_\-+#./@&'=()\[\]:]*(?:[ ]+[0-9]*[A-Za-z0-9][A-Za-z0-9_\-+#./@&'=()\[\]:]*)*/g;
function B(html) {
  let inCode = 0;
  return String(html).split(/(<[^>]+>)/).map((part) => {
    if (part.startsWith("<")) {
      if (/^<(code|bdi)\b/i.test(part)) inCode++;
      else if (/^<\/(code|bdi)>/i.test(part)) inCode = Math.max(0, inCode - 1);
      return part;
    }
    if (inCode || !/[\u0600-\u06FF]/.test(part) && !/[A-Za-z]/.test(part)) return part;
    return part.replace(RUNX, (m) => {
      let t = m;
      const cnt = (x, c) => x.split(c).length - 1;
      while (/[.,:;]$/.test(t) || (t.endsWith(")") && cnt(t, "(") < cnt(t, ")"))) t = t.slice(0, -1);
      return `<bdi>${t}</bdi>` + m.slice(t.length);
    });
  }).join("");
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* پخش‌کننده‌ی قدم‌به‌قدم: steps آرایه‌ای از {say, ...state}؛ render(step, i) صحنه را می‌سازد */
function stepper(root, steps, render, { interval = 2200, auto = true } = {}) {
  let i = 0, timer = null, started = false;
  const say = el("p", { class: "vz-say", "aria-live": "polite" });
  const count = el("span", { class: "vz-count" });
  const bPrev = el("button", { type: "button", class: "vz-b", text: "قبلی" });
  const bPlay = el("button", { type: "button", class: "vz-b vz-play", text: "پخش" });
  const bNext = el("button", { type: "button", class: "vz-b", text: "بعدی" });
  const bReset = el("button", { type: "button", class: "vz-b", text: "از اول" });
  const dots = el("div", { class: "vz-dots", "aria-hidden": "true" });
  steps.forEach((_, k) => dots.append(el("i", { onclick: () => go(k) })));
  const bar = el("div", { class: "vz-ctl" }, bReset, bPrev, bPlay, bNext, count, dots);
  root.append(say, bar);
  function go(k) {
    i = Math.max(0, Math.min(steps.length - 1, k));
    render(steps[i], i);
    say.innerHTML = B(steps[i].say);
    count.textContent = `${faN(i + 1)} از ${faN(steps.length)}`;
    [...dots.children].forEach((d, k2) => d.classList.toggle("on", k2 <= i));
    bPrev.disabled = i === 0; bNext.disabled = i === steps.length - 1;
  }
  function stop() { clearInterval(timer); timer = null; bPlay.textContent = "پخش"; }
  function play() {
    if (i === steps.length - 1) go(0);
    bPlay.textContent = "توقف";
    timer = setInterval(() => { if (i >= steps.length - 1) return stop(); go(i + 1); }, interval);
  }
  bPlay.onclick = () => (timer ? stop() : play());
  bNext.onclick = () => { stop(); go(i + 1); };
  bPrev.onclick = () => { stop(); go(i - 1); };
  bReset.onclick = () => { stop(); go(0); };
  go(0);
  return {
    go, stop,
    visible() { if (!started && auto && !RM) { started = true; play(); } },
    hidden() { stop(); },
  };
}

/* ---------- ۱. Scope chain و closure ---------- */
VIZ["scope-chain"] = (stage) => {
  const code = [
    "function makeCounter() {",
    "  let count = 0;",
    "  return function inc() { count++; return count; };",
    "}",
    "const c1 = makeCounter();",
    "const c2 = makeCounter();",
    "c1(); c1(); c2();",
  ];
  const S = [
    { say: "شروع: فقط محیط <b>global</b> وجود دارد. تابع <code>makeCounter</code> در فاز ساخت کامل ثبت شده؛ <code>c1</code> و <code>c2</code> هنوز در TDZ هستند.", line: -1, stack: ["global"], envs: [], c1: "TDZ", c2: "TDZ" },
    { say: "<code>makeCounter()</code> صدا زده می‌شود: یک execution context روی stack می‌رود و محیط تازه‌ی <b>E1</b> با <code>count = 0</code> ساخته می‌شود. تابع <code>inc</code> هم ساخته می‌شود و به E1 اشاره دارد.", line: 4, stack: ["global", "makeCounter()"], envs: [{ n: "E1", count: 0, fresh: true }], fns: [{ n: "inc#1", env: "E1", fresh: true }], c1: "TDZ", c2: "TDZ" },
    { say: "تابع برمی‌گردد و context آن از stack برداشته می‌شود، ولی <b>E1 زنده می‌ماند</b>، چون <code>c1</code> (همان inc#1) هنوز به آن اشاره دارد. garbage collector فقط چیزی را پاک می‌کند که دیگر ارجاعی ندارد.", line: 4, stack: ["global"], envs: [{ n: "E1", count: 0, alive: true }], fns: [{ n: "inc#1", env: "E1" }], c1: "inc#1", c2: "TDZ" },
    { say: "فراخوانی دوم همه چیز را <b>از نو</b> می‌سازد: محیط جدید <b>E2</b> با <code>count</code> خودش، و تابع <code>inc</code> جدیدی که به E2 اشاره دارد. دو شمارنده کاملاً مستقل‌اند.", line: 5, stack: ["global"], envs: [{ n: "E1", count: 0 }, { n: "E2", count: 0, fresh: true }], fns: [{ n: "inc#1", env: "E1" }, { n: "inc#2", env: "E2", fresh: true }], c1: "inc#1", c2: "inc#2" },
    { say: "<code>c1()</code>: محیط خود inc خالی است. موتور از اشاره‌گر <b>outer</b> به E1 می‌رود، <code>count</code> را آنجا پیدا می‌کند و ۱ می‌کند. این همان <b>scope chain</b> است.", line: 6, stack: ["global", "inc#1()"], envs: [{ n: "E1", count: 1, hit: true }, { n: "E2", count: 0 }], fns: [{ n: "inc#1", env: "E1", hit: true }, { n: "inc#2", env: "E2" }], c1: "inc#1", c2: "inc#2", look: "E1" },
    { say: "<code>c1()</code> دوباره: همان E1، پس <code>count</code> برابر ۲ می‌شود. closure به <b>خود متغیر</b> اشاره دارد، نه به یک کپی از مقدار.", line: 6, stack: ["global", "inc#1()"], envs: [{ n: "E1", count: 2, hit: true }, { n: "E2", count: 0 }], fns: [{ n: "inc#1", env: "E1", hit: true }, { n: "inc#2", env: "E2" }], c1: "inc#1", c2: "inc#2", look: "E1" },
    { say: "<code>c2()</code> به E2 می‌رود و <code>count</code> آن ۱ می‌شود؛ E1 دست نمی‌خورد. هر فراخوانی تابع بیرونی، closure مستقل خودش را دارد؛ مثل هر نمونه‌ی یک custom hook در React.", line: 6, stack: ["global", "inc#2()"], envs: [{ n: "E1", count: 2 }, { n: "E2", count: 1, hit: true }], fns: [{ n: "inc#1", env: "E1" }, { n: "inc#2", env: "E2", hit: true }], c1: "inc#1", c2: "inc#2", look: "E2" },
  ];
  const wrap = el("div", { class: "vz-grid vz-sc", dir: "ltr" });
  stage.append(wrap);
  const render = (s) => {
    const codeHtml = code.map((l, k) => `<div class="vz-line${k === s.line ? " on" : ""}">${l.replace(/</g, "&lt;")}</div>`).join("");
    const envs = (s.envs || []).map((e) => `<div class="vz-env${e.fresh ? " fresh" : ""}${e.hit ? " hit" : ""}">
        <div class="vz-envh">${e.n}${e.alive ? ' <span class="vz-tag ok">alive</span>' : ""}</div>
        <div class="vz-kv"><span>count</span><b>${e.count}</b></div>
        <div class="vz-out">outer → global</div></div>`).join("");
    const fns = (s.fns || []).map((f) => `<div class="vz-fn${f.fresh ? " fresh" : ""}${f.hit ? " hit" : ""}">${f.n}<small>[[Environment]] → ${f.env}</small></div>`).join("");
    wrap.innerHTML = `
      <div class="vz-col"><div class="vz-h">code</div><div class="vz-code">${codeHtml}</div></div>
      <div class="vz-col"><div class="vz-h">call stack</div><div class="vz-stack">${s.stack.slice().reverse().map((x) => `<div class="vz-frame">${x}</div>`).join("")}</div></div>
      <div class="vz-col vz-wide"><div class="vz-h">heap: environments</div>
        <div class="vz-envs">${envs || '<div class="vz-empty">—</div>'}</div>
        <div class="vz-fns">${fns}</div>
        <div class="vz-env glob${s.look ? " path" : ""}"><div class="vz-envh">global</div>
          <div class="vz-kv"><span>makeCounter</span><b>fn</b></div>
          <div class="vz-kv"><span>c1</span><b>${s.c1}</b></div>
          <div class="vz-kv"><span>c2</span><b>${s.c2}</b></div></div>
      </div>`;
  };
  return stepper(stage, S, render, { interval: 3200 });
};

/* ---------- ۲. Event loop ---------- */
VIZ["event-loop"] = (stage) => {
  const scen = {
    simple: {
      code: ['console.log("1");', 'setTimeout(() => console.log("2"), 0);', 'Promise.resolve().then(() => console.log("3"));', 'queueMicrotask(() => console.log("4"));', 'console.log("5");'],
      steps: [
        { say: "کد همگام از بالا اجرا می‌شود. <code>log(\"1\")</code> روی stack می‌رود و چاپ می‌شود.", line: 0, st: ['log("1")'], web: [], mi: [], ta: [], out: ["1"] },
        { say: "<code>setTimeout</code> کار را به <b>مرورگر</b> می‌سپارد. timer آنجا شمرده می‌شود، نه روی thread جاوااسکریپت.", line: 1, st: ["setTimeout"], web: ["timer 0ms → cb2"], mi: [], ta: [], out: ["1"] },
        { say: "تأخیر صفر است، پس مرورگر callback را فوراً در <b>صف task</b> می‌گذارد. ولی تا stack خالی نشود اجرا نمی‌شود.", line: 1, st: [], web: [], mi: [], ta: ["cb2"], out: ["1"] },
        { say: "<code>then</code> روی Promise حل‌شده: callback به <b>صف microtask</b> می‌رود.", line: 2, st: ["then"], web: [], mi: ["cb3"], ta: ["cb2"], out: ["1"] },
        { say: "<code>queueMicrotask</code> هم به صف microtask اضافه می‌کند.", line: 3, st: ["queueMicrotask"], web: [], mi: ["cb3", "cb4"], ta: ["cb2"], out: ["1"] },
        { say: "آخرین خط همگام: <code>5</code> چاپ می‌شود.", line: 4, st: ['log("5")'], web: [], mi: ["cb3", "cb4"], ta: ["cb2"], out: ["1", "5"] },
        { say: "stack خالی شد. event loop اول <b>همه‌ی microtaskها</b> را اجرا می‌کند: <code>cb3</code>.", line: -1, st: ["cb3"], web: [], mi: ["cb4"], ta: ["cb2"], out: ["1", "5", "3"], loop: "mi" },
        { say: "صف microtask باید کاملاً خالی شود: <code>cb4</code>.", line: -1, st: ["cb4"], web: [], mi: [], ta: ["cb2"], out: ["1", "5", "3", "4"], loop: "mi" },
        { say: "حالا مرورگر <b>فرصت رندر</b> دارد (rAF، layout، paint).", line: -1, st: [], web: [], mi: [], ta: ["cb2"], out: ["1", "5", "3", "4"], loop: "render" },
        { say: "دور بعد: <b>یک task</b> برداشته می‌شود: <code>cb2</code>. خروجی نهایی <b>1 5 3 4 2</b>.", line: -1, st: ["cb2"], web: [], mi: [], ta: [], out: ["1", "5", "3", "4", "2"], loop: "ta" },
      ],
    },
    async: {
      code: ["async function load() {", '  console.log("2");', "  await fetchLike(); // timer داخلی", '  console.log("6");', "}", 'console.log("1");', "load();", 'Promise.resolve().then(() => log("4"));', 'setTimeout(() => log("5"), 0);', 'console.log("3");'],
      steps: [
        { say: "<code>1</code> همگام چاپ می‌شود.", line: 5, st: ['log("1")'], web: [], mi: [], ta: [], out: ["1"] },
        { say: "صدا زدن تابع async بدنه را <b>تا اولین await همگام</b> اجرا می‌کند: <code>2</code> چاپ می‌شود.", line: 1, st: ["load()"], web: [], mi: [], ta: [], out: ["1", "2"] },
        { say: "<code>fetchLike</code> یک timer (T1) ثبت می‌کند. <code>await</code> بقیه‌ی <code>load</code> را <b>معلق</b> می‌کند و کنترل به بیرون برمی‌گردد.", line: 2, st: [], web: [], mi: [], ta: ["T1"], out: ["1", "2"], susp: true },
        { say: "<code>then</code> یک microtask (M1) می‌سازد.", line: 7, st: ["then"], web: [], mi: ["M1: log 4"], ta: ["T1"], out: ["1", "2"], susp: true },
        { say: "<code>setTimeout</code> دوم: task دوم (T2) <b>بعد از</b> T1 در صف.", line: 8, st: ["setTimeout"], web: [], mi: ["M1: log 4"], ta: ["T1", "T2"], out: ["1", "2"], susp: true },
        { say: "<code>3</code> چاپ می‌شود و کد همگام تمام است.", line: 9, st: ['log("3")'], web: [], mi: ["M1: log 4"], ta: ["T1", "T2"], out: ["1", "2", "3"], susp: true },
        { say: "microtaskها: <code>4</code>.", line: -1, st: ["M1"], web: [], mi: [], ta: ["T1", "T2"], out: ["1", "2", "3", "4"], susp: true, loop: "mi" },
        { say: "task اول، T1، اجرا می‌شود و Promise را resolve می‌کند. <b>ادامه‌ی load</b> به صف microtask می‌رود.", line: -1, st: ["T1"], web: [], mi: ["ادامه‌ی load"], ta: ["T2"], out: ["1", "2", "3", "4"], susp: true, loop: "ta" },
        { say: "نکته‌ی کلیدی: بعد از <b>هر</b> task صف microtask خالی می‌شود، پس <code>6</code> <b>قبل از</b> T2 چاپ می‌شود.", line: 3, st: ["load() ادامه"], web: [], mi: [], ta: ["T2"], out: ["1", "2", "3", "4", "6"], loop: "mi" },
        { say: "در آخر T2: <code>5</code>. خروجی <b>1 2 3 4 6 5</b>.", line: -1, st: ["T2"], web: [], mi: [], ta: [], out: ["1", "2", "3", "4", "6", "5"], loop: "ta" },
      ],
    },
  };
  const tabs = el("div", { class: "vz-tabs", role: "tablist" });
  const body = el("div");
  stage.append(tabs, body);
  let cur = null;
  const mk = (key, label) => {
    const b = el("button", { type: "button", class: "vz-tab", role: "tab", text: label, onclick: () => load(key) });
    b.dataset.k = key; tabs.append(b);
  };
  mk("simple", "مثال پایه"); mk("async", "با async/await");
  function load(key) {
    cur?.stop(); body.innerHTML = "";
    [...tabs.children].forEach((b) => b.setAttribute("aria-selected", String(b.dataset.k === key)));
    const sc = scen[key];
    const grid = el("div", { class: "vz-grid vz-el", dir: "ltr" });
    body.append(grid);
    const chips = (a, cls) => a.map((x) => `<span class="vz-chip ${cls}">${x}</span>`).join("") || '<span class="vz-empty">empty</span>';
    const render = (s) => {
      grid.innerHTML = `
        <div class="vz-col vz-codecol"><div class="vz-h">code</div><div class="vz-code">${sc.code.map((l, k) => `<div class="vz-line${k === s.line ? " on" : ""}${s.susp && key === "async" && k >= 1 && k <= 3 ? " susp" : ""}">${l.replace(/</g, "&lt;")}</div>`).join("")}</div></div>
        <div class="vz-col"><div class="vz-h">call stack</div><div class="vz-stack">${s.st.slice().reverse().map((x) => `<div class="vz-frame">${x}</div>`).join("") || '<span class="vz-empty">empty</span>'}</div>
          <div class="vz-h">web APIs</div><div class="vz-q">${chips(s.web, "web")}</div></div>
        <div class="vz-col"><div class="vz-h${s.loop === "mi" ? " pulse" : ""}">microtask queue</div><div class="vz-q">${chips(s.mi, "mi")}</div>
          <div class="vz-h${s.loop === "ta" ? " pulse" : ""}">task queue</div><div class="vz-q">${chips(s.ta, "ta")}</div>
          <div class="vz-h${s.loop === "render" ? " pulse" : ""}">render</div><div class="vz-q"><span class="vz-chip rd${s.loop === "render" ? " on" : ""}">paint</span></div></div>
        <div class="vz-col"><div class="vz-h">console</div><div class="vz-console">${s.out.map((o, k) => `<div class="${k === s.out.length - 1 ? "new" : ""}">&gt; ${o}</div>`).join("")}</div></div>`;
    };
    cur = stepper(body, sc.steps, render, { interval: 2400 });
    cur.visible();
  }
  load("simple");
  return { visible() { cur?.visible(); }, hidden() { cur?.stop(); } };
};

/* ---------- ۳. Debounce و throttle (زنده) ---------- */
VIZ["debounce-throttle"] = (stage) => {
  const WIN = 6000, WAIT = 400;
  const input = el("input", { type: "text", class: "vz-input", placeholder: "اینجا تایپ کن، یا موس را روی کادر حرکت بده…", "aria-label": "محل تایپ آزمایشی" });
  const sim = el("button", { type: "button", class: "vz-b", text: "شبیه‌سازی تایپ سریع" });
  const clear = el("button", { type: "button", class: "vz-b", text: "پاک کردن" });
  const lanes = el("div", { class: "vz-lanes", dir: "ltr" });
  const L = {};
  [["ev", "events"], ["db", "debounce 400ms"], ["th", "throttle 400ms"]].forEach(([k, label]) => {
    const track = el("div", { class: "vz-track" });
    lanes.append(el("div", { class: `vz-lane ${k}` }, el("span", { class: "vz-ll", text: label }), track));
    L[k] = { track, items: [] };
  });
  const stats = el("p", { class: "vz-stats" });
  stage.append(el("div", { class: "vz-row" }, input, sim, clear), lanes, stats);
  let dbTimer = null, lastTh = -1e9, running = false, raf = 0;
  const counts = { ev: 0, db: 0, th: 0 };
  const add = (k, t) => { const d = el("i"); L[k].track.append(d); L[k].items.push({ d, t }); counts[k]++; };
  function onEvent() {
    const t = performance.now();
    add("ev", t);
    clearTimeout(dbTimer);
    dbTimer = setTimeout(() => add("db", performance.now()), WAIT);
    if (t - lastTh >= WAIT) { lastTh = t; add("th", t); }
    start();
  }
  input.addEventListener("input", onEvent);
  let lastMove = 0;
  lanes.addEventListener("pointermove", () => { const t = performance.now(); if (t - lastMove > 40) { lastMove = t; onEvent(); } });
  sim.onclick = async () => {
    sim.disabled = true;
    const gaps = [90, 70, 110, 80, 60, 120, 90, 700, 80, 100, 70, 90, 60, 80, 900, 120, 80, 90];
    for (const g of gaps) { onEvent(); await sleep(g); }
    sim.disabled = false;
  };
  clear.onclick = () => { for (const k in L) { L[k].items.forEach((x) => x.d.remove()); L[k].items = []; counts[k] = 0; } draw(); };
  function draw() {
    const now = performance.now();
    for (const k in L) {
      const W = L[k].track.clientWidth;
      L[k].items = L[k].items.filter((x) => {
        const age = now - x.t;
        if (age > WIN) { x.d.remove(); return false; }
        x.d.style.transform = `translateX(${W - (age / WIN) * W}px)`;
        return true;
      });
    }
    stats.innerHTML = B(`رویداد: <b>${faN(counts.ev)}</b> · اجرای debounce: <b>${faN(counts.db)}</b> · اجرای throttle: <b>${faN(counts.th)}</b>`);
    if (running) raf = requestAnimationFrame(draw);
  }
  function start() { if (!running) { running = true; raf = requestAnimationFrame(draw); } }
  draw();
  let demoed = false;
  return {
    visible() { start(); if (!demoed && !RM) { demoed = true; sim.click(); } },
    hidden() { running = false; cancelAnimationFrame(raf); },
  };
};

/* ---------- ۴. ترکیب‌کننده‌های Promise ---------- */
VIZ["promise-combinators"] = (stage) => {
  const P = [
    { n: "A", ms: 1200, ok: true },
    { n: "B", ms: 2200, ok: false },
    { n: "C", ms: 1700, ok: true },
  ];
  const rows = el("div", { class: "vz-prom", dir: "ltr" });
  const res = el("div", { class: "vz-res" });
  const run = el("button", { type: "button", class: "vz-b vz-play", text: "اجرا" });
  stage.append(el("p", { class: "vz-hint", text: "روی وضعیت هر Promise بزن تا بین موفق و خطا عوض شود، بعد «اجرا» را بزن." }), rows, el("div", { class: "vz-row" }, run), res);
  const C = [
    { n: "Promise.all", f: "all" }, { n: "Promise.allSettled", f: "settled" },
    { n: "Promise.race", f: "race" }, { n: "Promise.any", f: "any" },
  ];
  const secs = (ms) => (ms / 1000).toLocaleString("fa-IR", { maximumFractionDigits: 1 }) + " ثانیه";
  function drawRows() {
    rows.innerHTML = "";
    P.forEach((p) => {
      const tog = el("button", { type: "button", class: `vz-pill ${p.ok ? "ok" : "bad"}`, text: p.ok ? "resolve ✓" : "reject ✗", onclick: () => { p.ok = !p.ok; drawRows(); drawRes(null); } });
      rows.append(el("div", { class: "vz-prow" }, el("b", { text: p.n }), el("div", { class: "vz-ptrack" }, el("div", { class: "vz-pbar" })), el("span", { class: "vz-pms", text: `${p.ms}ms` }), tog));
    });
  }
  function outcome(f) {
    const sorted = [...P].sort((a, b) => a.ms - b.ms);
    if (f === "all") { const bad = sorted.find((p) => !p.ok); return bad ? { t: bad.ms, ok: false, txt: `reject با خطای ${bad.n}؛ بقیه دیگر مهم نیستند` } : { t: sorted.at(-1).ms, ok: true, txt: `resolve با [A, B, C] به ترتیب ورودی` }; }
    if (f === "settled") return { t: sorted.at(-1).ms, ok: true, txt: "همیشه resolve: " + P.map((p) => `${p.n}: ${p.ok ? "fulfilled" : "rejected"}`).join("، ") };
    if (f === "race") { const s = sorted[0]; return { t: s.ms, ok: s.ok, txt: `اولین settle: ${s.n} (${s.ok ? "resolve" : "reject"})` }; }
    const g = sorted.find((p) => p.ok);
    return g ? { t: g.ms, ok: true, txt: `اولین موفقیت: ${g.n}` } : { t: sorted.at(-1).ms, ok: false, txt: "همه شکست خوردند: AggregateError" };
  }
  function drawRes(state) {
    res.innerHTML = C.map((c) => {
      const o = outcome(c.f);
      const st = state == null ? "idle" : state >= o.t ? (o.ok ? "ok" : "bad") : "pend";
      const txt = st === "idle" ? "—" : st === "pend" ? "pending…" : `${o.txt} · ${secs(o.t)}`;
      return `<div class="vz-rrow ${st}"><code>${c.n}</code><span>${B(txt)}</span></div>`;
    }).join("");
  }
  let busy = false;
  run.onclick = async () => {
    if (busy) return; busy = true; run.disabled = true;
    const bars = [...rows.querySelectorAll(".vz-pbar")];
    bars.forEach((b, k) => { b.className = "vz-pbar"; b.style.transition = "none"; b.style.width = "0"; });
    await sleep(30);
    bars.forEach((b, k) => { b.style.transition = `width ${P[k].ms}ms linear`; b.style.width = (P[k].ms / 2400) * 100 + "%"; setTimeout(() => b.classList.add(P[k].ok ? "ok" : "bad"), P[k].ms); });
    const t0 = performance.now();
    const tick = () => { const t = performance.now() - t0; drawRes(t); if (t < 2500) requestAnimationFrame(tick); else { busy = false; run.disabled = false; } };
    tick();
  };
  drawRows(); drawRes(null);
  let done = false;
  return { visible() { if (!done && !RM) { done = true; run.click(); } } };
};

/* ---------- ۵. انتشار رویداد در DOM ---------- */
VIZ["event-propagation"] = (stage) => {
  const chkCap = el("input", { type: "checkbox", id: "vzcap" });
  const chkStop = el("input", { type: "checkbox", id: "vzstop" });
  const go = el("button", { type: "button", class: "vz-b vz-play", text: "کلیک روی دکمه" });
  const ctl = el("div", { class: "vz-row" },
    el("label", { class: "vz-chk" }, chkCap, el("span", { html: "listener با <code>capture: true</code> روی <code>tr</code>" })),
    el("label", { class: "vz-chk" }, chkStop, el("span", { html: "<code>stopPropagation()</code> در listener معمولی <code>tr</code>" })), go);
  const names = ["window", "document", "table", "tr", "button"];
  let inner = null;
  for (let k = names.length - 1; k >= 0; k--) {
    const box = el("div", { class: `vz-box b${k}` }, el("span", { class: "vz-bl", text: names[k] === "button" ? "<button>" : names[k] }));
    box.dataset.n = names[k];
    if (inner) box.append(inner);
    inner = box;
  }
  const nest = el("div", { class: "vz-nest", dir: "ltr" }, inner);
  const log = el("ol", { class: "vz-log", dir: "rtl" });
  const phase = el("p", { class: "vz-phase" });
  stage.append(ctl, el("div", { class: "vz-pg" }, nest, el("div", {}, phase, log)));
  nest.querySelector('[data-n="button"]').addEventListener("click", () => go.click());
  let running = false;
  const L = (txt, cls = "") => log.append(el("li", { class: cls, html: B(txt) }));
  go.onclick = async () => {
    if (running) return; running = true; go.disabled = true; log.innerHTML = "";
    const hl = async (n, cls, ms = RM ? 60 : 480) => {
      const b = nest.querySelector(`[data-n="${n}"]`);
      b.classList.add(cls); await sleep(ms); b.classList.remove(cls);
    };
    phase.innerHTML = B("فاز ۱: <b>capture</b>، از بالا به پایین");
    for (const n of ["window", "document", "table", "tr"]) {
      await hl(n, "cap");
      if (n === "tr" && chkCap.checked) L("<code>tr</code> (capture): قبل از رسیدن به دکمه اجرا شد", "cap");
    }
    phase.innerHTML = B("فاز ۲: <b>target</b>");
    await hl("button", "tgt");
    L("<code>button</code>: handler خود دکمه", "tgt");
    phase.innerHTML = B("فاز ۳: <b>bubble</b>، از پایین به بالا");
    for (const n of ["tr", "table", "document", "window"]) {
      await hl(n, "bub");
      if (n === "tr" && chkStop.checked) { L("<code>tr</code>: <code>stopPropagation()</code>؛ رویداد اینجا متوقف شد", "stop"); phase.innerHTML = B("انتشار متوقف شد؛ <code>table</code> و بالاتر چیزی دریافت نکردند."); break; }
      if (n === "table") L("<code>table</code> (delegation): با <code>e.target.closest(\"tr\")</code> ردیف پیدا شد", "bub");
      if (n === "window") L("<code>window</code>: listener سراسری", "bub");
    }
    if (!chkStop.checked) phase.innerHTML = B("پایان: listener پیش‌فرض در فاز <b>bubble</b> اجرا می‌شود؛ پایه‌ی event delegation و سیستم رویداد React.");
    running = false; go.disabled = false;
  };
  phase.innerHTML = B("روی «کلیک روی دکمه» یا خود دکمه بزن.");
  let done = false;
  return { visible() { if (!done && !RM) { done = true; go.click(); } } };
};

/* ---------- ۶. State مثل snapshot و صف آپدیت ---------- */
VIZ["state-snapshot"] = (stage) => {
  const b1 = el("button", { type: "button", class: "vz-b", html: "دو بار <code>setCount(count + 1)</code>" });
  const b2 = el("button", { type: "button", class: "vz-b", html: "دو بار <code>setCount(c =&gt; c + 1)</code>" });
  const br = el("button", { type: "button", class: "vz-b", text: "صفر کن" });
  const big = el("div", { class: "vz-big", "aria-live": "polite" });
  const snap = el("div", { class: "vz-snap" });
  const queue = el("div", { class: "vz-queue", dir: "ltr" });
  const note = el("p", { class: "vz-say" });
  stage.append(el("div", { class: "vz-row" }, b1, b2, br),
    el("div", { class: "vz-ss" }, el("div", { class: "vz-ssl" }, el("div", { class: "vz-h", text: "screen" }), big, snap),
      el("div", {}, el("div", { class: "vz-h", text: "update queue (next render)" }), queue)), note);
  let count = 0, busy = false;
  const show = () => { big.textContent = String(count); snap.innerHTML = B(`snapshot این رندر: <code>count = ${count}</code>`); };
  const chip = (html, cls = "") => { const c = el("span", { class: "vz-qi " + cls, html }); queue.append(c); return c; };
  async function run(updater) {
    if (busy) return; busy = true; [b1, b2].forEach((b) => (b.disabled = true));
    queue.innerHTML = "";
    const T = RM ? 80 : 750;
    const snapVal = count;
    note.innerHTML = B(`کلیک: handler با <code>count = ${snapVal}</code> از همین رندر اجرا می‌شود.`);
    await sleep(T);
    if (!updater) {
      chip(`set ${snapVal} + 1 = ${snapVal + 1}`); await sleep(T);
      chip(`set ${snapVal} + 1 = ${snapVal + 1}`);
      note.innerHTML = B(`هر دو فراخوانی از همان snapshot استفاده کردند، پس هر دو مقدار <code>${snapVal + 1}</code> را در صف گذاشتند.`);
    } else {
      chip("c => c + 1"); await sleep(T); chip("c => c + 1");
      note.innerHTML = B("دو updater در صف رفتند. هیچ‌کدام به snapshot وابسته نیستند؛ هر کدام مقدار قبلی صف را می‌گیرد.");
    }
    await sleep(T * 1.6);
    note.innerHTML = B("رندر بعدی: React صف را به ترتیب اعمال می‌کند…");
    let v = snapVal;
    for (const c of queue.children) {
      c.classList.add("on"); await sleep(T);
      v = updater ? v + 1 : snapVal + 1;
      c.innerHTML = updater ? `${v - 1} => ${v}` : `→ ${v}`; c.classList.add("done");
      await sleep(T * 0.6);
    }
    count = v; show();
    big.classList.remove("pop"); void big.offsetWidth; big.classList.add("pop");
    note.innerHTML = B(updater ? `نتیجه <b>${v}</b>: هر updater روی نتیجه‌ی قبلی اعمال شد.` : `نتیجه <b>${v}</b>، نه ${snapVal + 2}. وقتی مقدار جدید به مقدار قبلی وابسته است، updater بنویس.`);
    busy = false; [b1, b2].forEach((b) => (b.disabled = false));
  }
  b1.onclick = () => run(false); b2.onclick = () => run(true);
  br.onclick = () => { if (busy) return; count = 0; queue.innerHTML = ""; show(); note.textContent = ""; };
  show(); note.innerHTML = B("یکی از دو دکمه را بزن و صف آپدیت را تماشا کن.");
  let done = false;
  return { visible() { if (!done && !RM) { done = true; run(false); } } };
};

/* ---------- ۷. چرخه‌ی رندر ---------- */
VIZ["render-cycle"] = (stage) => {
  const phases = [["trigger", "Trigger"], ["render", "Render"], ["commit", "Commit"], ["layout", "Layout effects"], ["paint", "Paint"], ["effect", "Effects"]];
  const pipe = el("div", { class: "vz-pipe", dir: "ltr" });
  phases.forEach(([k, l]) => pipe.append(el("div", { class: "vz-ph", "data-k": k }, el("b", { text: l }))));
  const screen = el("div", { class: "vz-screen", dir: "ltr" });
  const side = el("div", { class: "vz-side" });
  const tabs = el("div", { class: "vz-tabs" });
  const holder = el("div");
  stage.append(tabs, pipe, el("div", { class: "vz-rc" }, el("div", {}, el("div", { class: "vz-h", text: "DOM on screen" }), screen), el("div", {}, el("div", { class: "vz-h", text: "what React is doing" }), side)), holder);
  const S = {
    normal: [
      { k: "trigger", say: "کاربر روی «+» کلیک می‌کند و <code>setCount(1)</code> یک رندر جدید <b>زمان‌بندی</b> می‌کند. هنوز هیچ چیز روی صفحه عوض نشده.", dom: 0, side: ["setCount(1) → queue"] },
      { k: "render", say: "<b>Render</b>: React تابع کامپوننت را دوباره صدا می‌زند و درخت جدید JSX را می‌گیرد. این مرحله باید <b>pure</b> باشد و ممکن است تکرار شود.", dom: 0, side: ["Counter() called", "<p>{1}</p>  ← new tree"] },
      { k: "render", say: "<b>Reconciliation</b>: درخت جدید با قبلی مقایسه می‌شود. فقط متن داخل <code>&lt;p&gt;</code> فرق دارد.", dom: 0, side: ["diff: <p> text 0 → 1", "button: unchanged"] },
      { k: "commit", say: "<b>Commit</b>: همان یک تغییر روی DOM واقعی اعمال می‌شود؛ همگام و یک‌جا، تا کاربر UI نیمه‌کاره نبیند.", dom: 1, pending: true, side: ["DOM: p.textContent = '1'"] },
      { k: "layout", say: "refها ست و <code>useLayoutEffect</code> اجرا می‌شود؛ <b>قبل از paint</b>. جای اندازه‌گیری DOM.", dom: 1, pending: true, side: ["ref.current = <p>", "useLayoutEffect()"] },
      { k: "paint", say: "مرورگر صفحه را رنگ‌آمیزی می‌کند. حالا کاربر عدد ۱ را می‌بیند.", dom: 1, side: ["browser paints"] },
      { k: "effect", say: "در این مسیر <code>useEffect</code> بعد از paint اجرا می‌شود. Effect ناشی از تعامل گاهی پیش از paint اجرا می‌شود. cleanup قبلی قبل از setup تازه است.", dom: 1, side: ["cleanup(prev)", "useEffect()"] },
    ],
    concurrent: [
      { k: "trigger", say: "کاربر در جست‌وجو تایپ می‌کند: <code>setQuery</code> <b>فوری</b> است، ولی فیلتر لیست بزرگ داخل <code>startTransition</code> است و اولویت پایین دارد.", dom: 0, side: ["urgent: query = 'b'", "transition: filter(10k)"] },
      { k: "render", say: "React رندر transition را <b>تکه‌تکه</b> شروع می‌کند؛ بین تکه‌ها به مرورگر فرصت می‌دهد.", dom: 0, side: ["rendering list… 30%"] },
      { k: "trigger", say: "وسط کار، کاربر حرف بعدی را تایپ می‌کند. آپدیت فوری می‌رسد.", dom: 0, side: ["urgent: query = 'bt'", "transition paused"] },
      { k: "render", say: "React رندر نیمه‌کاره را <b>دور می‌ریزد</b> و اول آپدیت فوری (ورودی) را رندر می‌کند. برای همین render باید pure باشد: ممکن است بی‌نتیجه بماند.", dom: 0, side: ["discard old render ✗", "render input 'bt'"] },
      { k: "commit", say: "ورودی فوراً commit و نمایش داده می‌شود؛ تایپ روان می‌ماند.", dom: 1, side: ["commit input"] },
      { k: "render", say: "حالا رندر transition با مقدار جدید از نو شروع و تمام می‌شود.", dom: 1, side: ["filter('bt') ✓"] },
      { k: "commit", say: "لیست فیلترشده commit می‌شود. <code>isPending</code> در این فاصله true بود.", dom: 2, side: ["commit list"] },
    ],
  };
  let cur = null;
  const mk = (key, label) => { const b = el("button", { type: "button", class: "vz-tab", text: label, onclick: () => load(key) }); b.dataset.k = key; tabs.append(b); };
  mk("normal", "رندر معمولی"); mk("concurrent", "رندر قابل قطع (transition)");
  function load(key) {
    cur?.stop(); holder.innerHTML = "";
    [...tabs.children].forEach((b) => b.setAttribute("aria-selected", String(b.dataset.k === key)));
    const render = (s) => {
      pipe.querySelectorAll(".vz-ph").forEach((p) => p.classList.toggle("on", p.dataset.k === s.k));
      if (key === "normal") screen.innerHTML = `<div class="vz-mock${s.pending ? " pend" : ""}"><p>count: <b>${s.dom}</b></p><span class="vz-mbtn">+</span>${s.pending ? '<small>in DOM, not painted yet</small>' : ""}</div>`;
      else screen.innerHTML = `<div class="vz-mock"><p>search: <b>${s.dom >= 1 ? "bt" : "b"}</b>${s.dom === 0 && s.k !== "trigger" ? "|" : ""}</p><div class="vz-mlist">${s.dom === 2 ? "BTC · BTTC" : '<span class="vz-dim">old list…</span>'}</div></div>`;
      side.innerHTML = s.side.map((x) => `<div class="vz-sline">${x.replace(/</g, "&lt;")}</div>`).join("");
    };
    cur = stepper(holder, S[key], render, { interval: 2700 });
    cur.visible();
  }
  load("normal");
  return { visible() { cur?.visible(); }, hidden() { cur?.stop(); } };
};

/* ---------- ۸. key با id در برابر key با index ---------- */
VIZ["keys-vs-index"] = (stage) => {
  const init = () => [{ id: "btc", s: "BTC" }, { id: "eth", s: "ETH" }, { id: "sol", s: "SOL" }];
  const notes0 = { btc: "حد ضرر ۹۰ هزار", eth: "بخر در اصلاح", sol: "فقط نگاه کن" };
  let items = init(), extra = ["ADA", "XRP", "DOT", "TON"];
  // نمونه‌ها: هر کدام state داخلی (متن input) دارد
  let instId = [], instIdx = [];
  const reset = () => {
    items = init(); extra = ["ADA", "XRP", "DOT", "TON"];
    instId = items.map((it) => ({ key: it.id, val: notes0[it.id], fresh: false }));
    instIdx = items.map((it, k) => ({ key: k, val: notes0[it.id], fresh: false }));
  };
  const add = el("button", { type: "button", class: "vz-b vz-play", text: "افزودن یک ارز به اول لیست" });
  const del = el("button", { type: "button", class: "vz-b", text: "حذف اولی" });
  const rs = el("button", { type: "button", class: "vz-b", text: "از اول" });
  const colA = el("div", { class: "vz-kcol" }), colB = el("div", { class: "vz-kcol" });
  const msg = el("p", { class: "vz-say" });
  stage.append(el("div", { class: "vz-row" }, add, del, rs), el("div", { class: "vz-kg" },
    el("div", {}, el("div", { class: "vz-kh ok", html: "<code>key={item.id}</code>" }), colA),
    el("div", {}, el("div", { class: "vz-kh bad", html: "<code>key={index}</code>" }), colB)), msg);
  function reconcile() {
    // با id: نمونه‌ها بر اساس id تطبیق می‌شوند
    const byId = new Map(instId.map((x) => [x.key, x]));
    instId = items.map((it) => byId.get(it.id) ? { ...byId.get(it.id), fresh: false } : { key: it.id, val: "", fresh: true });
    // با index: نمونه‌ها بر اساس موقعیت
    instIdx = items.map((it, k) => instIdx[k] ? { ...instIdx[k], fresh: false, relabel: true } : { key: k, val: "", fresh: true });
  }
  function row(it, inst, k, mode) {
    const input = el("input", { type: "text", value: inst.val, "aria-label": `یادداشت ${it.s}` });
    input.addEventListener("input", () => { inst.val = input.value; });
    return el("div", { class: `vz-krow${inst.fresh ? " fresh" : ""}${mode === "idx" && inst.relabel ? " relabel" : ""}` },
      el("b", { dir: "ltr", text: it.s }), input, inst.fresh ? el("span", { class: "vz-tag ok", text: "mount" }) : null);
  }
  function draw() {
    colA.innerHTML = ""; colB.innerHTML = "";
    items.forEach((it, k) => { colA.append(row(it, instId[k], k, "id")); colB.append(row(it, instIdx[k], k, "idx")); });
  }
  add.onclick = () => {
    if (!extra.length) return;
    const s = extra.shift();
    items = [{ id: s.toLowerCase(), s }, ...items];
    reconcile(); draw();
    msg.innerHTML = B(`<b>${s}</b> به اول اضافه شد. ستون راست: React با id فهمید فقط یک آیتم جدید است و یادداشت‌ها سر جایشان ماندند. ستون چپ: با index، یادداشت «${instIdx[0]?.val || "…"}» حالا کنار <b>${s}</b> است؛ state به <b>موقعیت</b> چسبیده، نه به آیتم.`);
  };
  del.onclick = () => {
    if (!items.length) return;
    items = items.slice(1);
    // حذف: با id نمونه‌ی همان آیتم حذف می‌شود؛ با index آخرین نمونه حذف می‌شود
    instId = instId.slice(1);
    instIdx = instIdx.slice(0, -1).map((x) => ({ ...x, fresh: false, relabel: true }));
    instId = instId.map((x) => ({ ...x, fresh: false }));
    draw();
    msg.innerHTML = B("اولی حذف شد. با index، React فکر می‌کند <b>آخرین</b> آیتم حذف شده و بقیه فقط label جدید گرفته‌اند، پس یادداشت‌ها یکی‌یکی جابه‌جا شدند.");
  };
  rs.onclick = () => { reset(); draw(); msg.innerHTML = B("در inputها چیزی بنویس، بعد یک ارز به اول لیست اضافه کن."); };
  rs.onclick();
  let done = false;
  return { visible() { if (!done && !RM) { done = true; setTimeout(() => add.click(), 1400); } } };
};

/* ---------- ۹. چرخه‌ی Effect و cleanup ---------- */
VIZ["effect-lifecycle"] = (stage) => {
  const scen = {
    ok: [
      { say: "<b>Mount</b>: کامپوننت با <code>symbol=\"BTC\"</code> رندر و commit می‌شود.", sym: "BTC", conns: [], log: ["render (BTC)"], price: "—" },
      { say: "در این مثال Effect بعد از paint اجرا می‌شود و به BTC وصل می‌شود.", sym: "BTC", conns: ["BTC"], log: ["effect: connect BTC"], price: "BTC 97,120" },
      { say: "prop عوض می‌شود: <code>symbol=\"ETH\"</code>. اول رندر جدید.", sym: "ETH", conns: ["BTC"], log: ["render (ETH)"], price: "BTC 97,120" },
      { say: "قبل از اجرای Effect جدید، <b>cleanup نسخه‌ی قبلی</b> با مقدار قبلی (BTC) اجرا می‌شود.", sym: "ETH", conns: [], log: ["cleanup: close BTC"], price: "—", hl: "cleanup" },
      { say: "حالا Effect جدید با ETH وصل می‌شود. در هر لحظه فقط یک اتصال باز است.", sym: "ETH", conns: ["ETH"], log: ["effect: connect ETH"], price: "ETH 3,410" },
      { say: "<b>Unmount</b>: آخرین cleanup اجرا می‌شود و چیزی باز نمی‌ماند.", sym: null, conns: [], log: ["cleanup: close ETH"], price: "", hl: "cleanup" },
    ],
    bug: [
      { say: "همان سناریو، ولی Effect <b>cleanup ندارد</b>. Mount و اتصال به BTC.", sym: "BTC", conns: ["BTC"], log: ["effect: connect BTC"], price: "BTC 97,120" },
      { say: "symbol به ETH تغییر می‌کند. Effect جدید وصل می‌شود، ولی <b>اتصال BTC بسته نشده</b>.", sym: "ETH", conns: ["BTC", "ETH"], log: ["effect: connect ETH"], price: "ETH 3,410", bad: true },
      { say: "پیام BTC می‌رسد و قیمت ETH را <b>بازنویسی می‌کند</b>. کاربر قیمت اشتباه می‌بیند.", sym: "ETH", conns: ["BTC", "ETH"], log: ["msg BTC → setPrice ✗"], price: "BTC 97,180 ?!", bad: true },
      { say: "Unmount: هر دو اتصال <b>باز می‌مانند</b> و حافظه و شبکه نشت می‌کنند. setState روی کامپوننت unmount‌شده هم بی‌اثر است.", sym: null, conns: ["BTC", "ETH"], log: ["(no cleanup)"], price: "", bad: true },
    ],
    strict: [
      { say: "در development با <b>StrictMode</b>، React هر کامپوننت را عمداً mount، unmount و دوباره mount می‌کند.", sym: "BTC", conns: [], log: ["render (BTC)"], price: "—" },
      { say: "mount اول: Effect به BTC وصل می‌شود.", sym: "BTC", conns: ["BTC"], log: ["effect: connect BTC"], price: "…" },
      { say: "unmount شبیه‌سازی‌شده: cleanup اجرا می‌شود.", sym: "BTC", conns: [], log: ["cleanup: close BTC"], price: "…", hl: "cleanup" },
      { say: "mount دوباره: یک اتصال. اگر cleanup نداشتی، اینجا <b>دو</b> اتصال می‌دیدی؛ StrictMode باگ را <b>زودتر</b> آشکار می‌کند. در production این اتفاق نمی‌افتد.", sym: "BTC", conns: ["BTC"], log: ["effect: connect BTC"], price: "BTC 97,120" },
    ],
  };
  const tabs = el("div", { class: "vz-tabs" });
  const body = el("div");
  stage.append(tabs, body);
  let cur = null;
  const mk = (k, l) => { const b = el("button", { type: "button", class: "vz-tab", text: l, onclick: () => load(k) }); b.dataset.k = k; tabs.append(b); };
  mk("ok", "با cleanup"); mk("bug", "بدون cleanup"); mk("strict", "StrictMode");
  function load(key) {
    cur?.stop(); body.innerHTML = "";
    [...tabs.children].forEach((b) => b.setAttribute("aria-selected", String(b.dataset.k === key)));
    const vis = el("div", { class: "vz-ef", dir: "ltr" });
    const logBox = el("div", { class: "vz-console" });
    body.append(vis, el("div", { class: "vz-h", text: "log" }), logBox);
    const S = scen[key];
    const render = (s, i) => {
      vis.innerHTML = `
        <div class="vz-comp${s.sym ? "" : " gone"}"><div class="vz-h">component</div>
          ${s.sym ? `<code>&lt;PriceTicker symbol="${s.sym}" /&gt;</code><div class="vz-price${s.bad ? " bad" : ""}">${s.price}</div>` : "<i>unmounted</i>"}</div>
        <div class="vz-wires">${["BTC", "ETH"].map((c) => `<div class="vz-wire${s.conns.includes(c) ? " on" : ""}${s.bad && s.conns.includes(c) && c !== s.sym ? " bad" : ""}"><span>wss://…/${c}</span></div>`).join("")}</div>
        <div class="vz-srv"><div class="vz-h">server</div><b>${s.conns.length}</b><small>open connection${s.conns.length === 1 ? "" : "s"}</small></div>`;
      logBox.innerHTML = S.slice(0, i + 1).flatMap((x) => x.log).map((l, k, a) => `<div class="${k === a.length - 1 ? "new" : ""}${/cleanup/.test(l) ? " cl" : ""}${/✗|no cleanup/.test(l) ? " er" : ""}">&gt; ${l}</div>`).join("");
    };
    cur = stepper(body, S, render, { interval: 2600 });
    cur.visible();
  }
  load("ok");
  return { visible() { cur?.visible(); }, hidden() { cur?.stop(); } };
};

/* ---------- ۱۰. چرخه‌ی cache در TanStack Query ---------- */
VIZ["query-lifecycle"] = (stage) => {
  const st = { stale: 4, gc: 6 };
  const sStale = el("input", { type: "range", min: "0", max: "10", step: "1", value: String(st.stale), "aria-label": "staleTime" });
  const sGc = el("input", { type: "range", min: "2", max: "12", step: "1", value: String(st.gc), "aria-label": "gcTime" });
  const lStale = el("b"), lGc = el("b");
  const bMount = el("button", { type: "button", class: "vz-b", html: "mount یک کامپوننت" });
  const bUnmount = el("button", { type: "button", class: "vz-b", html: "unmount همه" });
  const bFocus = el("button", { type: "button", class: "vz-b", text: "focus پنجره" });
  const bInv = el("button", { type: "button", class: "vz-b", html: "<code>invalidateQueries</code>" });
  const bDemo = el("button", { type: "button", class: "vz-b vz-play", text: "پخش نمایش" });
  const card = el("div", { class: "vz-qcard", dir: "ltr" });
  const lane = el("div", { class: "vz-qlane", dir: "ltr" });
  const log = el("ol", { class: "vz-log vz-qlog" });
  stage.append(
    el("div", { class: "vz-row vz-sliders" },
      el("label", { class: "vz-sl" }, el("span", { html: "<code>staleTime</code>" }), sStale, lStale),
      el("label", { class: "vz-sl" }, el("span", { html: "<code>gcTime</code>" }), sGc, lGc)),
    el("div", { class: "vz-row" }, bMount, bUnmount, bFocus, bInv, bDemo),
    el("div", { class: "vz-qg" }, card, el("div", {}, el("div", { class: "vz-h", text: "events" }), log)), lane,
    el("p", { class: "vz-hint", text: "برای نمایش، زمان‌ها به ثانیه است (در پروژه‌ی واقعی معمولاً دقیقه)." }));
  let t0 = performance.now(), raf = 0, running = false;
  const now = () => (performance.now() - t0) / 1000;
  const q = { data: null, updatedAt: 0, observers: 0, fetching: false, inactiveAt: null, events: [] };
  const secs = (x) => faN(Math.max(0, x).toFixed(1));
  const ev = (txt, cls = "") => {
    log.prepend(el("li", { class: cls, html: B(`<span class="vz-t">${secs(now())} ث</span> ${txt}`) }));
    while (log.children.length > 7) log.lastChild.remove();
    q.events.push({ t: now(), cls }); if (q.events.length > 40) q.events.shift();
  };
  const isStale = () => !q.data || now() - q.updatedAt >= st.stale;
  function fetchNow(reason) {
    if (q.fetching) return;
    q.fetching = true; ev(`fetch شروع شد (${reason})`, "f");
    setTimeout(() => { q.fetching = false; q.data = (q.data || 0) + 1; q.updatedAt = now(); ev(`داده رسید (نسخه‌ی ${faN(q.data)})؛ <b>fresh</b>`, "ok"); }, 700);
  }
  function mount() {
    q.observers++; q.inactiveAt = null;
    if (!q.data) { ev("mount: cache خالی است"); fetchNow("mount"); }
    else if (isStale()) { ev("mount: داده‌ی stale فوراً نمایش داده می‌شود"); fetchNow("refetch در پس‌زمینه"); }
    else ev("mount: داده‌ی <b>fresh</b> از cache؛ درخواستی نرفت", "ok");
    start();
  }
  function unmountAll() {
    if (!q.observers) return;
    q.observers = 0; q.inactiveAt = now(); ev(`همه unmount شدند: query <b>inactive</b>؛ شمارش gcTime شروع شد`, "w"); start();
  }
  function focus() {
    if (!q.observers) return ev("focus: هیچ مصرف‌کننده‌ی فعالی نیست؛ کاری نمی‌شود");
    if (isStale()) { ev("focus: داده stale است"); fetchNow("refetchOnWindowFocus"); }
    else ev("focus: داده هنوز fresh است؛ <b>refetch نمی‌شود</b>", "ok");
    start();
  }
  function invalidate() {
    if (!q.data) return;
    q.updatedAt = -1e9; ev("invalidate: داده stale علامت خورد");
    if (q.observers) fetchNow("invalidate"); start();
  }
  bMount.onclick = mount; bUnmount.onclick = unmountAll; bFocus.onclick = focus; bInv.onclick = invalidate;
  const syncLabels = () => { lStale.textContent = `${faN(st.stale)} ثانیه`; lGc.textContent = `${faN(st.gc)} ثانیه`; };
  sStale.oninput = () => { st.stale = +sStale.value; syncLabels(); };
  sGc.oninput = () => { st.gc = +sGc.value; syncLabels(); };
  syncLabels();
  function draw() {
    const t = now();
    if (q.inactiveAt != null && q.data && t - q.inactiveAt >= st.gc) { q.data = null; q.inactiveAt = null; ev("gcTime تمام شد: داده از cache <b>پاک شد</b>", "er"); }
    const fresh = q.data && !isStale();
    const age = q.data ? t - q.updatedAt : 0;
    const freshPct = q.data ? Math.max(0, 1 - age / Math.max(st.stale, 0.001)) * 100 : 0;
    const gcLeft = q.inactiveAt != null ? Math.max(0, st.gc - (t - q.inactiveAt)) : null;
    card.innerHTML = `
      <div class="vz-qh"><code>['markets']</code><span class="vz-st ${!q.data ? "none" : fresh ? "fresh" : "stale"}">${!q.data ? "no data" : fresh ? "fresh" : "stale"}</span>${q.fetching ? '<span class="vz-st fetch">fetching…</span>' : ""}</div>
      <div class="vz-kv"><span>data</span><b>${q.data ? "v" + q.data : "—"}</b></div>
      <div class="vz-kv"><span>observers</span><b>${q.observers}</b></div>
      <div class="vz-kv"><span>fresh for</span><b>${q.data && fresh ? Math.max(0, st.stale - age).toFixed(1) + "s" : "—"}</b></div>
      <div class="vz-meter"><i style="width:${freshPct}%"></i></div>
      <div class="vz-kv"><span>gc in</span><b>${gcLeft != null ? gcLeft.toFixed(1) + "s" : q.observers ? "active" : "—"}</b></div>
      <div class="vz-meter gc"><i style="width:${gcLeft != null ? (gcLeft / st.gc) * 100 : 0}%"></i></div>`;
    const W = 30;
    lane.innerHTML = `<div class="vz-h">timeline (last ${W}s)</div><div class="vz-qtrack">${q.events.filter((e) => t - e.t < W).map((e) => `<i class="${e.cls}" style="left:${100 - ((t - e.t) / W) * 100}%"></i>`).join("")}<b style="left:100%"></b></div>`;
    if (running) raf = requestAnimationFrame(draw);
  }
  function start() { if (!running) { running = true; raf = requestAnimationFrame(draw); } }
  let demoBusy = false;
  bDemo.onclick = async () => {
    if (demoBusy) return; demoBusy = true; bDemo.disabled = true;
    st.stale = 4; st.gc = 6; sStale.value = "4"; sGc.value = "6"; syncLabels();
    const step = async (fn, ms) => { fn(); await sleep(ms); };
    await step(mount, 1800);
    await step(focus, 1700);
    await step(mount, 2600);
    await step(focus, 2400);
    await step(unmountAll, 7000);
    await step(mount, 2000);
    demoBusy = false; bDemo.disabled = false;
  };
  draw();
  let demoed = false;
  return {
    visible() { start(); if (!demoed && !RM) { demoed = true; bDemo.click(); } },
    hidden() { running = false; cancelAnimationFrame(raf); },
  };
};

/* ---------- ۱۱. مسیر یک درخواست در Next.js ---------- */
VIZ["next-request"] = (stage) => {
  const scen = {
    first: [
      { say: "مرورگر <code>GET /markets/BTC</code> را می‌فرستد. صفحه هنوز خالی است.", side: "b", msg: "GET /markets/BTC →", screen: "blank", srv: [] },
      { say: "سرور <b>Server Componentها</b> را اجرا می‌کند و داده را مستقیم از data layer می‌گیرد. کد این کامپوننت‌ها هرگز به مرورگر نمی‌رود.", side: "s", srv: ["MarketPage (server)", "await getMarket()"], screen: "blank" },
      { say: "خروجی، <b>RSC payload</b> است: نتیجه‌ی نهایی Server Componentها، و برای Client Componentها فقط «ماژول X با این props».", side: "s", srv: ["RSC payload", "→ <FavoriteButton id=…> ref"], screen: "blank" },
      { say: "<b>SSR</b>: Client Componentها هم روی سرور اجرا می‌شوند تا HTML کامل اولیه ساخته شود.", side: "s", srv: ["SSR client components → HTML"], screen: "blank" },
      { say: "پاسخ <b>stream</b> می‌شود: اول shell و fallbackها. کاربر فوراً صفحه را می‌بیند (FCP)، ولی دکمه‌ها هنوز کار نمی‌کنند.", side: "b", msg: "← HTML (shell)", screen: "shell", srv: ["streaming…"] },
      { say: "داده‌ی کند (نمودار) آماده شد و تکه‌ی بعدی در <b>همان پاسخ</b> stream می‌شود و جای skeleton را می‌گیرد.", side: "b", msg: "← chunk: <PriceChart/>", screen: "streamed", srv: ["chunk sent"] },
      { say: "فقط JS <b>Client Componentها</b> دانلود می‌شود؛ نه کد Server Componentها.", side: "b", msg: "← client JS (فقط تعاملی‌ها)", screen: "streamed", js: true, srv: [] },
      { say: "<b>Hydration</b>: React درخت را با کمک RSC payload می‌سازد، با HTML تطبیق می‌دهد و eventها را وصل می‌کند. حالا صفحه تعاملی است.", side: "b", screen: "hydrated", js: true, srv: [] },
    ],
    nav: [
      { say: "صفحه‌ی BTC تعاملی است. لینک ETH وارد viewport شد و Next.js آن را <b>prefetch</b> کرد.", side: "b", msg: "prefetch RSC /markets/ETH →", screen: "hydrated", js: true, srv: ["render ETH payload"] },
      { say: "کاربر روی <code>&lt;Link href=\"/markets/ETH\"&gt;</code> کلیک می‌کند. <b>HTML کامل درخواست نمی‌شود</b>؛ فقط RSC payload.", side: "b", msg: "← RSC payload (ETH)", screen: "hydrated", js: true, srv: [] },
      { say: "React payload را با درخت فعلی ادغام می‌کند. <b>layout مشترک</b> (هدر، اتصال WebSocket، cache کوئری) دست نمی‌خورد؛ فقط بخش صفحه عوض می‌شود.", side: "b", screen: "nav", js: true, srv: [] },
    ],
  };
  const tabs = el("div", { class: "vz-tabs" });
  const body = el("div");
  stage.append(tabs, body);
  let cur = null;
  const mk = (k, l) => { const b = el("button", { type: "button", class: "vz-tab", text: l, onclick: () => load(k) }); b.dataset.k = k; tabs.append(b); };
  mk("first", "بار اول"); mk("nav", "ناوبری با Link");
  const screenHtml = (s, js) => {
    const sym = s === "nav" ? "ETH" : "BTC";
    if (s === "blank") return '<div class="vz-page blank"><span>…</span></div>';
    const chart = s === "shell" ? '<div class="vz-skel">loading chart…</div>' : `<div class="vz-chart"><svg viewBox="0 0 100 30" preserveAspectRatio="none"><polyline points="0,22 12,18 24,20 36,12 48,15 60,8 72,11 84,5 100,7" /></svg></div>`;
    const btn = `<span class="vz-favbtn${s === "hydrated" || s === "nav" ? " live" : ""}">☆ favorite${s === "hydrated" || s === "nav" ? "" : " (not interactive)"}</span>`;
    return `<div class="vz-page${s === "nav" ? " swap" : ""}"><div class="vz-ph1">Header · layout</div><div class="vz-ph2">${sym}/USDT ${btn}</div>${chart}</div>`;
  };
  function load(key) {
    cur?.stop(); body.innerHTML = "";
    [...tabs.children].forEach((b) => b.setAttribute("aria-selected", String(b.dataset.k === key)));
    const vis = el("div", { class: "vz-nx", dir: "ltr" });
    body.append(vis);
    const render = (s) => {
      vis.innerHTML = `
        <div class="vz-lanecol${s.side === "b" ? " on" : ""}"><div class="vz-h">browser</div>${screenHtml(s.screen)}
          <div class="vz-js">JS bundle: <b>${s.js ? "client components only" : "—"}</b></div></div>
        <div class="vz-msgcol">${s.msg ? `<div class="vz-msg ${s.msg.trim().startsWith("←") ? "back" : "fwd"}">${s.msg.replace(/</g, "&lt;").replace(/&lt;(\/?)PriceChart/g, "&lt;$1PriceChart")}</div>` : ""}</div>
        <div class="vz-lanecol${s.side === "s" ? " on" : ""}"><div class="vz-h">Next.js server</div>${(s.srv || []).map((x) => `<div class="vz-sline">${x.replace(/</g, "&lt;")}</div>`).join("") || '<span class="vz-empty">idle</span>'}</div>`;
    };
    cur = stepper(body, scen[key], render, { interval: 2800 });
    cur.visible();
  }
  load("first");
  return { visible() { cur?.visible(); }, hidden() { cur?.stop(); } };
};

/* ---------- ۱۲. Box model ---------- */
VIZ["box-model"] = (stage) => {
  const v = { w: 200, p: 20, b: 4, m: 16, bs: "content-box" };
  const mkSlider = (key, label, min, max) => {
    const input = el("input", { type: "range", min: String(min), max: String(max), value: String(v[key]), "aria-label": label });
    const out = el("b");
    input.oninput = () => { v[key] = +input.value; draw(); };
    return { row: el("label", { class: "vz-sl" }, el("span", { html: label }), input, out), out };
  };
  const S = { w: mkSlider("w", "<code>width</code>", 80, 260), p: mkSlider("p", "<code>padding</code>", 0, 40), b: mkSlider("b", "<code>border</code>", 0, 16), m: mkSlider("m", "<code>margin</code>", 0, 40) };
  const tog = el("div", { class: "vz-seg2", role: "group", "aria-label": "box-sizing" });
  ["content-box", "border-box"].forEach((k) => tog.append(el("button", { type: "button", class: "vz-tab", text: k, onclick: () => { v.bs = k; draw(); } })));
  const box = el("div", { class: "vz-bm", dir: "ltr" });
  const calc = el("div", { class: "vz-bmcalc", dir: "ltr" });
  stage.append(el("div", { class: "vz-bmctl" }, S.w.row, S.p.row, S.b.row, S.m.row, el("div", { class: "vz-sl" }, el("span", { html: "<code>box-sizing</code>" }), tog)), box, calc);
  function draw() {
    for (const k in S) S[k].out.textContent = v[k] + "px";
    [...tog.children].forEach((b) => b.setAttribute("aria-selected", String(b.textContent === v.bs)));
    const content = v.bs === "content-box" ? v.w : Math.max(0, v.w - 2 * v.p - 2 * v.b);
    const outer = content + 2 * v.p + 2 * v.b;
    const scale = Math.min(1, (box.clientWidth - 20) / (outer + 2 * v.m + 4) || 1);
    box.innerHTML = `<div class="vz-bm-m" style="padding:${v.m * scale}px;transform-origin:center">
        <span class="lbl">margin</span>
        <div class="vz-bm-b" style="border-width:${v.b * scale}px">
          <span class="lbl">border</span>
          <div class="vz-bm-p" style="padding:${v.p * scale}px">
            <span class="lbl">padding</span>
            <div class="vz-bm-c" style="width:${content * scale}px">${content}px</div>
          </div></div></div>`;
    const formula = v.bs === "content-box"
      ? `outer = width ${v.w} + padding 2×${v.p} + border 2×${v.b} = <b>${outer}px</b>`
      : `outer = width = <b>${outer}px</b> · content = ${v.w} − 2×${v.p} − 2×${v.b} = <b>${content}px</b>`;
    calc.innerHTML = `${formula}<br><span>space taken incl. margin: ${outer + 2 * v.m}px</span>`;
  }
  draw();
  new ResizeObserver(draw).observe(box);
};

/* ---------- ۱۳. محورهای Flexbox ---------- */
VIZ["flex-axes"] = (stage) => {
  const v = { dir: "row", jc: "flex-start", ai: "stretch", wrap: "nowrap", rtl: true };
  const group = (key, label, opts) => {
    const g = el("div", { class: "vz-seg2" });
    opts.forEach((o) => g.append(el("button", { type: "button", class: "vz-tab", text: o, onclick: () => { v[key] = o; draw(); } })));
    return { row: el("div", { class: "vz-fctl" }, el("code", { text: label }), g), g, key };
  };
  const G = [
    group("dir", "flex-direction", ["row", "column"]),
    group("jc", "justify-content", ["flex-start", "center", "space-between", "flex-end"]),
    group("ai", "align-items", ["stretch", "flex-start", "center", "flex-end"]),
  ];
  const rtl = el("label", { class: "vz-chk" }, el("input", { type: "checkbox", checked: "", onchange: (e) => { v.rtl = e.target.checked; draw(); } }), el("span", { html: '<code>dir="rtl"</code>' }));
  const box = el("div", { class: "vz-flex" });
  const note = el("p", { class: "vz-say" });
  stage.append(...G.map((g) => g.row), el("div", { class: "vz-row" }, rtl), el("div", { class: "vz-flexwrap" }, box), note);
  function draw() {
    G.forEach((g) => [...g.g.children].forEach((b) => b.setAttribute("aria-selected", String(b.textContent === v[g.key]))));
    box.setAttribute("dir", v.rtl ? "rtl" : "ltr");
    box.style.flexDirection = v.dir; box.style.justifyContent = v.jc; box.style.alignItems = v.ai;
    const row = v.dir === "row";
    box.innerHTML = ["۱", "۲", "۳"].map((n, k) => `<div class="vz-fi" style="${v.ai === "stretch" ? "" : `height:${row ? 30 + k * 14 : 34}px;`}${!row && v.ai !== "stretch" ? `width:${50 + k * 20}px;` : ""}">${n}</div>`).join("") +
      `<span class="vz-axis main ${row ? "h" : "v"} ${v.rtl && row ? "rev" : ""}">main axis → justify-content</span><span class="vz-axis cross ${row ? "v" : "h"} ${v.rtl && !row ? "rev" : ""}">cross axis → align-items</span>`;
    note.innerHTML = B(row
      ? (v.rtl ? "در RTL، محور اصلی ردیف از <b>راست</b> شروع می‌شود؛ <code>flex-start</code> یعنی راست." : "در LTR، <code>flex-start</code> یعنی چپ.") + " <code>justify-content</code> روی محور افقی و <code>align-items</code> روی محور عمودی کار می‌کند."
      : "با <code>column</code> جای محورها عوض می‌شود: حالا <code>justify-content</code> عمودی و <code>align-items</code> افقی است.");
  }
  draw();
};

/* ---------- ۱۴. Stacking context ---------- */
VIZ["stacking-context"] = (stage) => {
  const v = { transform: false, portal: false };
  const c1 = el("input", { type: "checkbox" });
  const c2 = el("input", { type: "checkbox" });
  c1.onchange = () => { v.transform = c1.checked; draw(); };
  c2.onchange = () => { v.portal = c2.checked; draw(); };
  const scene = el("div", { class: "vz-sc3", dir: "ltr" });
  const note = el("p", { class: "vz-say" });
  stage.append(el("div", { class: "vz-row" },
    el("label", { class: "vz-chk" }, c1, el("span", { html: "<code>transform</code> روی کارت A (یعنی stacking context جدید)" })),
    el("label", { class: "vz-chk" }, c2, el("span", { html: "رندر dropdown با <b>portal</b> در body" }))), scene, note);
  function draw() {
    const ctxA = v.transform && !v.portal;
    scene.innerHTML = `
      <div class="vz-cardA${v.transform ? " ctx" : ""}"><b>card A</b><small>${v.transform ? "transform: translateZ(0)" : "z-index: auto"}</small>
        ${v.portal ? "" : '<div class="vz-dd" style="z-index:9999"><code>dropdown z-index: 9999</code></div>'}</div>
      <div class="vz-cardB"><b>card B</b><small>position: relative; z-index: 1</small></div>
      ${v.portal ? '<div class="vz-dd portal"><code>dropdown (portal) z-index: 100</code></div>' : ""}`;
    scene.querySelector(".vz-dd").style.zIndex = ctxA ? "9999" : v.portal ? "100" : "9999";
    if (ctxA) scene.querySelector(".vz-cardA").style.zIndex = "0";
    note.innerHTML = B(v.portal
      ? "با portal، dropdown در stacking context ریشه رندر می‌شود و یک z-index معمولی کافی است."
      : ctxA
        ? "<b>z-index: 9999 کار نمی‌کند!</b> کارت A با transform یک stacking context جدید ساخته؛ dropdown فقط داخل A مقایسه می‌شود و کل A زیر کارت B (z-index: 1) قرار دارد."
        : "بدون context جدید، dropdown با z-index: 9999 روی کارت B قرار می‌گیرد. حالا transform را روشن کن.");
  }
  draw();
};

/* ---------- ۱۵. CORS و preflight ---------- */
VIZ["cors-preflight"] = (stage) => {
  const scen = {
    simple: [
      { say: "درخواست <b>ساده</b> (GET بدون هدر سفارشی): مرورگر مستقیم می‌فرستد و هدر <code>Origin</code> را اضافه می‌کند.", dir: "fwd", msg: "GET /api/markets\nOrigin: https://app.example" },
      { say: "سرور جواب می‌دهد و اعلام می‌کند این origin مجاز است.", dir: "back", msg: "200 OK\nAccess-Control-Allow-Origin: https://app.example" },
      { say: "مرورگر هدر را بررسی می‌کند. مطابقت دارد، پس JavaScript صفحه اجازه‌ی <b>خواندن</b> پاسخ را دارد.", dir: null, ok: true },
    ],
    pre: [
      { say: "درخواست <b>غیرساده</b>: POST با <code>Content-Type: application/json</code> و هدر <code>Authorization</code>. مرورگر هنوز درخواست اصلی را نمی‌فرستد.", dir: null },
      { say: "اول یک <b>preflight</b> با متد <code>OPTIONS</code> می‌فرستد تا اجازه بگیرد.", dir: "fwd", msg: "OPTIONS /api/orders\nAccess-Control-Request-Method: POST\nAccess-Control-Request-Headers: authorization, content-type" },
      { say: "سرور متدها و هدرهای مجاز را اعلام می‌کند. <code>Max-Age</code> می‌گوید مرورگر تا کی این اجازه را cache کند.", dir: "back", msg: "204 No Content\nAccess-Control-Allow-Origin: https://app.example\nAccess-Control-Allow-Methods: POST\nAccess-Control-Allow-Headers: authorization, content-type\nAccess-Control-Max-Age: 600" },
      { say: "اجازه گرفته شد؛ حالا درخواست <b>اصلی</b> فرستاده می‌شود.", dir: "fwd", msg: "POST /api/orders\nAuthorization: Bearer …\n{ \"side\": \"buy\", … }" },
      { say: "پاسخ اصلی هم باید هدر <code>Allow-Origin</code> داشته باشد. حالا JavaScript پاسخ را می‌خواند.", dir: "back", msg: "201 Created\nAccess-Control-Allow-Origin: https://app.example", ok: true },
    ],
    fail: [
      { say: "همان درخواست ساده، ولی سرور هدر CORS نمی‌فرستد.", dir: "fwd", msg: "GET /api/markets\nOrigin: https://app.example" },
      { say: "نکته‌ی مهم: درخواست <b>به سرور رسیده</b> و پاسخ هم برگشته! (پس CORS امنیت سرور نیست).", dir: "back", msg: "200 OK\n(no Access-Control-Allow-Origin)" },
      { say: "مرورگر پاسخ را از JavaScript <b>پنهان می‌کند</b>: fetch با <code>TypeError</code> رد می‌شود و جزئیات فقط در کنسول است. curl همین پاسخ را بی‌مشکل می‌خواند.", dir: null, bad: true },
    ],
  };
  const tabs = el("div", { class: "vz-tabs" });
  const body = el("div");
  stage.append(tabs, body);
  let cur = null;
  const mk = (k, l) => { const b = el("button", { type: "button", class: "vz-tab", text: l, onclick: () => load(k) }); b.dataset.k = k; tabs.append(b); };
  mk("simple", "درخواست ساده"); mk("pre", "با preflight"); mk("fail", "بدون هدر CORS");
  function load(key) {
    cur?.stop(); body.innerHTML = "";
    [...tabs.children].forEach((b) => b.setAttribute("aria-selected", String(b.dataset.k === key)));
    const vis = el("div", { class: "vz-cors", dir: "ltr" });
    body.append(vis);
    const render = (s) => {
      vis.innerHTML = `
        <div class="vz-actor${s.ok ? " ok" : ""}${s.bad ? " bad" : ""}"><b>browser</b><small>app.example</small><div class="vz-js2">${s.ok ? "JS can read ✓" : s.bad ? "JS blocked ✗" : "JS waiting…"}</div></div>
        <div class="vz-wirecol">${s.msg ? `<pre class="vz-pkt ${s.dir}">${s.msg.replace(/</g, "&lt;")}</pre>` : ""}</div>
        <div class="vz-actor"><b>API server</b><small>api.example</small></div>`;
    };
    cur = stepper(body, scen[key], render, { interval: 3000 });
    cur.visible();
  }
  load("pre");
  return { visible() { cur?.visible(); }, hidden() { cur?.stop(); } };
};

/* ---------- ۱۶. Core Web Vitals ---------- */
VIZ["web-vitals"] = (stage) => {
  const v = { dims: false, heavy: true };
  const c1 = el("input", { type: "checkbox" }), c2 = el("input", { type: "checkbox", checked: "" });
  const play = el("button", { type: "button", class: "vz-b vz-play", text: "بارگذاری صفحه" });
  const clickBtn = el("button", { type: "button", class: "vz-b", text: "کلیک روی «خرید»", disabled: "" });
  c1.onchange = () => { v.dims = c1.checked; };
  c2.onchange = () => { v.heavy = c2.checked; };
  const phone = el("div", { class: "vz-phone", dir: "rtl" });
  const meters = el("div", { class: "vz-meters" });
  stage.append(el("div", { class: "vz-row" },
    el("label", { class: "vz-chk" }, c1, el("span", { html: "تصویر و بنر <b>ابعاد مشخص</b> دارند" })),
    el("label", { class: "vz-chk" }, c2, el("span", { html: "تعامل کند با <b>تأخیر شبیه‌سازی‌شده</b>" }))),
    el("div", { class: "vz-row" }, play, clickBtn), el("div", { class: "vz-wv" }, phone, meters));
  const M = { lcp: null, cls: null, inp: null };
  const thresholds = { lcp: [2500, 4000], cls: [0.1, 0.25], inp: [200, 500] };
  const grade = (k, value) => {
    if (value == null) return "";
    const [good, poor] = thresholds[k];
    if (value <= good) return "good";
    return value > poor ? "poor" : "needs-improvement";
  };
  function drawMeters(t) {
    const row = (k, name, desc, val) => `<div class="vz-mrow ${grade(k, M[k])}"><b dir="ltr">${name}</b><span>${desc}</span><em dir="ltr" class="${/[\u0600-\u06FF]/.test(val) ? "fa" : ""}">${val}</em></div>`;
    meters.innerHTML = `<div class="vz-h">اعداد شبیه‌سازی‌شده</div>` +
      row("lcp", "LCP", "نمایش بزرگ‌ترین المان", M.lcp == null ? "…" : (M.lcp / 1000).toFixed(1) + "s") +
      row("cls", "CLS", "جابه‌جایی ناگهانی layout", M.cls == null ? "…" : M.cls.toFixed(2)) +
      row("inp", "INP", "تأخیر کلیک تا paint بعدی", M.inp == null ? "منتظر کلیک" : M.inp + "ms") +
      `<div class="vz-clock" dir="ltr">t = ${(t / 1000).toFixed(1)}s</div>`;
  }
  let busy = false;
  const T = (ms) => sleep(RM ? ms / 6 : ms);
  play.onclick = async () => {
    if (busy) return; busy = true; play.disabled = true; clickBtn.disabled = true;
    M.lcp = M.cls = M.inp = null;
    const dims = v.dims;
    phone.innerHTML = `<div class="vz-pg-blank">صفحه‌ی سفید…</div>`; drawMeters(0);
    await T(700);
    phone.innerHTML = `<div class="vz-ptitle">بیت‌کوین</div>${dims ? '<div class="vz-pimg ph"></div>' : ""}<p class="vz-ptext">قیمت لحظه‌ای، نمودار و سفارش‌گذاری در یک صفحه.</p><button class="vz-pbuy" type="button">خرید</button>`;
    drawMeters(700);
    await T(900);
    // تصویر اصلی (LCP) می‌رسد
    const img = phone.querySelector(".vz-pimg") || el("div", { class: "vz-pimg" });
    img.classList.remove("ph"); img.classList.add("loaded"); img.textContent = "تصویر اصلی (LCP)";
    if (!dims) { phone.querySelector(".vz-ptitle").after(img); phone.querySelector(".vz-ptext").classList.add("shift"); M.cls = 0.18; } else M.cls = 0;
    M.lcp = dims ? 1600 : 1900; drawMeters(1600);
    await T(800);
    if (!dims) { const ad = el("div", { class: "vz-pad", text: "بنر دیرآمده" }); phone.querySelector(".vz-pbuy").before(ad); M.cls = 0.27; phone.querySelector(".vz-pbuy").classList.add("shift"); }
    else { const slot = el("div", { class: "vz-pad", text: "بنر (جای رزروشده)" }); phone.querySelector(".vz-pbuy").before(slot); }
    drawMeters(2400);
    clickBtn.disabled = false; busy = false; play.disabled = false;
  };
  clickBtn.onclick = async () => {
    clickBtn.disabled = true;
    const btn = phone.querySelector(".vz-pbuy"); if (!btn) return;
    btn.classList.add("press");
    const block = v.heavy ? 420 : 60;
    const t0 = performance.now();
    await T(block);
    btn.classList.remove("press"); btn.textContent = "✓ ثبت شد"; btn.classList.add("done");
    M.inp = Math.round((v.heavy ? 420 : 60) + 24); drawMeters(2400 + (performance.now() - t0));
    clickBtn.disabled = false;
  };
  drawMeters(0);
  phone.innerHTML = '<div class="vz-pg-blank">«بارگذاری صفحه» را بزن</div>';
  let done = false;
  return { visible() { if (!done && !RM) { done = true; play.click(); } } };
};

/* ---------- ۱۷. معماری داده‌ی صفحه‌ی ترید ---------- */
VIZ["trade-arch"] = (stage) => {
  const S = [
    { say: "سرور صدها پیام در ثانیه می‌فرستد: قیمت، order book و معاملات. همه از <b>یک اتصال WebSocket مشترک</b> با کانال‌های جدا می‌آیند.", on: ["ws"] },
    { say: "هر پیام <b>sequence number</b> دارد. اگر شکافی دیده شود، یک snapshot تازه با REST گرفته می‌شود و deltaها روی آن اعمال می‌شوند.", on: ["ws", "seq", "rest"] },
    { say: "پیام‌ها مستقیم setState نمی‌شوند؛ در یک <b>بافر</b> جمع می‌شوند.", on: ["buf"] },
    { say: "<code>requestAnimationFrame</code> حداکثر <b>یک بار در هر فریم</b> بافر را به store اعمال می‌کند؛ همان چیزی که چشم می‌بیند.", on: ["buf", "raf", "store"] },
    { say: "store بیرون از React است (<code>useSyncExternalStore</code> یا Zustand). هر ویجت با <b>selector</b> فقط به داده‌ی خودش subscribe می‌کند، پس قیمت تغییر کند فقط header رندر می‌شود.", on: ["store", "w1", "w2", "w3"] },
    { say: "داده‌ی کاربر (سفارش‌ها و موجودی) در <b>TanStack Query</b> است. رویداد WebSocket مثل «سفارش پر شد» فقط invalidate می‌کند.", on: ["ws", "query", "w4"] },
    { say: "فرم سفارش با decimal و idempotency key؛ بدون optimistic. هر ویجت Error Boundary و Suspense خودش را دارد.", on: ["w5", "query"] },
  ];
  const vis = el("div", { class: "vz-arch", dir: "ltr" });
  stage.append(vis);
  vis.innerHTML = `
    <div class="vz-acol"><div class="vz-h">sources</div>
      <div class="vz-an" data-k="ws">WebSocket<small>1 shared connection</small></div>
      <div class="vz-an" data-k="rest">REST snapshot</div></div>
    <div class="vz-arr">→</div>
    <div class="vz-acol"><div class="vz-h">pipeline</div>
      <div class="vz-an" data-k="seq">seq check</div>
      <div class="vz-an" data-k="buf">buffer</div>
      <div class="vz-an" data-k="raf">rAF batch<small>≤ 1 update / frame</small></div></div>
    <div class="vz-arr">→</div>
    <div class="vz-acol"><div class="vz-h">state</div>
      <div class="vz-an" data-k="store">external store<small>selectors</small></div>
      <div class="vz-an" data-k="query">TanStack Query<small>orders · balances</small></div></div>
    <div class="vz-arr">→</div>
    <div class="vz-acol"><div class="vz-h">widgets</div>
      <div class="vz-an w" data-k="w1">Header price</div>
      <div class="vz-an w" data-k="w2">Order book<small>virtualized</small></div>
      <div class="vz-an w" data-k="w3">Chart</div>
      <div class="vz-an w" data-k="w4">My orders</div>
      <div class="vz-an w" data-k="w5">Order form</div></div>`;
  const render = (s) => vis.querySelectorAll(".vz-an").forEach((n) => n.classList.toggle("on", s.on.includes(n.dataset.k)));
  return stepper(stage, S, render, { interval: 3000 });
};


export function mountViz(name, stage, figure) {
  const fn = VIZ[name];
  if (!fn) {
    stage.textContent = "این تصویر پیدا نشد: " + name;
    return {};
  }
  return fn(stage, figure) || {};
}

export const vizNames = () => Object.keys(VIZ);
