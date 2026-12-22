/**
 * What a WaveSpeed model costs, in US dollars, worked out from the request before it is sent.
 *
 * These are ESTIMATES from WaveSpeed's published price tables, read on 2026-12-20 (each model's page
 * and its `/llms.txt` next to it; the source URL is above every table). WaveSpeed changes prices and
 * runs discounts, and its own Generate button is the final word. Nothing here is ever charged by us:
 * the member pays WaveSpeed directly. An option that is not in a table gives `null`: unknown is
 * never turned into zero.
 */

export interface PriceContext {
  /** Length in seconds of the video or audio the request takes in, or null when unknown. */
  seconds: number | null;
}
export type Estimate = (body: Record<string, unknown>, ctx: PriceContext) => number | null;

const round = (n: number) => Math.round(n * 1e6) / 1e6;
const text = (v: unknown) => (typeof v === "string" ? v : undefined);
const count = (v: unknown) => (Array.isArray(v) ? v.length : 0);
const seconds = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : null);

/** Price per second of output, by resolution, times the length asked for. */
const perSecond = (rates: Record<string, number>, fallbackRes: string): Estimate => (b) => {
  const rate = rates[text(b.resolution) ?? fallbackRes];
  const s = seconds(b.duration);
  return rate === undefined || s === null ? null : round(rate * s);
};

/** Billed on the length of the input (whole seconds, at least `min`, at most `max`). */
const perInputSecond = (rates: Record<string, number>, fallbackRes: string, min = 3, max = 600): Estimate => (b, c) => {
  const rate = rates[text(b.resolution) ?? text(b.target_resolution) ?? fallbackRes];
  if (rate === undefined || c.seconds === null) return null;
  return round(rate * Math.min(max, Math.max(min, Math.ceil(c.seconds))));
};

const flat = (usd: number): Estimate => () => usd;

/** US$ per 1,000 characters of `text`, prorated on the exact length. */
const perCharacter = (perThousand: number): Estimate => (b) => (typeof b.text === "string" ? round((Array.from(b.text).length / 1000) * perThousand) : null);

/** A price per image by resolution, plus a charge for each input picture beyond `free` ones. */
const perImage = (rates: Record<string, number>, fallbackRes: string, extra = 0, free = 0): Estimate => (b) => {
  const rate = rates[text(b.resolution) ?? fallbackRes];
  if (rate === undefined) return null;
  return round(rate + extra * Math.max(0, count(b.images) - free));
};

// https://wavespeed.ai/models/bytedance/seedream-v5.5 and /edit  (2026-12-20)
const SEEDREAM = { "1k": 0.019, "1.5k": 0.019, "2k": 0.03325, "3k": 0.07505 };
// https://wavespeed.ai/models/google/nano-banana-pro/text-to-image and /edit  (2026-12-20)
const NANO_PRO = { "1k": 0.126, "2k": 0.126, "4k": 0.216 };
// https://wavespeed.ai/models/openai/gpt-image-2/text-to-image and /edit  (2026-12-20)
const GPT_IMAGE: Record<string, Record<string, number>> = {
  low: { "1k": 0.0095, "2k": 0.019, "4k": 0.0285 },
  medium: { "1k": 0.057, "2k": 0.095, "4k": 0.171 },
  high: { "1k": 0.209, "2k": 0.38, "4k": 0.684 },
};
const GPT_IMAGE_EDIT: Record<string, Record<string, number>> = {
  low: { "1k": 0.019, "2k": 0.0285, "4k": 0.038 },
  medium: { "1k": 0.0665, "2k": 0.1045, "4k": 0.1805 },
  high: { "1k": 0.2185, "2k": 0.3895, "4k": 0.6935 },
};
// https://wavespeed.ai/models/wavespeed-ai/flux-3-klein-image-distilled/edit  (2026-12-20): 1 to 3 pictures in.
const KLEIN_EDIT: Record<string, number[]> = { "1k": [0.016, 0.021, 0.026], "1.5k": [0.032, 0.042, 0.052], "2k": [0.064, 0.074, 0.084] };

export const wavespeedPrices: Record<string, Estimate> = {
  "wavespeed.seedream-5-5.text-to-image": perImage(SEEDREAM, "1k"),
  "wavespeed.seedream-5-5.edit": perImage(SEEDREAM, "1k", 0.0076),
  "wavespeed.nano-banana-pro.text-to-image": perImage(NANO_PRO, "1k"),
  "wavespeed.nano-banana-pro.edit": perImage(NANO_PRO, "1k"),
  "wavespeed.gpt-image-2.text-to-image": (b) => GPT_IMAGE[text(b.quality) ?? "medium"]?.[text(b.resolution) ?? "1k"] ?? null,
  "wavespeed.gpt-image-2.edit": (b) => {
    const base = GPT_IMAGE_EDIT[text(b.quality) ?? "medium"]?.[text(b.resolution) ?? "1k"];
    return base === undefined ? null : round(base + 0.0114 * Math.max(0, count(b.images) - 1));
  },
  "wavespeed.flux-3-klein.text-to-image": perImage({ "1k": 0.01, "1.5k": 0.02, "2k": 0.04 }, "1k"),
  "wavespeed.flux-3-klein.edit": (b) => {
    const row = KLEIN_EDIT[text(b.resolution) ?? "1k"];
    return row?.[Math.min(3, Math.max(1, count(b.images))) - 1] ?? null;
  },

  // https://wavespeed.ai/models/minimax/h3/text-to-video and /image-to-video  (2026-12-20)
  "wavespeed.minimax-h3.text-to-video": perSecond({ "768p": 0.1, "2k": 0.14 }, "768p"),
  "wavespeed.minimax-h3.image-to-video": perSecond({ "768p": 0.1, "2k": 0.14 }, "768p"),
  // https://wavespeed.ai/models/alibaba/wan-3.0/text-to-video and /image-to-video  (2026-12-20)
  "wavespeed.wan-3-0.text-to-video": perSecond({ "480p": 0.045, "720p": 0.09, "1080p": 0.18 }, "720p"),
  "wavespeed.wan-3-0.image-to-video": perSecond({ "480p": 0.045, "720p": 0.09, "1080p": 0.18 }, "720p"),
  // https://wavespeed.ai/models/google/gemini-omni-1.2-flash/text-to-video and /image-to-video  (2026-12-20)
  "wavespeed.gemini-omni-flash.text-to-video": perSecond({ "360p": 0.023, "720p": 0.07, "1080p": 0.105, "4k": 0.21 }, "720p"),
  "wavespeed.gemini-omni-flash.image-to-video": perSecond({ "360p": 0.023, "720p": 0.07, "1080p": 0.105, "4k": 0.21 }, "720p"),
  // https://wavespeed.ai/models/google/gemini-omni-1.2-flash/reference-to-video  (2026-12-22): per second of the video made.
  // No separate price is published for reference videos; the page's FAQ says a supplied video "can count toward those
  // seconds too" without saying how, so with reference videos WaveSpeed may charge more than this.
  "wavespeed.gemini-omni-flash.reference-to-video": perSecond({ "360p": 0.023, "720p": 0.07, "1080p": 0.105, "4k": 0.21 }, "720p"),
  // https://wavespeed.ai/models/kwaivgi/kling-v4.0/text-to-video and /image-to-video  (2026-12-20). SDR only: the HDR surcharge per second is not published.
  "wavespeed.kling-4.text-to-video": perSecond({ "720p": 0.1413, "1080p": 0.2115, "4k": 0.4941 }, "720p"),
  "wavespeed.kling-4.image-to-video": perSecond({ "720p": 0.1413, "1080p": 0.2115, "4k": 0.4941 }, "720p"),
  // https://wavespeed.ai/models/bytedance/seedance-2.6/text-to-video and /image-to-video  (2026-12-20). Without reference videos.
  "wavespeed.seedance-2-6.text-to-video": perSecond({ "720p": 0.342, "1080p": 0.855, "4k": 1.368 }, "720p"),
  "wavespeed.seedance-2-6.image-to-video": perSecond({ "720p": 0.342, "1080p": 0.855, "4k": 1.368 }, "720p"),
  // https://wavespeed.ai/models/vidu/q4/reference-to-video  (2026-12-20)
  "wavespeed.vidu-q4.reference-to-video": perSecond({ "540p": 0.045, "720p": 0.08, "1080p": 0.08, "2k": 0.16, "4k": 0.32 }, "720p"),
  // https://wavespeed.ai/models/lightricks/ltx-2.5/text-to-video and /image-to-video  (2026-12-20)
  "wavespeed.ltx-2-5.text-to-video": perSecond({ "720p": 0.1, "1080p": 0.14, "2k": 0.21, "4k": 0.33 }, "720p"),
  "wavespeed.ltx-2-5.image-to-video": perSecond({ "720p": 0.1, "1080p": 0.14, "2k": 0.21, "4k": 0.33 }, "720p"),
  // https://wavespeed.ai/models/wavespeed-ai/infinitetalk  (2026-12-20): per second of the audio, 3 s minimum, 600 s at most.
  "wavespeed.infinitetalk": perInputSecond({ "480p": 0.03, "720p": 0.06 }, "480p"),

  // https://wavespeed.ai/models/wavespeed-ai/video-upscaler  (2026-12-20): per second of the input video, 3 s minimum.
  "wavespeed.video-upscaler": perInputSecond({ "720p": 0.005, "1080p": 0.005, "2k": 0.01, "4k": 0.02 }, "1080p"),
  // https://wavespeed.ai/models/wavespeed-ai/video-upscaler-pro  (2026-12-20)
  "wavespeed.video-upscaler-pro": perInputSecond({ "720p": 0.02, "1080p": 0.04, "2k": 0.06, "4k": 0.08 }, "1080p"),
  // https://wavespeed.ai/models/wavespeed-ai/image-upscaler  (2026-12-20): one flat price per image.
  "wavespeed.image-upscaler": flat(0.01),
  // https://wavespeed.ai/models/wavespeed-ai/image-background-remover  (2026-12-20)
  "wavespeed.background-remover": flat(0.004),

  // https://wavespeed.ai/models/minimax/speech-2.6-turbo  (2026-12-20): US$ 0.06 per 1,000 characters.
  "wavespeed.minimax-speech-2-6": (b) => (typeof b.text === "string" ? round((Array.from(b.text).length / 1000) * 0.06) : null),
  // https://wavespeed.ai/models/minimax/music-2.5  (2026-12-20): US$ 0.15 per song.
  "wavespeed.minimax-music-2-5": flat(0.15),

  // https://wavespeed.ai/models/elevenlabs/eleven-v3/timing  (2026-12-20): US$ 0.20 per 1,000 characters, prorated, no minimum.
  "wavespeed.elevenlabs-v3-timing": perCharacter(0.2),
  // https://wavespeed.ai/models/elevenlabs/eleven-v4  (2026-12-20): US$ 0.08 per 1,000 characters, prorated.
  "wavespeed.elevenlabs-v4": perCharacter(0.08),
  // https://wavespeed.ai/models/elevenlabs/eleven-v4-turbo  (2026-12-20): US$ 0.04 per 1,000 characters, prorated.
  "wavespeed.elevenlabs-v4-turbo": perCharacter(0.04),
  // https://wavespeed.ai/models/sync/react-1  (2026-12-20): US$ 0.167 per second of audio, billed up to 15 s.
  "wavespeed.sync-react-1": perInputSecond({ audio: 0.167 }, "audio", 1, 15),
  // https://wavespeed.ai/models/sync/lipsync-3  (2026-12-20): US$ 0.135 per second of audio, up to 600 s.
  "wavespeed.sync-lipsync-3": perInputSecond({ audio: 0.135 }, "audio", 1, 600),
  // https://wavespeed.ai/models/sync/lipsync-3/avatar  (2026-12-20): US$ 0.135 per second of audio, up to 300 s.
  "wavespeed.sync-lipsync-3-avatar": perInputSecond({ audio: 0.135 }, "audio", 1, 300),
  // https://wavespeed.ai/models/kwaivgi/kling-lipsync/audio-to-video  (2026-12-20): US$ 0.03 per second of audio, 3 s minimum, 600 s at most.
  "wavespeed.kling-lipsync-audio-to-video": perInputSecond({ audio: 0.03 }, "audio", 3, 600),
  // https://wavespeed.ai/models/elevenlabs/music  (2026-12-20): US$ 0.10 per second asked for, prorated.
  "wavespeed.elevenlabs-music": (b) => (typeof b.music_length_ms === "number" && b.music_length_ms > 0 ? round((b.music_length_ms / 1000) * 0.1) : null),
  // https://wavespeed.ai/models/elevenlabs/sound-effects-v3  (2026-12-20): US$ 0.002 per second, rounded up to a whole second.
  "wavespeed.elevenlabs-sound-effects-v3": (b) => (typeof b.duration === "number" && b.duration > 0 ? round(0.002 * Math.max(1, Math.ceil(b.duration))) : null),
};

/** The input length a request depends on: the first video or audio file given, in seconds. */
export function inputSeconds(durations: Array<number | null | undefined>): number | null {
  const first = durations.find((d) => d !== undefined);
  return typeof first === "number" && Number.isFinite(first) && first > 0 ? first : null;
}
