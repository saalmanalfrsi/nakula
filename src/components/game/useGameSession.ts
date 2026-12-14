"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { loadSecretState, readJSON, removeKey, saveSecretState, writeJSON } from "@/lib/storage";

/**
 * Holds one game's state, persists it for refresh recovery and restores it on
 * the next visit. Secret fields are veiled in storage and `sanitize` moves a
 * restored game away from any private screen.
 */
export function useGameSession<S extends { id: string }, A>(options: {
  key: string;
  reducer: (state: S, action: A) => S;
  secretFields: (keyof S)[];
  sanitize?: (state: S) => S;
}) {
  const { key, reducer, secretFields, sanitize } = options;
  const [state, setState] = useState<S | null>(null);
  const [loaded, setLoaded] = useState(false);
  const config = useRef({ reducer, secretFields, sanitize });

  useEffect(() => {
    const restored = loadSecretState<S>(key);
    const t = setTimeout(() => {
      const fix = config.current.sanitize;
      setState(restored ? (fix ? fix(restored) : restored) : null);
      setLoaded(true);
    }, 0);
    return () => clearTimeout(t);
  }, [key]);

  useEffect(() => {
    if (!loaded) return;
    if (state) saveSecretState(key, state, config.current.secretFields);
    else removeKey(key);
  }, [key, state, loaded]);

  const dispatch = useCallback((action: A) => {
    setState((s) => (s ? config.current.reducer(s, action) : s));
  }, []);

  const start = useCallback((next: S) => setState(next), []);
  const clear = useCallback(() => setState(null), []);

  return { state, loaded, dispatch, start, clear };
}

/** Simple persisted value for lobby configuration. */
export function usePersistentState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const saved = readJSON<T | null>(key, null);
    const t = setTimeout(() => {
      if (saved != null) setValue(saved);
      setReady(true);
    }, 0);
    return () => clearTimeout(t);
  }, [key]);

  useEffect(() => {
    if (ready) writeJSON(key, value);
  }, [key, value, ready]);

  return [value, setValue, ready] as const;
}
