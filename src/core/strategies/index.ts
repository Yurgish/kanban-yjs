import {
  DEFAULT_CONFIG,
  type DeleteVariant,
  type OrderVariant,
  type StrategyConfig,
  type TextVariant,
} from "@shared";
import {
  type DeleteStrategy,
  hardDeleteStrategy,
  softDeleteStrategy,
} from "./delete/index.ts";
import {
  fractionalStrategy,
  type OrderStrategy,
  yArrayStrategy,
} from "./order/index.ts";
import {
  lwwTextStrategy,
  type TextStrategy,
  yTextStrategy,
} from "./text/index.ts";

export interface Strategies {
  readonly text: TextStrategy;
  readonly order: OrderStrategy;
  readonly delete: DeleteStrategy;
}

// One registry per parameter. Board operations only see the interfaces, so a
// new variant is one file plus one line here.
const textVariants: Record<TextVariant, TextStrategy> = {
  yText: yTextStrategy,
  lww: lwwTextStrategy,
};

const orderVariants: Record<OrderVariant, OrderStrategy> = {
  fractional: fractionalStrategy,
  yArray: yArrayStrategy,
};

const deleteVariants: Record<DeleteVariant, DeleteStrategy> = {
  soft: softDeleteStrategy,
  hard: hardDeleteStrategy,
};

export function createStrategies(config: StrategyConfig): Strategies {
  return {
    text: textVariants[config.text],
    order: orderVariants[config.order],
    delete: deleteVariants[config.delete],
  };
}

export interface StrategyVariant {
  /** Label for test names and result tables, e.g. `order=yArray`. */
  readonly name: string;
  readonly config: StrategyConfig;
}

/**
 * The configurations compared in the experiments: the defaults (all A), then
 * each parameter switched to B on its own. Changing one parameter at a time
 * lets a difference be attributed to that parameter (PRD §4).
 */
export const strategyVariants: readonly StrategyVariant[] = [
  { name: "default", config: DEFAULT_CONFIG },
  { name: "text=lww", config: { ...DEFAULT_CONFIG, text: "lww" } },
  { name: "order=yArray", config: { ...DEFAULT_CONFIG, order: "yArray" } },
  { name: "delete=hard", config: { ...DEFAULT_CONFIG, delete: "hard" } },
];

export type { Layout } from "./order/index.ts";
export type { DeleteStrategy, OrderStrategy, TextStrategy };
