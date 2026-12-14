"use client";

import { useId } from "react";

/** Unique, url() safe id prefix for SVG paint servers inside one component. */
export function useUid(prefix = "u"): string {
  const id = useId();
  return prefix + id.replace(/[^a-zA-Z0-9]/g, "");
}
