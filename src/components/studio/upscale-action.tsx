"use client";

import { Sparkles } from "lucide-react";
import { useState } from "react";
import { usdText } from "@/config/money";
import { api, errorMessage, type Asset } from "@/lib/api";
import { useKeysHeld } from "@/lib/provider-keys";
import { getModel, modelsFor, quoteJob, resolveValues, type ModelDef } from "@/registry";
import { Button, Dialog, DialogContent, cn } from "@/ui";

/**
 * «Mejorar a 4K» on a finished picture or video. It sends the file to a WaveSpeed tool on the member's own
 * key, so it needs their key, shows what it is estimated to spend, and does nothing until they press the
 * button in the window it opens. The improved file arrives as a new item in the library.
 */
export function UpscaleAction({ asset, className }: { asset: Asset; className: string }) {
  const keys = useKeysHeld();
  const [open, setOpen] = useState(false);
  const tools = modelsFor("upscale").filter((m) => m.status === "available" && m.output === asset.kind);
  if (!keys?.wavespeed || tools.length === 0 || asset.kind === "audio") return null;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        <Sparkles className="size-4" strokeWidth={1.5} aria-hidden />
        Mejorar a 4K
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title="Mejorar a 4K" className="max-w-[440px] p-6">
          {open ? <UpscaleBody asset={asset} tools={tools} onClose={() => setOpen(false)} /> : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

const slotOf = (m: ModelDef) => m.slots.find((s) => s.accept.some((a) => a === "image" || a === "video"))!.id;

function UpscaleBody({ asset, tools, onClose }: { asset: Asset; tools: ModelDef[]; onClose: () => void }) {
  const [modelId, setModelId] = useState(tools[0].id);
  const model = getModel(modelId) ?? tools[0];
  const pick = model.controls.find((c) => c.id === "resolution");
  const [resolution, setResolution] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [queued, setQueued] = useState(false);

  const slot = slotOf(model);
  const values = resolveValues(model, resolution ? { resolution } : {}, { [slot]: 1 });
  const usd = quoteJob(model, { prompt: "", values, filled: { [slot]: 1 }, count: 1, inputSeconds: asset.duration }).estimatedUsd;

  async function send() {
    setBusy(true);
    setProblem(null);
    try {
      await api("/api/jobs", { method: "POST", body: { modelId: model.id, values, inputs: { [slot]: [asset.id] }, surface: "upscale", meta: { from: asset.id } } });
      setQueued(true);
    } catch (e) {
      setProblem(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm leading-5 text-text-secondary">
        {asset.kind === "video" ? "Lleva este video a más resolución con tu clave de WaveSpeed." : "Mejora esta imagen con tu clave de WaveSpeed."} El resultado se guarda como un archivo nuevo en tu biblioteca; el original no cambia.
      </p>
      {tools.length > 1 ? (
        <div role="radiogroup" aria-label="Herramienta" className="flex flex-col gap-2">
          {tools.map((m) => (
            <button
              key={m.id}
              type="button"
              role="radio"
              aria-checked={m.id === model.id}
              onClick={() => {
                setModelId(m.id);
                setResolution(null);
              }}
              className={cn("rounded-xl border px-3 py-2 text-left text-sm leading-5 transition-colors duration-150", m.id === model.id ? "border-brand bg-brand-tint text-text-primary" : "border-border-default text-text-secondary hover:bg-border-subtle")}
            >
              <span className="block font-medium text-text-primary">{m.name.replace(" · WaveSpeed", "")}</span>
              <span className="block text-xs leading-4">{m.tagline.replace(/ Necesita tu clave.*$/, "")}</span>
            </button>
          ))}
        </div>
      ) : null}
      {pick && pick.type === "select" ? (
        <div role="radiogroup" aria-label={pick.label} className="flex flex-wrap items-center gap-2">
          <span className="text-xs leading-4 text-text-secondary">{pick.label}</span>
          {pick.options.map((o) => (
            <button key={o.value} type="button" role="radio" aria-checked={values.resolution === o.value} onClick={() => setResolution(o.value)} className={cn("h-8 rounded-md px-3 text-xs font-medium", values.resolution === o.value ? "bg-brand text-text-inverse" : "bg-border-subtle text-text-primary hover:bg-border-default")}>
              {o.label}
            </button>
          ))}
        </div>
      ) : null}
      <p data-estimate className="text-sm leading-5 text-text-primary" aria-live="polite">
        {usd == null ? "Gasto en WaveSpeed: no se puede calcular (falta la duración del archivo)." : `Gasto estimado en tu WaveSpeed: ${usdText(usd)}.`}
      </p>
      {problem ? (
        <p className="text-sm leading-5 text-danger" role="alert">
          {problem}
        </p>
      ) : null}
      {queued ? (
        <>
          <p className="text-sm leading-5 text-text-primary" role="status">
            Listo: se está procesando. Cuando termine, aparece en tu biblioteca.
          </p>
          <Button variant="soft" size="md" onClick={onClose}>
            Cerrar
          </Button>
        </>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button variant="lime" size="md" onClick={() => void send()} disabled={busy || usd == null}>
            {busy ? "Enviando…" : "Mejorar"}
          </Button>
          <Button variant="soft" size="md" onClick={onClose} disabled={busy}>
            Cancelar
          </Button>
        </div>
      )}
    </div>
  );
}
