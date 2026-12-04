import { createContext, useContext, type Context } from "react";
import type { TalentState } from "./talent-provider";

// Keep one context identity per page, even if the dev bundler loads this module
// in more than one chunk (root chunk and lazily loaded route chunks).
const KEY = "__ovguTalentContext__";
const store = globalThis as typeof globalThis & {
  [KEY]?: Context<TalentState | null>;
};
export const TalentContext: Context<TalentState | null> =
  store[KEY] ?? (store[KEY] = createContext<TalentState | null>(null));

export function useTalent() {
  const state = useContext(TalentContext);
  if (!state) throw new Error("Talent provider missing");
  return state;
}
