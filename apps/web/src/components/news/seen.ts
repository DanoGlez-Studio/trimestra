"use client";

import { useSyncExternalStore } from "react";

const STORAGE_KEY = "trimestra-news-seen";

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Also fires when the news are read in another tab.
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function hasUnread(latestId: string): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== latestId;
  } catch {
    // Storage blocked: a dot that can never be cleared would only annoy.
    return false;
  }
}

/** Whether this browser has not opened the latest news yet. Always false on the server. */
export function useUnreadNews(latestId: string): boolean {
  return useSyncExternalStore(
    subscribe,
    () => hasUnread(latestId),
    () => false,
  );
}

export function markNewsSeen(latestId: string) {
  try {
    localStorage.setItem(STORAGE_KEY, latestId);
  } catch {}
  listeners.forEach((listener) => listener());
}
