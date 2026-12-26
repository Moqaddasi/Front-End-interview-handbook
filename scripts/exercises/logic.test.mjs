import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { code, evaluate, ids } from "./load.mjs";

const cases = {
  C1(t) {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    const { debounce } = load("C1", "debounce");
    const calls = [];
    const obj = { run: debounce(function (x) { calls.push(x); return this; }, 10, { leading: true }) };
    assert.equal(obj.run(1), obj);
    obj.run(2);
    assert.equal(obj.run.flush(), obj);
    obj.run(3);
    obj.run(4);
    obj.run.cancel();
    t.mock.timers.tick(10);
    assert.deepEqual(calls, [1, 2, 3]);
    const leading = debounce((x) => calls.push(x), 10, { leading: true, trailing: false });
    leading(5);
    leading(6);
    leading.flush();
    const trailing = debounce((x) => calls.push(x), 10);
    trailing(7);
    trailing(8);
    t.mock.timers.tick(10);
    assert.deepEqual(calls, [1, 2, 3, 5, 8]);
  },
  C2(t) {
    t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
    const { throttle } = load("C2", "throttle");
    const calls = [];
    const fn = throttle((x) => calls.push(x), 20);
    fn(1); fn(2); fn(3);
    assert.deepEqual(calls, [1]);
    t.mock.timers.tick(20);
    assert.deepEqual(calls, [1, 3]);
  },
  async C3(t) {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    const { sleep, withTimeout } = load("C3", "sleep withTimeout");
    const controller = new AbortController();
    const cancelled = sleep(10, controller);
    controller.abort();
    await assert.rejects(cancelled, { name: "AbortError" });
    await assert.rejects(sleep(10, controller), { name: "AbortError" });
    const timed = withTimeout(new Promise(() => {}), 10);
    t.mock.timers.tick(10);
    await assert.rejects(timed, /Timed out/);
    const done = sleep(10);
    t.mock.timers.tick(10);
    await done;
    assert.equal(await withTimeout(Promise.resolve(2), 10), 2);
  },
  async C4() {
    const { promiseAll } = load("C4", "promiseAll");
    const slow = deferred();
    const out = promiseAll([slow.promise, 2, , 4]);
    slow.resolve(1);
    assert.deepEqual(await out, [1, 2, undefined, 4]);
    assert.deepEqual(await promiseAll(new Set([3, 4])), [3, 4]);
    assert.deepEqual(await promiseAll([]), []);
    await assert.rejects(promiseAll([Promise.reject(new Error("broken"))]), /broken/);
    await assert.rejects(promiseAll({ length: 1 }), TypeError);
  },
  async C5() {
    const { promiseAllSettled, promiseRace, promiseAny } = evaluate(
      code("C4") + code("C5"), ["promiseAllSettled", "promiseRace", "promiseAny"],
    );
    assert.deepEqual(await promiseAllSettled([1, Promise.reject("x")]), [
      { status: "fulfilled", value: 1 }, { status: "rejected", reason: "x" },
    ]);
    await assert.rejects(promiseAllSettled(null), TypeError);
    assert.equal(await promiseRace([new Promise(() => {}), 2]), 2);
    assert.equal(await promiseAny([Promise.reject("x"), 3]), 3);
    await assert.rejects(promiseAny([]), { name: "AggregateError", errors: [] });
    await assert.rejects(promiseAny([Promise.reject("x"), Promise.reject("y")]),
      { name: "AggregateError", errors: ["x", "y"] });
  },
  async C6() {
    const delays = [];
    const { retry } = load("C6", "retry", {
      Math: { random: () => 0 },
      setTimeout: (callback, ms) => { delays.push(ms); callback(); },
    });
    assert.equal(await retry((i) => { if (i < 2) throw Error("offline"); return i; }), 2);
    assert.deepEqual(delays, [150, 300]);
    await assert.rejects(retry(() => { throw Error("invalid"); }, { shouldRetry: () => false }), /invalid/);
    assert.equal(delays.length, 2);
  },
  async C7() {
    const { mapLimit } = load("C7", "mapLimit");
    const gates = Array.from({ length: 4 }, deferred);
    const started = [];
    const job = mapLimit([0, 1, 2, 3], 2, (i) => { started.push(i); return gates[i].promise; });
    assert.deepEqual(started, [0, 1]);
    gates[1].resolve("b"); await Promise.resolve();
    assert.deepEqual(started, [0, 1, 2]);
    gates[0].resolve("a"); await Promise.resolve();
    gates[2].resolve("c"); gates[3].resolve("d");
    assert.deepEqual(await job, ["a", "b", "c", "d"]);
    await assert.rejects(mapLimit([1], 0, (x) => x), RangeError);
    await assert.rejects(mapLimit([1, 2], 1, () => { throw Error("failed"); }), /failed/);
  },
  async C8() {
    let calls = 0;
    const { promisify, fetchOnce } = load("C8", "promisify fetchOnce", {
      fetch: async () => ++calls === 1 ? { ok: false, status: 500 } : { ok: true, json: async () => 7 },
    });
    assert.equal(await promisify(function (n, cb) { cb(null, this.base + n); }).call({ base: 2 }, 3), 5);
    const a = fetchOnce("/data");
    assert.equal(a, fetchOnce("/data"));
    await assert.rejects(a, /500/);
    assert.equal(await fetchOnce("/data"), 7);
    assert.equal(calls, 2);
  },
  C9() {
    const { EventEmitter } = load("C9", "EventEmitter");
    const emitter = new EventEmitter();
    let calls = 0;
    const first = emitter.on("x", () => { first.off(); emitter.emit("x"); });
    emitter.once("x", () => calls++);
    assert.equal(emitter.emit("x"), true);
    assert.equal(calls, 1);
    assert.equal(emitter.emit("x"), false);
  },
  C10() {
    const { deepEqual } = load("C10", "deepEqual");
    const a = { data: new Map([["a", new Set([1])]]) }, b = { data: new Map([["a", new Set([1])]]) };
    a.self = a; b.self = b;
    assert.equal(deepEqual(a, b), true);
    b.data.get("a").add(2);
    assert.equal(deepEqual(a, b), false);
    assert.equal(deepEqual(new Date(0), new Date(1)), false);
  },
  C11() {
    const { deepClone } = load("C11", "deepClone");
    const shared = new Date();
    const a = { date: shared, map: new Map([[shared, new Set([shared])]]), sparse: [, 2] };
    a.self = a;
    const b = deepClone(a);
    assert.notEqual(a, b);
    assert.equal(b.self, b);
    assert.notEqual(b.date, shared);
    assert.deepEqual(b.sparse, a.sparse);
    assert.equal(b.map.get(b.date).has(b.date), true);
  },
  C12() {
    const { curry, sum } = load("C12", "curry sum");
    const plus = curry((a, b, c) => a + b + c);
    assert.equal(plus(1)(2, 3), 6);
    assert.equal(plus(1, 2)(3), 6);
    assert.equal(sum(1)(0)(-2)(), -1);
  },
  async C13() {
    const { memoize } = load("C13", "memoize");
    const a = deferred(), b = deferred();
    let count = 0;
    const read = memoize(() => (++count === 1 ? a.promise : b.promise));
    const first = read("x");
    assert.equal(read("x"), first);
    read.clear();
    const second = read("x");
    a.reject(Error("obsolete"));
    await assert.rejects(first, /obsolete/);
    assert.equal(read("x"), second);
    b.resolve(2);
    assert.equal(await second, 2);
  },
  C14() {
    const { classNames } = load("C14", "classNames");
    assert.equal(classNames("base", { active: true, hidden: false }, ["lg", [null, 2]], 0), "base active lg 2");
    assert.equal(classNames(), "");
  },
  C15() {
    const { compose, pipe } = load("C15", "compose pipe");
    const f = (x) => x + 1, g = (x) => 2 * x;
    assert.equal(compose(f, g)(3), 7);
    assert.equal(pipe(f, g)(3), 8);
    assert.equal(pipe()(3), 3);
  },
  C16() {
    const { get, set } = load("C16", "get set");
    const obj = {};
    assert.equal(set(obj, "a.b[0].c", 2), obj);
    assert.deepEqual(obj, { a: { b: [{ c: 2 }] } });
    assert.equal(get(obj, ["a", "b", 0, "c"]), 2);
    assert.equal(get(obj, "missing.value", 3), 3);
    assert.equal(get(Object.create({ inherited: 2 }), "inherited", 3), 3);
    assert.throws(() => set(obj, [], 0), TypeError);
  },
  C17() {
    const { Model } = load("C17", "Model", { console: { log() {} } });
    const m = new Model({ count: 1 });
    const changes = [];
    const off = m.on("change", (...args) => changes.push(args));
    m.set("count", 1).set("count", 2).unset("count");
    off();
    m.set("count", 3);
    assert.deepEqual(changes, [["count", 2, 1], ["count", undefined, 2]]);
    assert.equal(m.get("count"), 3);
  },
  async C18() {
    const calls = [];
    const { createApiClient } = load("C18", "createApiClient", {
      fetch: async (url, opts) => {
        calls.push([url, opts]);
        return opts.method === "DELETE" ? { ok: true, status: 204 } : { ok: true, json: async () => 7 };
      },
    });
    const client = createApiClient("/api").path("/users");
    assert.equal(await client.query({ page: 2 }).get(), 7);
    assert.equal(await client.path("/9").delete(), null);
    await client.post({ name: "Ali" });
    assert.deepEqual(calls.map(([url]) => url), ["/api/users?page=2", "/api/users/9", "/api/users"]);
    assert.equal(calls[0][1].headers["Content-Type"], undefined);
    assert.equal(calls[2][1].body, '{"name":"Ali"}');
  },
  C19() {
    const { LRUCache } = load("C19", "LRUCache");
    const cache = new LRUCache(2);
    cache.put("x", 1); cache.put("y", 2);
    assert.equal(cache.get("x"), 1);
    cache.put("z", 3);
    assert.equal(cache.get("y"), -1);
    assert.equal(cache.get("z"), 3);
    assert.throws(() => new LRUCache(-1), RangeError);
  },
  C20() {
    const { mergeData } = load("C20", "mergeData");
    assert.deepEqual(mergeData([
      { user: 8, duration: 7, equipment: ["b"] },
      { user: 1, duration: 1, equipment: [] },
      { user: 8, duration: 2, equipment: ["a", "b"] },
    ]), [{ user: 8, duration: 9, equipment: ["a", "b"] }, { user: 1, duration: 1, equipment: [] }]);
  },
  C21() {
    const verify = `
      return [
        [, 2].myMap(function (x) { return x * this.n; }, { n: 3 }),
        [2, 3].myFilter((x, i, data) => { data.push(9); return x === 2; }),
        [, 2, 4].myReduce((a, b) => a + b), [2, 3].square(),
        (() => { try { [].myReduce((a,b) => a+b); } catch (e) { return e.name; } })(),
      ];
    `;
    const names = ["myMap", "myFilter", "myReduce", "square"];
    try {
      assert.deepEqual(new Function(code("C21") + verify)(), [[, 6], [2], 6, [4, 9], "TypeError"]);
    } finally { names.forEach((name) => delete Array.prototype[name]); }
  },
  C22() {
    try {
      const result = new Function(code("C22") + `
        class Point { constructor(x, y) { this.x = x; this.y = y; } }
        const Bound = Point.myBind({ x: 0 }, 3);
        const point = new Bound(4);
        const strictThis = function () { "use strict"; return this; };
        return [point instanceof Point, point instanceof Bound, point.x, point.y, strictThis.myCall(null)];
      `)();
      assert.deepEqual(result, [true, true, 3, 4, null]);
    } finally {
      delete Function.prototype.myBind;
      delete Function.prototype.myCall;
    }
  },
  C23() {
    const { flatten, flattenIterative } = load("C23", "flatten flattenIterative");
    const arr = [1, , [2, , [3]]];
    for (const run of [flatten, flattenIterative]) {
      assert.deepEqual(run(arr, 1), [1, 2, [3]]);
      assert.deepEqual(run(arr), [1, 2, 3]);
      assert.deepEqual(run(arr, 0), [1, arr[2]]);
    }
  },
  C24() {
    const { getElementsByTagName } = load("C24", "getElementsByTagName");
    withDom("<div><span id='a'><span id='b'></span></span><i></i><span id='c'></span></div>", (doc) => {
      assert.deepEqual(getElementsByTagName(doc.body.firstChild, "span").map((el) => el.id), ["a", "b", "c"]);
      assert.deepEqual(getElementsByTagName(doc.body.firstChild, "p"), []);
    });
  },
  C25() {
    const { findCorresponding, findCorrespondingParallel } = load("C25", "findCorresponding findCorrespondingParallel");
    withDom("<div><span>A</span></div><div><span>B</span></div>", (doc) => {
      const [a, b] = doc.body.children;
      for (const find of [findCorresponding, findCorrespondingParallel]) {
        assert.equal(find(a, b, a.firstChild.firstChild), b.firstChild.firstChild);
        assert.equal(find(a, b, b), null);
      }
    });
  },
  C26() {
    const calls = [];
    const console = { log(...args) { calls.push(args); } };
    const { installConsoleHistory } = load("C26", "installConsoleHistory", { console });
    const { history, restore } = installConsoleHistory();
    console.log("recorded", 2);
    restore();
    console.log("ordinary");
    assert.deepEqual(history, [["recorded", 2]]);
    assert.deepEqual(calls, [["recorded", 2], ["ordinary"]]);
  },
  C27() {
    const { delegate } = load("C27", "delegate");
    withDom("<div><button>A <b>B</b></button></div>", (doc) => {
      const btn = doc.querySelector("button");
      const calls = [];
      const off = delegate(doc.querySelector("div"), "button", "click", function (_, match) {
        calls.push(this === match && match === btn);
      });
      doc.querySelector("b").click();
      off();
      btn.click();
      assert.deepEqual(calls, [true]);
    });
  },
  A1() {
    const { twoSum } = load("A1", "twoSum");
    assert.deepEqual(twoSum([3, 3], 6), [0, 1]);
    assert.deepEqual(twoSum([3], 6), []);
  },
  A2() {
    const { isValid } = load("A2", "isValid");
    assert.equal(isValid("([]{})"), true);
    assert.equal(isValid("([)]"), false);
    assert.equal(isValid("]"), false);
  },
  A3() {
    const { lowerBound, indexOfSorted } = load("A3", "lowerBound indexOfSorted");
    assert.equal(indexOfSorted([1, 2, 2, 6], 2), 1);
    assert.equal(indexOfSorted([], 5), -1);
    assert.equal(lowerBound([1, 3, 5], 6), 3);
  },
  A4() {
    const { Trie } = load("A4", "Trie");
    const trie = new Trie();
    ["فارسی", "فارغ", "الف"].forEach((w) => trie.insert(w));
    assert.deepEqual(trie.startsWith("فار", 1), ["فارسی"]);
    assert.deepEqual(trie.startsWith("x"), []);
  },
  A5() {
    const { groupAnagrams, groupShifted } = load("A5", "groupAnagrams groupShifted");
    assert.deepEqual(groupAnagrams(["ab", "ba", "c"]), [["ab", "ba"], ["c"]]);
    assert.deepEqual(groupShifted(["abc", "xyz", "az", "ba", "aa", ""]), [["abc", "xyz"], ["az", "ba"], ["aa"], [""]]);
  },
  A6() {
    const { RandomMap } = load("A6", "RandomMap", { Math: { floor: Math.floor, random: () => 0 } });
    const map = new RandomMap();
    map.put("a", 1); map.put("b", 2); map.put("b", 3);
    assert.deepEqual(map.getAndRemoveRandom(), ["a", 1]);
    assert.deepEqual(map.getAndRemoveRandom(), ["b", 3]);
    assert.equal(map.getAndRemoveRandom(), undefined);
  },
  A7() {
    const { mergeIntervals } = load("A7", "mergeIntervals");
    const input = [[4, 6], [1, 4], [8, 9]];
    assert.deepEqual(mergeIntervals(input), [[1, 6], [8, 9]]);
    assert.deepEqual(input, [[4, 6], [1, 4], [8, 9]]);
  },
  A8() {
    const { lengthOfLongestSubstring } = load("A8", "lengthOfLongestSubstring");
    assert.equal(lengthOfLongestSubstring("abba"), 2);
    assert.equal(lengthOfLongestSubstring("😀😃😀"), 2);
    assert.equal(lengthOfLongestSubstring(""), 0);
  },
  A9() {
    const { topKFrequent } = load("A9", "topKFrequent");
    assert.deepEqual(topKFrequent([1, 1, 1, 2, 2, 3], 2), [1, 2]);
    assert.deepEqual(topKFrequent([1], 0), []);
  },
  A10() {
    const { levelOrder, maxDepth, domDepth } = load("A10", "levelOrder maxDepth domDepth");
    const tree = { val: 1, left: { val: 2 }, right: { val: 3, left: { val: 4 } } };
    assert.deepEqual(levelOrder(tree), [[1], [2, 3], [4]]);
    assert.equal(maxDepth(tree), 3);
    assert.equal(maxDepth(null), 0);
    withDom("<div><i></i></div>", (doc) => assert.equal(domDepth(doc.body), 3));
  },
  A11() {
    const { numIslands } = load("A11", "numIslands");
    const grid = [["1", "0"], ["0", "1"]];
    assert.equal(numIslands(grid), 2);
    assert.deepEqual(grid, [["0", "0"], ["0", "0"]]);
    assert.equal(numIslands([]), 0);
  },
  A12() {
    const { isWinningMove, dropDisc } = load("A12", "isWinningMove dropDisc");
    const board = Array.from({ length: 6 }, () => Array(7).fill(null));
    assert.equal(isWinningMove(board, 0, 0), false);
    for (let i = 0; i < 4; i++) assert.equal(dropDisc(board, i, "R"), 5);
    assert.equal(isWinningMove(board, 5, 2), true);
    for (let i = 0; i < 5; i++) dropDisc(board, 0, "Y");
    assert.equal(dropDisc(board, 0, "Y"), -1);
  },
  A13() {
    const { saddlePoints } = load("A13", "saddlePoints");
    assert.deepEqual(saddlePoints([[6, 8], [2, 3]]), [[0, 0]]);
    assert.deepEqual(saddlePoints([[1, 1], [1, 1]]), [[0, 0], [0, 1], [1, 0], [1, 1]]);
    assert.deepEqual(saddlePoints([]), []);
  },
  A14() {
    const { flattenObject } = load("A14", "flattenObject");
    assert.deepEqual(flattenObject({ a: { b: { c: 1 }, d: {} }, xs: [2], z: null }),
      { "a.b.c": 1, "a.d": {}, xs: [2], z: null });
    assert.deepEqual(flattenObject({}), {});
  },
};

function load(id, names, context) {
  return evaluate(code(id), names.split(" "), context);
}

function deferred() {
  let resolve, reject;
  const promise = new Promise((ok, fail) => { resolve = ok; reject = fail; });
  return { promise, resolve, reject };
}

function withDom(markup, run) {
  const { window } = new JSDOM(markup);
  try { run(window.document); }
  finally { window.close(); }
}

assert.deepEqual(Object.keys(cases), [...ids("C"), ...ids("A")]);
for (const [id, run] of Object.entries(cases)) test(id, run);
