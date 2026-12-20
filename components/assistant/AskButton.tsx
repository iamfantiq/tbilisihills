"use client";

import { useLocale } from "../providers";
import { useAssistantConfig } from "./AssistantProvider";
import { openAssistant } from "./store";

/** Four-point sparkle used for every AI entry point. */
export function IconSpark({ size = 18, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden focusable={false} className={className} fill="currentColor">
      <path d="M12 2.5c.4 4.6 2.6 7.6 7.5 9.5-4.9 1.9-7.1 4.9-7.5 9.5-.4-4.6-2.6-7.6-7.5-9.5 4.9-1.9 7.1-4.9 7.5-9.5Z" />
    </svg>
  );
}

/**
 * A button that opens the shared conversation. Renders nothing when the assistant is
 * disabled, so the page keeps working without AI.
 */
export function AskButton({
  label,
  ask,
  className = "btn btn-outline",
  iconClassName = "text-brass",
  testId,
  children,
}: {
  label?: string;
  ask?: string;
  className?: string;
  iconClassName?: string;
  testId?: string;
  children?: React.ReactNode;
}) {
  const { enabled } = useAssistantConfig();
  const { t } = useLocale();
  if (!enabled) return null;
  return (
    <button
      type="button"
      className={className}
      aria-haspopup="dialog"
      data-testid={testId}
      onClick={(e) => openAssistant({ ask, from: e.currentTarget })}
    >
      <IconSpark className={iconClassName} />
      {children ?? label ?? t.ai.ask}
    </button>
  );
}
