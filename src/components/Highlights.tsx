"use client";

/*
 * Text highlights with notes, stored in localStorage.
 * Ported from the original single-file handbook: a highlight is stored as its exact text plus
 * 30 characters of context on each side, so it survives small edits to the content.
 */
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

type H = {
  id: string;
  doc: string; // "handbook/01-js"
  docTitle: string;
  exact: string;
  prefix: string;
  suffix: string;
  section: string;
  note: string;
  createdAt: string;
  _pos?: number;
  _missing?: boolean;
};

const KEY = "fe-handbook:highlights:v1";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";
const faN = (n: number) => n.toLocaleString("fa-IR");
const esc = (s: string) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const uid = () => "h" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

function load(): Map<string, H> {
  const m = new Map<string, H>();
  try {
    for (const h of JSON.parse(localStorage.getItem(KEY) || "[]")) if (h?.id) m.set(h.id, h);
  } catch {}
  return m;
}

function textIndex(root: Element) {
  const nodes: { n: Text; start: number }[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) =>
      (n.parentElement?.closest(".mk,.copy,summary,.hlpop,.vz-stage,.qh") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  let text = "";
  let n: Node | null;
  while ((n = walker.nextNode())) {
    nodes.push({ n: n as Text, start: text.length });
    text += (n as Text).nodeValue;
  }
  return { text, nodes };
}

export default function Highlights() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const store = useRef<Map<string, H>>(new Map());
  const listRef = useRef<HTMLDivElement>(null);
  const [, force] = useState(0);
  const toastRef = useRef<HTMLDivElement>(null);
  const api = useRef<{ paint: () => void; render: () => void; toast: (s: string) => void } | null>(null);

  useEffect(() => {
    store.current = load();
    const H = store.current;
    const save = () => {
      try {
        localStorage.setItem(KEY, JSON.stringify([...H.values()].map(({ _pos, _missing, ...rest }) => rest)));
      } catch {}
      window.dispatchEvent(new CustomEvent("hl:count", { detail: H.size }));
    };
    const chap = () => document.querySelector<HTMLElement>("article.chap[data-doc]");
    let tTimer: ReturnType<typeof setTimeout>;
    const toast = (msg: string) => {
      const t = toastRef.current;
      if (!t) return;
      t.textContent = msg;
      t.classList.add("on");
      clearTimeout(tTimer);
      tTimer = setTimeout(() => t.classList.remove("on"), 1800);
    };

    function sectionTitle(root: Element, start: Node) {
      let h2 = "",
        h3 = "";
      for (const h of root.querySelectorAll("h2,h3")) {
        if (!(h.compareDocumentPosition(start) & Node.DOCUMENT_POSITION_FOLLOWING)) break;
        if (h.tagName === "H2") {
          h2 = h.textContent!.trim();
          h3 = "";
        } else h3 = h.textContent!.trim();
      }
      return [h2, h3].filter(Boolean).join(" › ");
    }
    function wrapRange(idx: ReturnType<typeof textIndex>, from: number, to: number, id: string) {
      for (const it of idx.nodes) {
        const s = it.start,
          e = it.start + it.n.nodeValue!.length;
        if (e <= from || s >= to) continue;
        let node = it.n;
        const a = Math.max(from, s) - s,
          b = Math.min(to, e) - s;
        if (!node.nodeValue!.slice(a, b).trim()) continue;
        if (b < node.nodeValue!.length) node.splitText(b);
        if (a > 0) node = node.splitText(a);
        const m = document.createElement("mark");
        m.className = "hlm";
        m.dataset.hid = id;
        node.parentNode!.insertBefore(m, node);
        m.appendChild(node);
      }
    }
    function clearMarks(root: Element) {
      root.querySelectorAll("mark.hlm").forEach((m) => {
        const p = m.parentNode!;
        while (m.firstChild) p.insertBefore(m.firstChild, m);
        p.removeChild(m);
        p.normalize();
      });
    }
    function locate(h: H, t: string) {
      let i = t.indexOf(h.prefix + h.exact);
      if (i >= 0) return i + h.prefix.length;
      i = t.indexOf(h.exact + h.suffix);
      if (i >= 0) return i;
      return t.indexOf(h.exact);
    }
    function paint() {
      const root = chap();
      if (root) {
        clearMarks(root);
        const doc = root.dataset.doc!;
        for (const h of H.values()) {
          if (h.doc !== doc) continue;
          const idx = textIndex(root);
          const at = locate(h, idx.text);
          h._missing = at < 0;
          if (at >= 0) {
            h._pos = at;
            wrapRange(idx, at, at + h.exact.length, h.id);
          }
        }
      }
      render();
    }
    function sorted() {
      return [...H.values()].sort(
        (a, b) => a.doc.localeCompare(b.doc) || (a._pos ?? 1e9) - (b._pos ?? 1e9) || a.createdAt.localeCompare(b.createdAt),
      );
    }
    function render() {
      const list = listRef.current;
      window.dispatchEvent(new CustomEvent("hl:count", { detail: H.size }));
      force((x) => x + 1);
      if (!list) return;
      if (!H.size) {
        list.innerHTML = '<p class="hlempty">هنوز هایلایتی نداری. هر جای متن را انتخاب کن و روی «هایلایت» بزن.</p>';
        return;
      }
      const cur = chap()?.dataset.doc;
      let html = "",
        last: string | null = null;
      for (const h of sorted()) {
        if (h.doc !== last) {
          html += `<h3 class="hlch">${esc(h.docTitle)}</h3>`;
          last = h.doc;
        }
        html += `<article class="hli" data-hid="${esc(h.id)}">
          ${h.section ? `<p class="hls">${esc(h.section)}</p>` : ""}
          <blockquote>${esc(h.exact)}</blockquote>
          ${h.doc === cur && h._missing ? '<p class="hlwarn">این بخش از متن در نسخه‌ی فعلی پیدا نشد.</p>' : ""}
          <textarea rows="2" placeholder="یادداشت…" aria-label="یادداشت">${esc(h.note || "")}</textarea>
          <div class="hlact"><button type="button" data-a="go">برو به متن</button><button type="button" data-a="rm">حذف</button></div>
        </article>`;
      }
      list.innerHTML = html;
    }
    api.current = { paint, render, toast };

    // --- creation popup
    const pop = document.createElement("div");
    pop.className = "hlpop";
    pop.hidden = true;
    pop.innerHTML = '<button type="button" data-a="add">هایلایت</button>';
    document.body.appendChild(pop);
    let pending: { r: Range; root: HTMLElement } | null = null;
    const current = () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
      const r = sel.getRangeAt(0);
      const a = r.startContainer.parentElement?.closest<HTMLElement>("article.chap[data-doc]");
      const b = r.endContainer.parentElement?.closest("article.chap[data-doc]");
      if (!a || a !== b || !sel.toString().trim()) return null;
      if (r.startContainer.parentElement?.closest(".mk,summary,.rail,.hlpanel,.vz-stage")) return null;
      return { r, root: a };
    };
    const showPop = () => {
      const s = current();
      if (!s) {
        pop.hidden = true;
        pending = null;
        return;
      }
      pending = s;
      const rect = s.r.getBoundingClientRect();
      pop.hidden = false;
      pop.style.top = window.scrollY + rect.bottom + 8 + "px";
      pop.style.left =
        Math.min(
          Math.max(8, window.scrollX + rect.left + rect.width / 2 - pop.offsetWidth / 2),
          document.documentElement.clientWidth - pop.offsetWidth - 8,
        ) + "px";
    };
    let selTimer: ReturnType<typeof setTimeout>;
    const onSel = () => {
      clearTimeout(selTimer);
      selTimer = setTimeout(showPop, 250);
    };
    document.addEventListener("selectionchange", onSel);
    pop.addEventListener("mousedown", (e) => e.preventDefault());
    pop.addEventListener("click", () => {
      if (!pending) return;
      const { r, root } = pending;
      const idx = textIndex(root);
      const posOf = (node: Node, off: number) => {
        for (const it of idx.nodes) if (it.n === node) return it.start + off;
        return -1;
      };
      let from = posOf(r.startContainer, r.startOffset);
      let to = posOf(r.endContainer, r.endOffset);
      if (r.startContainer.nodeType !== 3 || r.endContainer.nodeType !== 3 || from < 0 || to < 0) {
        const exact = window.getSelection()!.toString();
        from = idx.text.indexOf(exact);
        to = from + exact.length;
        if (from < 0) {
          pop.hidden = true;
          return;
        }
      }
      while (from < to && /\s/.test(idx.text[from])) from++;
      while (to > from && /\s/.test(idx.text[to - 1])) to--;
      if (to - from < 2) {
        pop.hidden = true;
        return;
      }
      const h: H = {
        id: uid(),
        doc: root.dataset.doc!,
        docTitle: root.dataset.title || document.title,
        exact: idx.text.slice(from, to),
        prefix: idx.text.slice(Math.max(0, from - 30), from),
        suffix: idx.text.slice(to, to + 30),
        section: sectionTitle(root, r.startContainer),
        note: "",
        createdAt: new Date().toISOString(),
      };
      H.set(h.id, h);
      window.getSelection()!.removeAllRanges();
      pop.hidden = true;
      pending = null;
      save();
      paint();
      toast("هایلایت ذخیره شد");
    });

    // --- click on an existing highlight
    const mpop = document.createElement("div");
    mpop.className = "hlpop";
    mpop.hidden = true;
    mpop.innerHTML = '<button type="button" data-a="note">یادداشت</button><button type="button" data-a="del">حذف هایلایت</button>';
    document.body.appendChild(mpop);
    let activeId: string | null = null;
    const onDocClick = (e: MouseEvent) => {
      const m = (e.target as HTMLElement).closest<HTMLElement>("mark.hlm");
      if (!m || !window.getSelection()!.isCollapsed) {
        if (!(e.target as HTMLElement).closest(".hlpop")) mpop.hidden = true;
        return;
      }
      activeId = m.dataset.hid!;
      const rect = m.getBoundingClientRect();
      mpop.hidden = false;
      mpop.style.top = window.scrollY + rect.bottom + 6 + "px";
      mpop.style.left = Math.max(8, window.scrollX + rect.left) + "px";
    };
    document.addEventListener("click", onDocClick);
    mpop.addEventListener("click", (e) => {
      const a = (e.target as HTMLElement).closest("button")?.dataset.a;
      if (!a || !activeId) return;
      mpop.hidden = true;
      if (a === "del") {
        H.delete(activeId);
        save();
        paint();
      }
      if (a === "note") {
        setOpen(true);
        const id = activeId;
        setTimeout(() => {
          const it = listRef.current?.querySelector<HTMLElement>(`[data-hid="${CSS.escape(id)}"]`);
          if (it) {
            it.scrollIntoView({ block: "center" });
            it.querySelector("textarea")?.focus();
          }
        }, 50);
      }
    });
    const onScroll = () => (mpop.hidden = true);
    document.addEventListener("scroll", onScroll, { passive: true });

    // --- panel list events
    const list = listRef.current!;
    const onListClick = (e: MouseEvent) => {
      const b = (e.target as HTMLElement).closest("button");
      if (!b) return;
      const id = b.closest<HTMLElement>(".hli")!.dataset.hid!;
      const h = H.get(id);
      if (!h) return;
      if (b.dataset.a === "rm") {
        H.delete(id);
        save();
        paint();
      }
      if (b.dataset.a === "go") {
        const root = chap();
        if (root?.dataset.doc !== h.doc) {
          const [c, s] = h.doc.split("/");
          window.location.href = `${BASE}/${c}/${s}/#hl-${id}`;
          return;
        }
        if (window.matchMedia("(max-width: 900px)").matches) setOpen(false);
        flash(id);
      }
    };
    const onListChange = (e: Event) => {
      const t = e.target as HTMLTextAreaElement;
      if (t.tagName !== "TEXTAREA") return;
      const h = H.get(t.closest<HTMLElement>(".hli")!.dataset.hid!);
      if (!h) return;
      const v = t.value.trim();
      if (v === (h.note || "")) return;
      h.note = v;
      save();
      toast("یادداشت ذخیره شد");
    };
    list.addEventListener("click", onListClick);
    list.addEventListener("change", onListChange);

    const onOpen = () => setOpen(true);
    const onPing = () => window.dispatchEvent(new CustomEvent("hl:count", { detail: H.size }));
    window.addEventListener("hl:open", onOpen);
    window.addEventListener("hl:ping", onPing);
    onPing();

    return () => {
      document.removeEventListener("selectionchange", onSel);
      document.removeEventListener("click", onDocClick);
      document.removeEventListener("scroll", onScroll);
      list.removeEventListener("click", onListClick);
      list.removeEventListener("change", onListChange);
      window.removeEventListener("hl:open", onOpen);
      window.removeEventListener("hl:ping", onPing);
      pop.remove();
      mpop.remove();
    };
  }, []);

  // repaint marks for the page we are on
  useEffect(() => {
    const t = setTimeout(() => {
      api.current?.paint();
      if (location.hash.startsWith("#hl-")) flash(location.hash.slice(4));
    }, 60);
    return () => clearTimeout(t);
  }, [path]);

  useEffect(() => {
    document.body.classList.toggle("hlopen", open);
    if (!open) return;
    api.current?.render();
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [open]);

  const asMarkdown = () => {
    const H = store.current;
    const d = new Date().toLocaleDateString("fa-IR");
    let out = `# هایلایت‌های هندبوک مصاحبه‌ی فرانت‌اند\n\nتاریخ خروجی: ${d} · تعداد: ${faN(H.size)}\n`;
    let lastC: string | null = null,
      lastS: string | null = null;
    for (const h of [...H.values()].sort((a, b) => a.doc.localeCompare(b.doc) || a.createdAt.localeCompare(b.createdAt))) {
      if (h.doc !== lastC) {
        out += `\n## ${h.docTitle}\n`;
        lastC = h.doc;
        lastS = null;
      }
      if (h.section && h.section !== lastS) {
        out += `\n### ${h.section}\n`;
        lastS = h.section;
      }
      out += `\n> ${h.exact.replace(/\n+/g, " ")}\n`;
      if (h.note) out += `\nیادداشت: ${h.note}\n`;
    }
    return out;
  };
  const copy = () => {
    if (!store.current.size) return api.current?.toast("هایلایتی برای کپی نیست");
    navigator.clipboard
      .writeText(asMarkdown())
      .then(() => api.current?.toast("کپی شد (Markdown)"))
      .catch(() => api.current?.toast("کپی نشد"));
  };
  const download = () => {
    if (!store.current.size) return api.current?.toast("هایلایتی برای خروجی نیست");
    const blob = new Blob([asMarkdown()], { type: "text/markdown;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "frontend-handbook-highlights.md";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <>
      <aside className="hlpanel" hidden={!open} aria-label="هایلایت‌ها">
        <div className="hlhead">
          <h2>هایلایت‌ها ({faN(store.current.size)})</h2>
          <button type="button" className="btn" onClick={() => setOpen(false)}>
            بستن
          </button>
        </div>
        <p className="hlsync">فقط در همین مرورگر ذخیره می‌شود.</p>
        <div className="hlbar">
          <button type="button" className="btn" onClick={download}>
            دانلود فایل Markdown
          </button>
          <button type="button" className="btn" onClick={copy}>
            کپی همه
          </button>
        </div>
        <div ref={listRef} id="hllist" />
      </aside>
      <div className="hltoast" role="status" ref={toastRef} />
    </>
  );
}

function flash(id: string) {
  const ms = document.querySelectorAll<HTMLElement>(`mark.hlm[data-hid="${CSS.escape(id)}"]`);
  if (!ms.length) return;
  const d = ms[0].closest("details");
  if (d) d.open = true;
  ms[0].scrollIntoView({ block: "center" });
  ms.forEach((x) => {
    x.classList.add("flash");
    setTimeout(() => x.classList.remove("flash"), 1600);
  });
}
