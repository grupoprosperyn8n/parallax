"use client";

import { LoaderCircle } from "lucide-react";
import type { Studio } from "@/lib/studio";

/**
 * The lime Generate button. It is never greyed out: pressing it while something is missing
 * says what is missing. While the request is on its way a spinner takes the label's place.
 */
export function GenerateButton({ studio, label = "Generate" }: { studio: Studio; label?: string }) {
  return (
    <button
      type="button"
      disabled={studio.busy}
      aria-disabled={studio.blocker ? true : undefined}
      aria-label={label}
      onClick={() => void studio.generate()}
      className="relative flex h-12 w-full shrink-0 items-center justify-center overflow-clip rounded-xl bg-brand pb-[2px] shadow-lime-deep transition-[filter] duration-150 hover:brightness-105 active:brightness-90 disabled:cursor-progress sm:h-20 sm:w-[120px]"
    >
      {/* The warm light in the lower right corner, as drawn. */}
      <span aria-hidden className="pointer-events-none absolute inset-0 overflow-clip rounded-[14px]">
        <span className="absolute top-[36px] left-[38px] h-[136px] w-[78px] origin-top-left rotate-[102.79deg] rounded-[50%] bg-brand-glow blur-[41.5px]" />
      </span>
      <span className="relative flex items-center justify-center">
        {studio.busy ? (
          <LoaderCircle className="size-4 animate-spin text-ink" strokeWidth={2} aria-label={label} />
        ) : (
          <span className="font-display text-xs leading-[18px] font-bold text-ink uppercase">{label}</span>
        )}
      </span>
    </button>
  );
}
