"use client";

import { useEffect } from "react";
import { markNewsSeen } from "./seen";

/** Clears the unread dot when the news page is opened. */
export function MarkNewsSeen({ latestId }: { latestId: string }) {
  useEffect(() => markNewsSeen(latestId), [latestId]);
  return null;
}
