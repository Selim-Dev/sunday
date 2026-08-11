"use client";

import { createContext, useContext } from "react";

/** Admin label overrides keyed by i18n labelKey (e.g. `status.lead.qualified`). */
const LabelContext = createContext<Record<string, string>>({});

export function LabelProvider({
  overrides,
  children,
}: {
  overrides: Record<string, string>;
  children: React.ReactNode;
}) {
  return <LabelContext.Provider value={overrides}>{children}</LabelContext.Provider>;
}

export function useLabelOverrides(): Record<string, string> {
  return useContext(LabelContext);
}
