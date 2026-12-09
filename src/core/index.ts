// Public API of @core. The schema and individual strategies stay internal:
// the UI and experiments change the document only through BoardStore.
export { createDoc, DEFAULT_COLUMNS } from "./doc/createDoc.ts";
export type {
  BoardSnapshot,
  CardTarget,
  CardView,
  ColumnView,
  Member,
  MemberInfo,
  TextField,
} from "./model/index.ts";
export {
  type BoardStore,
  type BoardStoreOptions,
  createBoardStore,
  LOCAL_ORIGIN,
} from "./store/index.ts";
export {
  createStrategies,
  type Strategies,
  type StrategyVariant,
  strategyVariants,
} from "./strategies/index.ts";
