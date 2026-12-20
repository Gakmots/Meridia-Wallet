import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function mergeClasses(...values) {
  return twMerge(clsx(values));
}
