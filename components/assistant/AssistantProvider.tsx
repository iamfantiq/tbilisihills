"use client";

import { createContext, lazy, Suspense, useContext, useEffect, useState } from "react";
import type { PublicAssistantConfig } from "@/lib/ai/config";
import { useAssistant } from "./store";

const AssistantCtx = createContext<PublicAssistantConfig>({ enabled: false, mode: null });
export const useAssistantConfig = () => useContext(AssistantCtx);

// The chat panel (and its dependencies) loads only after the first open.
const AssistantPanel = lazy(() => import("./AssistantPanel"));

export function AssistantProvider({ config, children }: { config: PublicAssistantConfig; children: React.ReactNode }) {
  return (
    <AssistantCtx.Provider value={config}>
      {children}
      {config.enabled && <PanelHost />}
    </AssistantCtx.Provider>
  );
}

function PanelHost() {
  const { open } = useAssistant();
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load once, keep mounted afterwards
    if (open) setLoaded(true);
  }, [open]);
  if (!loaded) return null;
  return (
    <Suspense fallback={null}>
      <AssistantPanel />
    </Suspense>
  );
}
