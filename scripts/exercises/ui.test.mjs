import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import React from "react";
import { createPortal } from "react-dom";
import swc from "next/dist/build/swc/index.js";
import { code, evaluate, ids } from "./load.mjs";

const { window } = new JSDOM("<!doctype html><body></body>", { url: "https://handbook.test/" });
Object.assign(globalThis, {
  window,
  document: window.document,
  getComputedStyle: window.getComputedStyle.bind(window),
  IS_REACT_ACT_ENVIRONMENT: true,
});
const { createRoot } = await import("react-dom/client");
await swc.loadBindings();

const { act, createElement: h } = React;
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const click = (el) => act(() => el.click());
const key = (el, key, props) => act(() => el.dispatchEvent(new window.KeyboardEvent("keydown", {
  key, bubbles: true, cancelable: true, ...props,
})));
const focus = (el) => act(() => el.focus());
const input = (el, value) => act(() => {
  Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set.call(el, value);
  el.dispatchEvent(new window.Event("input", { bubbles: true }));
});
const tick = (t, ms) => act(async () => { t.mock.timers.tick(ms); });
const button = (text) => $$("button").find((el) => el.textContent.trim() === text);
const deferred = () => {
  let resolve, reject;
  const promise = new Promise((ok, fail) => { resolve = ok; reject = fail; });
  return { promise, resolve, reject };
};

const cases = {
  async U1(t) {
    await mount(t, "U1", "Accordion", {
      sections: [{ id: "a", title: "First", content: "Alpha" }, { id: "b", title: "Second", content: "Beta" }],
    });
    const [a, b] = $$("button");
    focus(a);
    key(a, "ArrowDown");
    assert.equal(document.activeElement, b);
    click(a);
    assert.equal(a.getAttribute("aria-expanded"), "true");
    click(b);
    assert.equal(a.getAttribute("aria-expanded"), "false");
    assert.equal(b.getAttribute("aria-expanded"), "true");
  },
  async U2(t) {
    window.history.replaceState({}, "", "?tab=b");
    t.after(() => window.history.replaceState({}, "", "/"));
    await mount(t, "U2", "Tabs", {
      tabs: [{ id: "a", label: "A", content: "Alpha" }, { id: "b", label: "B", content: "Beta" }],
      syncWithUrl: true, dir: "rtl",
    });
    const [a, b] = $$('[role=tab]');
    assert.equal(b.tabIndex, 0);
    focus(b);
    key(b, "ArrowRight");
    assert.equal(document.activeElement, a);
    assert.equal(a.getAttribute("aria-selected"), "true");
    assert.equal(window.location.search, "?tab=a");
    assert.equal($('[role=tabpanel]:not([hidden])').textContent.trim(), "Alpha");
  },
  async U3(t) {
    t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
    const requests = [], selections = [];
    await mount(t, "U3", "Autocomplete", {
      fetchSuggestions(query, { signal }) {
        const job = deferred();
        requests.push({ ...job, query, signal });
        return job.promise; // deliberately ignores abort
      },
      debounceMs: 20,
      onSelect: (item) => selections.push(item.id),
    });
    const field = $('[role=combobox]');
    focus(field);
    input(field, "ab"); await tick(t, 20);
    key(field, "ArrowUp"); key(field, "Enter");
    assert.deepEqual(selections, []);
    input(field, "abc"); await tick(t, 20);
    input(field, "ab"); await tick(t, 20);
    assert.deepEqual(requests.map((r) => r.query), ["ab", "abc", "ab"]);
    assert.equal(requests[0].signal.aborted, true);
    await act(async () => requests[0].resolve([{ id: "old", label: "Old" }]));
    assert.equal($('[role=option]'), null);
    await act(async () => requests[2].reject(Error("offline")));
    assert.ok($('[role=alert]'));
    click(button("تلاش دوباره"));
    await tick(t, 20);
    await act(async () => requests[3].resolve([{ id: "new", label: "New" }]));
    key(field, "ArrowDown");
    assert.equal(field.getAttribute("aria-activedescendant"), $('[role=option]').id);
    key(field, "Escape"); key(field, "Enter");
    assert.deepEqual(selections, []);
    key(field, "ArrowDown"); key(field, "ArrowDown"); key(field, "Enter");
    assert.deepEqual(selections, ["new"]);
  },
  async U4(t) {
    const rows = [{ id: "1", name: "Beta" }, { id: "2", name: "Alpha" }];
    await mount(t, "U4", "DataTable", { rows, columns: [{ key: "name", label: "Name" }], pageSizeOptions: [1] });
    click(button("Name"));
    assert.equal($("tbody td").textContent, "Alpha");
    click(button("بعدی"));
    assert.equal($("tbody td").textContent, "Beta");
    input($("input"), "alp");
    assert.equal($("tbody td").textContent, "Alpha");
    assert.equal(button("بعدی").getAttribute("aria-disabled"), "true");
    assert.equal(rows[0].name, "Beta");
  },
  async U5(t) {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
    t.after(() => { window.matchMedia = originalMatchMedia; });
    await mount(t, "U5", "Carousel", { images: [
      { src: "/a.png", alt: "A", duration: 10 },
      { src: "/b.png", alt: "B", duration: 50 },
    ] });
    await tick(t, 10);
    assert.equal($("img").alt, "B");
    click(button("توقف پخش"));
    const next = $('[aria-label="اسلاید بعدی"]');
    focus(next);
    act(() => next.blur());
    await tick(t, 100);
    assert.equal($("img").alt, "B");
    click(button("شروع پخش"));
    await tick(t, 50);
    assert.equal($("img").alt, "A");
  },
  async U6(t) {
    const submitted = [];
    await mount(t, "U6", "CodeInput", { length: 4, onComplete: (code) => submitted.push(code) });
    const field = $("input");
    focus(field);
    input(field, "۱۲٣4");
    assert.equal(field.value, "1234");
    assert.equal($$("input").length, 1);
    assert.deepEqual(submitted, ["1234"]);
    input(field, "123");
    assert.equal(field.value, "123");
    const paste = new window.Event("paste", { bubbles: true, cancelable: true });
    Object.defineProperty(paste, "clipboardData", { value: { getData: () => "00 83" } });
    act(() => field.dispatchEvent(paste));
    assert.deepEqual(submitted, ["1234", "0083"]);
    assert.equal(document.activeElement, field);
  },
  async U7(t) {
    await mount(t, "U7", "FileExplorer", { data: [
      { id: "r", name: "a.txt" }, { id: "f", name: "ZFolder", children: [{ id: "d", name: "child.txt" }] },
    ] });
    const folder = $("button");
    assert.equal($("ul").firstElementChild.contains(folder), true);
    assert.equal($("ul").textContent.includes("child.txt"), false);
    click(folder);
    assert.equal(folder.getAttribute("aria-expanded"), "true");
    assert.ok($("ul").textContent.includes("child.txt"));
    click(folder);
    assert.equal($("ul").textContent.includes("child.txt"), false);
  },
  async U8(t) {
    let count = 0;
    const trigger = document.body.appendChild(document.createElement("button"));
    trigger.focus();
    document.body.style.overflow = "auto";
    t.mock.method(window.HTMLElement.prototype, "getClientRects", function () {
      return this.closest("[hidden]") ? [] : [{}];
    });
    const children = h(React.Fragment, null,
      h("button", { disabled: true }, "Disabled"), h("button", { hidden: true }, "Hidden"),
      h("button", null, "Confirm"));
    const { render } = await mount(t, "U8", "Modal", { open: true, title: "Confirm", children, onClose: () => count++ });
    assert.equal(trigger.hasAttribute("inert"), true);
    assert.equal(document.activeElement.tagName, "H2");
    assert.equal(document.activeElement.textContent, "Confirm");
    key(document.activeElement, "Tab", { shiftKey: true });
    assert.equal(document.activeElement.textContent, "بستن");
    key(document.activeElement, "Escape");
    assert.equal(count, 1);
    render({ open: false, title: "Confirm" });
    assert.equal(trigger.hasAttribute("inert"), false);
    assert.equal(document.body.style.overflow, "auto");
    assert.equal(document.activeElement, trigger);
  },
  async U9(t) {
    const requests = [], observers = [];
    class IntersectionObserver {
      constructor(fn) { this.trigger = () => fn([{ isIntersecting: true }]); observers.push(this); }
      observe() {}
      disconnect() { this.disconnected = true; }
    }
    const { unmount } = await mount(t, "U9", "Feed", { fetchPage(cursor, { signal }) {
      const job = deferred();
      requests.push({ ...job, cursor, signal });
      return job.promise;
    } }, { IntersectionObserver });
    act(() => { observers[0].trigger(); observers[0].trigger(); });
    assert.equal(requests.length, 1);
    await act(async () => requests[0].reject(Error("offline")));
    assert.ok($('[role=alert]'));
    click(button("تلاش دوباره"));
    await act(async () => requests[1].resolve({ items: [{ id: 1, title: "First" }], nextCursor: 0 }));
    assert.equal($("li").textContent, "First");
    click(button("نمایش بیشتر"));
    assert.equal(requests[2].cursor, 0);
    unmount();
    assert.equal(requests[2].signal.aborted, true);
    assert.equal(observers.at(-1).disconnected, true);
  },
  async U10(t) {
    const { createStarRating } = await exportsFor("U10", "createStarRating", { AbortController: window.AbortController });
    const host = document.body.appendChild(document.createElement("div"));
    const calls = [];
    const rating = createStarRating(host, { max: 3, onChange: (value) => calls.push(value) });
    t.after(rating.destroy);
    host.style.direction = "rtl";
    const stars = $$('[role=radio]');
    stars[0].focus();
    key(stars[0], "ArrowRight");
    assert.equal(document.activeElement, stars[2]);
    assert.equal(stars[2].getAttribute("aria-checked"), "true");
    click(stars[1]);
    assert.equal(rating.getValue(), 2);
    assert.deepEqual(calls, [3, 2]);
  },
  async U11(t) {
    const requests = [];
    await mount(t, "U11", "LikeButton", { postId: "a", initialLiked: false, initialCount: 6 }, {
      fetch: () => { const job = deferred(); requests.push(job); return job.promise; },
    });
    const btn = $("button");
    click(btn); click(btn);
    assert.equal(btn.getAttribute("aria-pressed"), "true");
    assert.equal(requests.length, 1);
    await act(async () => requests[0].resolve({ ok: false }));
    assert.equal(btn.getAttribute("aria-pressed"), "false");
    assert.ok($('[role=alert]'));
    click(btn);
    await act(async () => requests[1].resolve({ ok: true, status: 204 }));
    assert.equal(btn.getAttribute("aria-pressed"), "true");
    assert.equal($('[role=alert]'), null);
  },
  async U12(t) {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    await mount(t, "U12", "GridLights", {});
    const cells = $$("button");
    cells.forEach(click);
    assert.equal(cells.length, 8);
    assert.ok(cells.every((cell) => cell.getAttribute("aria-disabled") === "true"));
    await tick(t, 300);
    assert.equal(cells.at(-1).getAttribute("aria-pressed"), "false");
    assert.equal(cells[0].getAttribute("aria-pressed"), "true");
    for (let i = 0; i < 7; i++) await tick(t, 300);
    assert.ok(cells.every((cell) => cell.getAttribute("aria-disabled") === "false" && cell.getAttribute("aria-pressed") === "false"));
  },
  async U13(t) {
    const items = Array.from({ length: 100 }, (_, id) => ({ id }));
    const { host } = await mount(t, "U13", "VirtualList", {
      items, itemHeight: 10, height: 50, overscan: 1, renderItem: (item) => `row-${item.id}`,
    });
    const viewport = host.querySelector("[role=region]");
    const list = viewport.firstChild;
    assert.equal(list.firstChild.textContent, "row-0");
    assert.equal(list.children.length, 6);
    viewport.scrollTop = 500;
    act(() => viewport.dispatchEvent(new window.Event("scroll")));
    assert.equal(list.firstChild.textContent, "row-49");
    assert.equal(list.children.length, 7);
  },
};

async function exportsFor(id, name, context = {}) {
  const { code: compiled } = await swc.transform(code(id), {
    filename: `${id}.jsx`,
    jsc: { target: "es2022", parser: { syntax: "ecmascript", jsx: true }, transform: { react: { runtime: "classic" } } },
  });
  return evaluate(compiled, [name], { React, ...React, createPortal, ...context });
}

async function mount(t, id, name, props, context) {
  const { [name]: Component } = await exportsFor(id, name, context);
  const host = document.body.appendChild(document.createElement("div"));
  const root = createRoot(host);
  let mounted = true;
  const render = (props) => act(() => root.render(h(Component, props)));
  const unmount = () => {
    if (mounted) act(() => root.unmount());
    mounted = false;
  };
  t.after(unmount);
  render(props);
  return { host, render, unmount };
}

assert.deepEqual(Object.keys(cases), ids("U"));
for (const [id, run] of Object.entries(cases)) test(id, async (t) => {
  try { await run(t); }
  finally { t.after(() => document.body.replaceChildren()); }
});
