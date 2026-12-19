"use client";

import { useEffect, useId, useRef } from "react";
import { IconClose } from "./icons";

/**
 * Accessible modal built on native <dialog> (focus trap, Escape, inert background).
 * variant "responsive": bottom sheet on phones, centered panel from md, right slide-over from lg if side.
 */
export function Modal({
  open,
  onClose,
  title,
  closeLabel,
  children,
  side = false,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  closeLabel: string;
  children: React.ReactNode;
  side?: boolean;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      document.body.style.overflow = "hidden";
    }
    if (!open && d.open) d.close();
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  // Close if the component is hidden by a route transition (Activity) while open
  useEffect(() => {
    const d = ref.current;
    return () => d?.close();
  }, []);

  const position = side
    ? "m-0 mt-auto w-full max-w-none rounded-t-3xl md:m-auto md:w-[min(560px,calc(100vw-48px))] md:rounded-3xl lg:mr-0 lg:mt-0 lg:h-dvh lg:max-h-dvh lg:rounded-none lg:rounded-l-3xl"
    : `m-0 mt-auto w-full max-w-none rounded-t-3xl md:m-auto md:rounded-3xl ${wide ? "md:w-[min(1080px,calc(100vw-48px))]" : "md:w-[min(560px,calc(100vw-48px))]"}`;

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className={`max-h-[92dvh] overflow-hidden bg-canvas p-0 text-ink shadow-2xl backdrop:bg-pine-deep/55 backdrop:backdrop-blur-[2px] open:flex open:flex-col anim-sheet ${position}`}
    >
      {open && (
        <>
          <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 md:px-6">
            <h2 id={titleId} className="font-display text-2xl leading-tight">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="-mr-2 inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-pine hover:bg-stone"
            >
              <IconClose size={22} />
              <span className="sr-only">{closeLabel}</span>
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 md:px-6">{children}</div>
        </>
      )}
    </dialog>
  );
}
