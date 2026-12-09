/**
 * The three data-structure decisions under study (PRD §4).
 * Variant A is the default; variant B is the alternative it is compared with.
 * The implementations live in `@core`; only the names live here, so that
 * `readConfig` can validate them without depending on core.
 */
export const TEXT_VARIANTS = ["yText", "lww"] as const;
export const ORDER_VARIANTS = ["fractional", "yArray"] as const;
export const DELETE_VARIANTS = ["soft", "hard"] as const;

export type TextVariant = (typeof TEXT_VARIANTS)[number];
export type OrderVariant = (typeof ORDER_VARIANTS)[number];
export type DeleteVariant = (typeof DELETE_VARIANTS)[number];

export interface StrategyConfig {
  readonly text: TextVariant;
  readonly order: OrderVariant;
  readonly delete: DeleteVariant;
}

export const DEFAULT_CONFIG: StrategyConfig = {
  text: "yText",
  order: "fractional",
  delete: "soft",
};
