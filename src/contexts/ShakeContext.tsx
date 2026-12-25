import React, { createContext, useContext } from 'react';

const ShakeTriggerContext = createContext<(() => Promise<void>) | null>(null);

/**
 * Exposes the shared Shake-to-Suggest trigger mounted at MainTabs level
 * so screens (e.g. ListsScreen shuffle button) reuse the same suggestion pool and modal.
 */
export function ShakeTriggerProvider({
  onSuggest,
  children,
}: {
  onSuggest: () => Promise<void>;
  children: React.ReactNode;
}) {
  return <ShakeTriggerContext.Provider value={onSuggest}>{children}</ShakeTriggerContext.Provider>;
}

export function useShakeTrigger(): () => Promise<void> {
  const suggest = useContext(ShakeTriggerContext);
  return suggest ?? (async () => undefined);
}
