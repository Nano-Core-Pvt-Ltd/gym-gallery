"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";

import { IconClose } from "./icons";

export default function Lightbox({
  src,
  caption,
  onClose,
}: {
  src: string;
  caption?: string;
  onClose: () => void;
}) {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      onClick={onClose}
      className="animate-pop fixed inset-0 z-50 flex flex-col overflow-hidden bg-black/92 p-4 backdrop-blur-sm"
    >
      <button
        type="button"
        aria-label="Close"
        className="absolute right-4 top-[max(1rem,env(safe-area-inset-top))] z-10 grid size-10 place-items-center rounded-full bg-white/10 text-white"
      >
        <IconClose />
      </button>
      <div className="flex min-h-0 flex-1 items-center justify-center">
        <img
          src={src}
          alt={caption ?? "Photo"}
          className="max-h-full max-w-full rounded-2xl object-contain"
        />
      </div>
      {caption ? <p className="mt-3 text-center text-sm text-white/70">{caption}</p> : null}
    </div>,
    document.body,
  );
}
