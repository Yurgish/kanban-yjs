import { readConfig, type StrategyConfig } from "@shared";

/**
 * Strategy variants come from the URL, e.g. `/?order=yArray&text=lww`, so two
 * windows can run different variants side by side without a rebuild.
 */
export function configFromUrl(): StrategyConfig {
  return readConfig(
    Object.fromEntries(new URLSearchParams(window.location.search)),
  );
}
