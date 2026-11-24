// Tiny reactive store. One immutable AppData object; every change replaces it.
// Persistence goes through a StorageAdapter so a real database can replace
// localStorage later without touching UI code (see docs/ROADMAP.md).
import { useSyncExternalStore } from "react";
import type { AppData, SaveStatus } from "./types";
import { emptyData, normaliseData } from "./factories";

export const STORAGE_KEY = "workbench:data";

export interface StorageAdapter {
  load(): AppData | null;
  save(data: AppData): void;
}

export const localStorageAdapter: StorageAdapter = {
  load() {
    if (typeof localStorage === "undefined") return null;
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    try {
      return normaliseData(JSON.parse(raw));
    } catch (err) {
      // Keep the unreadable copy so nothing is silently lost.
      localStorage.setItem(`${STORAGE_KEY}:corrupt:${Date.now()}`, raw);
      console.error("Workbench: stored data could not be read; a copy was kept.", err);
      return null;
    }
  },
  save(data) {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  },
};

export const memoryAdapter = (): StorageAdapter => {
  let stored: AppData | null = null;
  return {
    load: () => stored,
    save: (d) => {
      stored = d;
    },
  };
};

let adapter: StorageAdapter = typeof localStorage === "undefined" ? memoryAdapter() : localStorageAdapter;
let state: AppData = adapter.load() ?? emptyData();
let saveStatus: SaveStatus = "idle";
let saveError = "";
let saveTimer: ReturnType<typeof setTimeout> | null = null;

const listeners = new Set<() => void>();
const statusListeners = new Set<() => void>();

function emit(set: Set<() => void>) {
  set.forEach((l) => l());
}

function setStatus(s: SaveStatus, error = "") {
  saveStatus = s;
  saveError = error;
  emit(statusListeners);
}

export function flushSave() {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  try {
    adapter.save(state);
    setStatus("saved");
  } catch (err) {
    const quota = err instanceof DOMException && err.name === "QuotaExceededError";
    setStatus("error", quota ? "Browser storage is full. Export a backup and remove large items." : "Could not save.");
    console.error("Workbench: save failed", err);
  }
}

function scheduleSave() {
  setStatus("saving");
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(flushSave, 300);
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeunload", () => {
    if (saveTimer) flushSave();
  });
  // Another tab changed the data: reload it so tabs don't overwrite each other.
  window.addEventListener("storage", (e) => {
    if (e.key !== STORAGE_KEY || !e.newValue) return;
    try {
      state = normaliseData(JSON.parse(e.newValue));
      emit(listeners);
    } catch {
      /* ignore unreadable external writes */
    }
  });
}

export function getState(): AppData {
  return state;
}

/** Replace state with the result of `fn`. `fn` must not mutate its argument. */
export function setState(fn: (s: AppData) => AppData) {
  const next = fn(state);
  if (next === state) return;
  state = next;
  emit(listeners);
  scheduleSave();
}

/** Replace all data (used by import and reset). Saves immediately. */
export function replaceAll(data: AppData) {
  state = data;
  emit(listeners);
  flushSave();
}

/** For tests: swap the adapter and reload from it. */
export function setStorageAdapter(next: StorageAdapter) {
  adapter = next;
  state = adapter.load() ?? emptyData();
  emit(listeners);
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

function subscribeStatus(l: () => void) {
  statusListeners.add(l);
  return () => statusListeners.delete(l);
}

/** Whole data snapshot. Derive lists with useMemo in components. */
export function useAppData(): AppData {
  return useSyncExternalStore(subscribe, getState, getState);
}

export function useSaveStatus(): { status: SaveStatus; error: string } {
  const status = useSyncExternalStore(subscribeStatus, () => saveStatus, () => saveStatus);
  return { status, error: saveError };
}

/** Rough size of stored data in bytes. */
export function storageSize(): number {
  return new Blob([JSON.stringify(state)]).size;
}
