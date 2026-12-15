/**
 * Language types and the copy helper. Plain module so data files and server
 * code can import it; the React hooks live in `i18n.ts`.
 */

export type Lang = "en" | "id";

export const LANGS: Lang[] = ["en", "id"];

/** A pair of translations. */
export type Copy<T> = { en: T; id: T };

/** Declares copy in both languages; the Indonesian side must match the English shape. */
export function defineCopy<T>(copy: { en: T; id: NoInfer<T> }): Copy<T> {
  return copy;
}
