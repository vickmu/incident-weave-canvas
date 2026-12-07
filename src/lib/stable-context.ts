import { createContext, type Context } from "react";

/** Cache only context identity, never workspace values, across preview module reloads. */
export function stableBrowserContext<T>(name: string, defaultValue: T): Context<T> {
  if (typeof window === "undefined") return createContext(defaultValue);
  const key = Symbol.for(`triage.context.${name}`);
  const registry = window as unknown as Record<symbol, Context<T> | undefined>;
  const existing = registry[key];
  if (existing) return existing;
  const context = createContext(defaultValue);
  registry[key] = context;
  return context;
}
