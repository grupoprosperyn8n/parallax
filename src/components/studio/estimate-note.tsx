"use client";

import { usdText } from "@/config/money";
import type { Studio } from "@/lib/studio";

/**
 * One line above Generate for models on the member's own WaveSpeed key: what this press is estimated to
 * spend in their WaveSpeed account, in dollars. A price that cannot be worked out says so, it is never
 * shown as zero. On a model that does not use their key the line says that instead.
 */
export function EstimateNote({ studio, className = "" }: { studio: Studio; className?: string }) {
  const base = `text-xs leading-4 text-text-tertiary ${className}`;
  if (studio.estimate) {
    return (
      <p data-estimate className={base} aria-live="polite">
        {studio.estimate.usd === null ? "Gasto en WaveSpeed: no se puede calcular todavía (falta la duración del archivo)." : `Gasto estimado en tu WaveSpeed: ${usdText(studio.estimate.usd)}.`}
      </p>
    );
  }
  if (studio.notOnOwnKey) {
    return (
      <p data-estimate className={base}>
        Este modelo no usa tu clave de WaveSpeed: se ejecuta por la conexión del sitio.
      </p>
    );
  }
  return null;
}
