"use client";

import { useSyncExternalStore } from "react";

/** Self-assessment per question: knew it / partly / didn't. Persisted in localStorage. */
export type Mark = "know" | "half" | "no";
export type Filter = "all" | "weak" | "new";

const MARKS_KEY = "fe-handbook:marks:v1";
const UI_KEY = "fe-handbook:ui:v1";

interface UiState {
  filter: Filter;
  reviewMode: boolean; // show only questions
  openAll: number; // bump counter: even = closed, odd = open; 0 = untouched
}

type Listener = () => void;

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const v = window.localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* private mode / quota: keep in memory only */
  }
}

let marks: Record<string, Mark> = {};
let ui: UiState = { filter: "all", reviewMode: false, openAll: 0 };
let loaded = false;
const listeners = new Set<Listener>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  marks = read(MARKS_KEY, {} as Record<string, Mark>);
  const saved = read(UI_KEY, {} as Partial<UiState>);
  ui = { ...ui, filter: saved.filter ?? "all", reviewMode: false };
  window.addEventListener("storage", (e) => {
    if (e.key === MARKS_KEY) {
      marks = read(MARKS_KEY, {});
      emit();
    }
  });
}

function emit() {
  listeners.forEach((l) => l());
}

function subscribe(l: Listener) {
  load();
  listeners.add(l);
  return () => listeners.delete(l);
}

const EMPTY: Record<string, Mark> = {};
const SERVER_UI: UiState = { filter: "all", reviewMode: false, openAll: 0 };

export function useMarks() {
  return useSyncExternalStore(subscribe, () => (load(), marks), () => EMPTY);
}

export function useUi() {
  return useSyncExternalStore(subscribe, () => (load(), ui), () => SERVER_UI);
}

export function setMark(id: string, v: Mark) {
  load();
  const next = { ...marks };
  if (next[id] === v) delete next[id];
  else next[id] = v;
  marks = next;
  write(MARKS_KEY, marks);
  emit();
}

export function resetMarks() {
  marks = {};
  write(MARKS_KEY, marks);
  emit();
}

export function importMarks(data: unknown): number {
  if (!data || typeof data !== "object") throw new Error("invalid");
  const src = (data as { marks?: unknown }).marks ?? data;
  const next: Record<string, Mark> = { ...marks };
  let n = 0;
  for (const [k, v] of Object.entries(src as Record<string, unknown>)) {
    if (v === "know" || v === "half" || v === "no") {
      next[k] = v;
      n++;
    }
  }
  marks = next;
  write(MARKS_KEY, marks);
  emit();
  return n;
}

export function exportMarks() {
  return { app: "fe-interview-handbook", version: 1, exportedAt: new Date().toISOString(), marks };
}

export function setFilter(filter: Filter) {
  ui = { ...ui, filter };
  write(UI_KEY, { filter });
  emit();
}

export function setReviewMode(on: boolean) {
  ui = { ...ui, reviewMode: on };
  emit();
}

export function toggleOpenAll() {
  ui = { ...ui, openAll: ui.openAll + 1 };
  emit();
}

export function visible(mark: Mark | undefined, filter: Filter) {
  if (filter === "all") return true;
  if (filter === "weak") return mark === "half" || mark === "no";
  return !mark;
}

export const faNum = (n: number) => n.toLocaleString("fa-IR");
