"use client";

import { useCallback, useEffect, useRef } from "react";

/** setTimeout that is cleared automatically when the component unmounts. */
export function useLater() {
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const list = timers.current;
    return () => {
      list.forEach((t) => window.clearTimeout(t));
      list.length = 0;
    };
  }, []);

  return useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);
}
