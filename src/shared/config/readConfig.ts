import {
  DEFAULT_CONFIG,
  DELETE_VARIANTS,
  ORDER_VARIANTS,
  type StrategyConfig,
  TEXT_VARIANTS,
} from "./strategyConfig.ts";

type ConfigSource = Readonly<Record<string, string | undefined>>;

/**
 * Builds a StrategyConfig from plain key/value pairs (`text`, `order`, `delete`).
 *
 * The caller decides where the values come from: the app passes URL params or
 * Vite env, experiments pass `process.env`. Missing keys fall back to defaults.
 * Unknown values throw: a typo must not silently measure the wrong variant.
 */
export function readConfig(source: ConfigSource): StrategyConfig {
  return {
    text: pick(source, "text", TEXT_VARIANTS, DEFAULT_CONFIG.text),
    order: pick(source, "order", ORDER_VARIANTS, DEFAULT_CONFIG.order),
    delete: pick(source, "delete", DELETE_VARIANTS, DEFAULT_CONFIG.delete),
  };
}

function pick<T extends string>(
  source: ConfigSource,
  key: string,
  allowed: readonly T[],
  fallback: T,
): T {
  const raw = source[key];
  if (raw === undefined || raw === "") return fallback;
  if ((allowed as readonly string[]).includes(raw)) return raw as T;
  throw new Error(
    `Unknown ${key} variant "${raw}". Expected one of: ${allowed.join(", ")}.`,
  );
}
