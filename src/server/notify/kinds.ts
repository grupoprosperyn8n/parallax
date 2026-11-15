/** Every kind of notice. Preferences are per kind. */
export const NOTICE_KINDS = [
  "generation_done",
  "generation_failed",
  "credits_low",
  "plan",
  "like",
  "comment",
  "follow",
  "announcement",
  "system",
] as const;

export type NoticeKind = (typeof NOTICE_KINDS)[number];

/** Labels and groups for the preferences screen. */
export const KIND_INFO: Record<NoticeKind, { label: string; group: "activity" | "account" | "social" | "news"; canMute: boolean }> = {
  generation_done: { label: "Una generación está lista", group: "activity", canMute: true },
  generation_failed: { label: "Una generación no terminó", group: "activity", canMute: true },
  credits_low: { label: "Tus créditos están por agotarse", group: "account", canMute: true },
  plan: { label: "Cambios de plan y facturación", group: "account", canMute: false },
  like: { label: "A alguien le gustó tu publicación", group: "social", canMute: true },
  comment: { label: "Alguien comentó tu publicación", group: "social", canMute: true },
  follow: { label: "Alguien te empezó a seguir", group: "social", canMute: true },
  announcement: { label: "Novedades del producto", group: "news", canMute: true },
  system: { label: "Mensajes de cuenta y seguridad", group: "account", canMute: false },
};

export const isKind = (k: unknown): k is NoticeKind => typeof k === "string" && (NOTICE_KINDS as readonly string[]).includes(k);
