---
title: "الگوریتم برای فرانت‌اندکارها"
order: 7
part: 7
description: "مسائلی که در گزارش‌ها آمده یا الگوی آن‌ها در مصاحبه‌های فرانت‌اند پرتکرار است، با راه‌حل جاوااسکریپت و تحلیل پیچیدگی."
---

## ۷.۱ الگوهای پایه و پیچیدگی

| الگو | کی به کار می‌آید | نمونه |
|---|---|---|
| **Hash Map / Set** | جست‌وجو یا شمارش O(1)، پیدا کردن تکراری، گروه‌بندی | Two Sum، Group Anagrams |
| **Two Pointers** | آرایه‌ی مرتب، palindrome، ادغام | Merge Intervals، Valid Palindrome |
| **Sliding Window** | زیررشته یا زیرآرایه‌ی پیوسته با شرط | Longest Substring Without Repeating |
| **Stack** | پرانتز، undo، «عنصر بزرگ‌تر بعدی» | Valid Parentheses |
| **Binary Search** | فضای مرتب یا جواب یکنوا | Search، First Bad Version |
| **BFS / DFS** | درخت، گراف، گرید، DOM | Level Order، Number of Islands |
| **Heap** | K تای بزرگ‌تر، زمان‌بندی | Top K Frequent |

پیچیدگی‌های رایج JS: `push/pop` O(1)، `shift/unshift/splice` O(n)، `includes/indexOf` O(n)، `Map/Set` `has/get/set` O(1) میانگین، `sort` O(n log n)، `slice` و spread O(n). استفاده از `shift` در BFS روی داده‌ی بزرگ O(n²) می‌شود؛ با اندیس head جبران کنید.

## ۷.۲ مسائل

:::question{id="g7-a1" n="A1" level="basic"}
#### Two Sum

```js
function twoSum(nums, target) {
  const seen = new Map();                    // value -> index
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    if (seen.has(need)) return [seen.get(need), i];
    seen.set(nums[i], i);
  }
  return [];
}
// O(n) time, O(n) space
```

:::

:::question{id="g7-a2" n="A2" level="basic" companies="اسنپ"}
#### Valid Parentheses

```js
function isValid(s) {
  const pairs = { ")": "(", "]": "[", "}": "{" };
  const stack = [];
  for (const ch of s) {
    if (ch === "(" || ch === "[" || ch === "{") stack.push(ch);
    else if (ch in pairs) {
      if (stack.pop() !== pairs[ch]) return false;
    }
  }
  return stack.length === 0;
}
// O(n) time, O(n) space
```

:::

:::question{id="g7-a3" n="A3" level="basic" companies="اسنپ"}
#### Binary Search (و نسخه‌ی «اولین موقعیت»)

```js
function lowerBound(arr, x) {               // first index with arr[i] >= x
  let lo = 0, hi = arr.length;
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (arr[mid] < x) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
const indexOfSorted = (arr, x) => {
  const i = lowerBound(arr, x);
  return arr[i] === x ? i : -1;
};
// O(log n). Variants: first bad version, sqrt(x), search in rotated array
```

:::

:::question{id="g7-a4" n="A4" level="basic" companies="دیوار"}
#### پیدا کردن یک رشته در آرایه‌ی نامرتب

برای یک جست‌وجو، پیمایش خطی O(n) بهترین است (مرتب کردن O(n log n) گران‌تر است). برای جست‌وجوهای مکرر یک‌بار `Set` یا `Map` از مقدار به اندیس بسازید (O(n) پیش‌پردازش، هر جست‌وجو O(1)). اگر جست‌وجو پیشوندی است (autocomplete) از Trie استفاده کنید. ارزش این سوال در بیان همین بده‌بستان‌هاست.

```js
class Trie {
  root = { children: new Map(), end: false };
  insert(word) {
    let node = this.root;
    for (const ch of word) {
      if (!node.children.has(ch)) node.children.set(ch, { children: new Map(), end: false});
      node = node.children.get(ch);
    }
    node.end = true;
  }
  startsWith(prefix, limit = 10) {
    let node = this.root;
    for (const ch of prefix) { node = node.children.get(ch); if (!node) return []; }
    const out = [];
    (function dfs(n, path) {
      if (out.length >= limit) return;
      if (n.end) out.push(prefix + path);
      for (const [ch, child] of n.children) {
        if (out.length >= limit) break;
        dfs(child, path + ch);
      }
    })(node, "");
    return out;
  }
}
```

:::

:::question{id="g7-a5" n="A5" level="mid" companies="Google"}
#### Group Anagrams و گروه‌بندی رشته‌های «شیفت‌یافته»

```js
function groupAnagrams(words) {
  const groups = new Map();
  for (const w of words) {
    const key = [...w].sort().join("");      // or a 26-count signature for O(k)
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(w);
  }
  return [...groups.values()];
}
// "abc", "bcd", "xyz" belong together: each char shifted by the same amount
function groupShifted(words) {
  const groups = new Map();
  for (const w of words) {
    const base = w.charCodeAt(0);
    const key = w.length + ":" + [...w]
      .map((ch) => (ch.charCodeAt(0) - base + 26) % 26)
      .join(","); // normalize so first char = 0
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(w);
  }
  return [...groups.values()];
}
groupShifted(["abc", "bcd", "acef", "xyz", "az", "ba", "a", "z"]);
// [["abc","bcd","xyz"], ["acef"], ["az","ba"], ["a","z"]]
// O(n * k) time for groupShifted (lowercase a–z).
```

:::

:::question{id="g7-a6" n="A6" level="mid" companies="Google"}
#### ساختار با put و getAndRemoveRandom در O(1)

```js
// Variant of "Insert Delete GetRandom O(1)" for key -> value
class RandomMap {
  #keys = [];                 // dense array for O(1) random pick
  #index = new Map();         // key -> { value, pos }
  put(key, value) {
    const entry = this.#index.get(key);
    if (entry) { entry.value = value; return; }
    this.#index.set(key, { value, pos: this.#keys.length });
    this.#keys.push(key);
  }
  getAndRemoveRandom() {
    if (this.#keys.length === 0) return undefined;
    const pos = Math.floor(Math.random() * this.#keys.length);
    const key = this.#keys[pos];
    const { value } = this.#index.get(key);
    const lastKey = this.#keys.pop();
    if (pos < this.#keys.length) {
      this.#keys[pos] = lastKey;
      this.#index.get(lastKey).pos = pos;
    }
    this.#index.delete(key);
    return [key, value];
  }
}
```

ترفند اصلی «swap with last and pop» است. Follow-up «مقادیر تکراری زیاد»: اگر احتمال انتخاب باید بر اساس مقدار یکسان باشد نه کلید، برای هر مقدار یک گروه از کلیدها نگه دارید یا با شمارش (count) کار کنید تا حافظه کم شود.

:::

:::question{id="g7-a7" n="A7" level="mid"}
#### Merge Intervals

```js
function mergeIntervals(intervals) {
  if (intervals.length === 0) return [];
  const sorted = [...intervals].sort((a, b) => a[0] - b[0]);
  const out = [sorted[0].slice()];
  for (const [start, end] of sorted.slice(1)) {
    const last = out[out.length - 1];
    if (start <= last[1]) last[1] = Math.max(last[1], end);
    else out.push([start, end]);
  }
  return out;
}
// O(n log n). Frontend use: merging highlighted text ranges, calendar busy slots
```

:::

:::question{id="g7-a8" n="A8" level="mid"}
#### Longest Substring Without Repeating Characters

```js
function lengthOfLongestSubstring(s) {
  const lastSeen = new Map();
  let best = 0, left = 0;
  let right = 0;
  for (const ch of s) {
    if (lastSeen.has(ch) && lastSeen.get(ch) >= left) left = lastSeen.get(ch) + 1;
    lastSeen.set(ch, right);
    best = Math.max(best, right - left + 1);
    right++;
  }
  return best;
}
// sliding window, O(n)
```

:::

:::question{id="g7-a9" n="A9" level="mid"}
#### Top K Frequent Elements

```js
function topKFrequent(nums, k) {
  const count = new Map();
  for (const n of nums) count.set(n, (count.get(n) ?? 0) + 1);
  const buckets = Array.from({ length: nums.length + 1 }, () => []);  // bucket sort by frequency
  for (const [n, c] of count) buckets[c].push(n);
  const out = [];
  for (let c = buckets.length - 1; c > 0; c--) {
    for (const value of buckets[c]) {
      if (out.length === k) return out;
      out.push(value);
    }
  }
  return out;
}
// O(n) instead of O(n log n) sorting
```

:::

:::question{id="g7-a10" n="A10" level="mid"}
#### پیمایش سطح‌به‌سطح درخت (BFS) و عمق درخت (DFS)

```js
function levelOrder(root) {
  if (!root) return [];
  const result = [], queue = [root];
  let head = 0;                                   // avoid O(n) shift()
  while (head < queue.length) {
    const size = queue.length - head, level = [];
    for (let i = 0; i < size; i++) {
      const node = queue[head++];
      level.push(node.val);
      if (node.left) queue.push(node.left);
      if (node.right) queue.push(node.right);
    }
    result.push(level);
  }
  return result;
}
const maxDepth = (node) => (node ? 1 + Math.max(maxDepth(node.left),
maxDepth(node.right)) : 0);
// Same idea on the DOM: depth of the deepest element
const domDepth = (el) => 1 + Math.max(0, ...[...el.children].map(domDepth));
```

:::

:::question{id="g7-a11" n="A11" level="mid"}
#### Number of Islands (پیمایش گرید)

```js
function numIslands(grid) {
  const rows = grid.length, cols = grid[0]?.length ?? 0;
  let count = 0;
  const sink = (r, c) => {
    const stack = [[r, c]];
    while (stack.length) {
      const [i, j] = stack.pop();
      if (i < 0 || j < 0 || i >= rows || j >= cols || grid[i][j] !== "1") continue;
      grid[i][j] = "0";                              // mark visited (mutates input)
      stack.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
    }
  };
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      if (grid[r][c] === "1") { count++; sink(r, c); }
  return count;
}
// O(rows * cols)
```

:::

:::question{id="g7-a12" n="A12" level="mid" companies="Airbnb، Uber"}
#### بررسی برنده در Connect Four

```js
// board[row][col] is null | "R" | "Y"
function isWinningMove(board, row, col) {
  const player = board[row]?.[col];
  if (player !== "R" && player !== "Y") return false;
  const directions = [[0, 1], [1, 0], [1, 1], [1, -1]];   // horizontal, vertical, two diagonals
  const countDir = (dr, dc) => {
    let n = 0, r = row + dr, c = col + dc;
    while (n < 3 && board[r]?.[c] === player) { n++; r += dr; c += dc; }
    return n;
  };
  return directions.some(([dr, dc]) => 1 + countDir(dr, dc) + countDir(-dr, -dc) >= 4);
}
function dropDisc(board, col, player) {                    // returns row or -1 if column is full
  for (let r = board.length - 1; r >= 0; r--) {
    if (board[r][col] === null) { board[r][col] = player; return r; }
  }
  return -1;
}
```

نکته‌ی طراحی که در مصاحبه‌ی UI امتیاز دارد: فقط اطراف آخرین حرکت را بررسی کنید نه کل صفحه، state صفحه را immutable به‌روز کنید (برای React)، و حالت مساوی (پر شدن صفحه) را هم در نظر بگیرید.

:::

:::question{id="g7-a13" n="A13" level="mid" companies="کافه‌بازار"}
#### نقطه‌ی زینی ماتریس (Saddle Point)

```js
// element that is the minimum in its row and the maximum in its column
function saddlePoints(m) {
  if (m.length === 0 || m[0].length === 0) return [];
  const rowMin = m.map((row) => row.reduce((min, v) => Math.min(min, v), Infinity));
  const colMax = m[0].map(() => -Infinity);
  for (const row of m) row.forEach((v, j) => { colMax[j] = Math.max(colMax[j], v); });
  const out = [];
  m.forEach((row, i) => row.forEach((v, j) => {
    if (v === rowMin[i] && v === colMax[j]) out.push([i, j]);
  }));
  return out;
}
// O(rows * cols) time with two precomputed arrays
```

:::

:::question{id="g7-a14" n="A14" level="mid"}
#### تخت کردن object تودرتو (`{a:{b:1}}` ← `{"a.b":1}`)

```js
function flattenObject(obj, prefix = "", out = {}) {
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === "object" && !Array.isArray(value) &&
Object.keys(value).length) {
      flattenObject(value, path, out);
    } else {
      Object.defineProperty(out, path, { value, enumerable: true, writable: true, configurable: true });
    }
  }
  return out;
}
flattenObject({ user: { name: "Ali", address: { city: "Tehran" } }, tags: ["a"] });
// { "user.name": "Ali", "user.address.city": "Tehran", tags: ["a"] }
```

:::
