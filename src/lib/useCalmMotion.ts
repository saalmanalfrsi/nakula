"use client";

import { useReducedMotion } from "motion/react";
import { useSettings } from "./settings";

/** True when this visitor should not see large or continuous movement. */
export function useCalmMotion(): boolean {
  const device = useReducedMotion();
  const { motion } = useSettings();
  if (motion === "reduced") return true;
  if (motion === "full") return false;
  return !!device;
}
