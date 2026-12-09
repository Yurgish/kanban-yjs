import type {
  DeleteVariant,
  OrderVariant,
  StrategyConfig,
  TextVariant,
} from "@shared";
import { type DeleteStrategy, softDeleteStrategy } from "./delete/index.ts";
import { fractionalStrategy, type OrderStrategy } from "./order/index.ts";
import { type TextStrategy, yTextStrategy } from "./text/index.ts";

export interface Strategies {
  readonly text: TextStrategy;
  readonly order: OrderStrategy;
  readonly delete: DeleteStrategy;
}

const notImplemented = (name: string) => (): never => {
  throw new Error(`Strategy ${name} is implemented in stage 4.`);
};

// One registry per parameter. Board operations only see the interfaces, so a
// new variant is one file plus one line here.
const textVariants: Record<TextVariant, () => TextStrategy> = {
  yText: () => yTextStrategy,
  lww: notImplemented("text=lww"),
};

const orderVariants: Record<OrderVariant, () => OrderStrategy> = {
  fractional: () => fractionalStrategy,
  yArray: notImplemented("order=yArray"),
};

const deleteVariants: Record<DeleteVariant, () => DeleteStrategy> = {
  soft: () => softDeleteStrategy,
  hard: notImplemented("delete=hard"),
};

export function createStrategies(config: StrategyConfig): Strategies {
  return {
    text: textVariants[config.text](),
    order: orderVariants[config.order](),
    delete: deleteVariants[config.delete](),
  };
}

export type { Layout } from "./order/index.ts";
export type { DeleteStrategy, OrderStrategy, TextStrategy };
