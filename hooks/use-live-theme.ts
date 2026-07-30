/**
 * `useTheme()` (theme/tokens.ts) is a plain synchronous read of the
 * clock — it only changes on a re-render triggered by something else.
 * This wraps it with a slow tick so the morning/evening flip actually
 * happens while the app sits open across the cutover, without ever
 * editing tokens.ts.
 */

import { useEffect, useState } from "react";

import { Theme, useTheme } from "@/theme/tokens";

const TICK_MS = 60_000;

export function useLiveTheme(): Theme {
  const [, tick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => tick((t) => t + 1), TICK_MS);
    return () => clearInterval(id);
  }, []);

  return useTheme();
}
