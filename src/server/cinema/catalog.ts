import "server-only";

import { models, type ModelDef } from "@/registry";
import { CATALOG } from "./presets";
import { defaultModelIds } from "./defaults";
import { canAnimate, canTextToVideo, isStillModel } from "./validate";

function brief(m: ModelDef) {
  const aspect = m.controls.find((c) => c.id === "aspect");
  return {
    id: m.id,
    name: m.name,
    vendor: m.vendor,
    tagline: m.tagline,
    aspects: aspect && aspect.type === "select" ? aspect.options.map((o) => o.value) : [],
    refSlots: m.slots.find((s) => s.id === "refs")?.max ?? 0,
    canAnimate: canAnimate(m),
    canTextToVideo: canTextToVideo(m),
  };
}

/** Presets and the models a project may use. The same for everyone. */
export function catalog(userId?: string | null) {
  return {
    presets: CATALOG,
    models: {
      still: models.filter(isStillModel).map(brief),
      video: models.filter((m) => canAnimate(m) || canTextToVideo(m)).map(brief),
    },
    defaults: { ...defaultModelIds(userId), aspect: "16:9", shotDuration: 5 },
  };
}
