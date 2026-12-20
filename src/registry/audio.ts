/** Speech and music models. Prices come from the Treg catalog and are never written here. */
import { opt, select, slider, text, toggle } from "./helpers";
import type { ModelDef, Option } from "./types";

const SCRIPT = { required: true, maxLength: 5000, label: "Guion", placeholder: "Escribí lo que debe decir la voz." };

/* -------------------------------------------------------------------------- */
/* MiniMax Speech 2.8                                                          */
/* -------------------------------------------------------------------------- */

/** Voice ids checked against the live API. Labels are our own. */
const MINIMAX_VOICES: Option[] = [
  opt("English_expressive_narrator", "Narrador", { hint: "Expresivo, documental" }),
  opt("English_CaptivatingStoryteller", "Narrador de historias", { hint: "Cálido, sin apuro" }),
  opt("English_Trustworth_Man", "Locutor", { hint: "Firme, confiable" }),
  opt("English_magnetic_voiced_man", "Barítono", { hint: "Rico, magnético" }),
  opt("English_ManWithDeepVoice", "Grave", { hint: "Bajo y resonante" }),
  opt("English_Deep-VoicedGentleman", "Caballero", { hint: "Grave, formal" }),
  opt("English_Gentle-voiced_man", "Suave", { hint: "Hombre de voz baja" }),
  opt("English_Steadymentor", "Mentor", { hint: "Calmo, didáctico" }),
  opt("English_Diligent_Man", "Explicador", { hint: "Claro, preciso" }),
  opt("English_Aussie_Bloke", "Australiano", { hint: "Acento australiano relajado" }),
  opt("English_FriendlyPerson", "Amable", { hint: "Distendido, casual" }),
  opt("English_radiant_girl", "Radiante", { hint: "Luminosa, juvenil" }),
  opt("English_Upbeat_Woman", "Entusiasta", { hint: "Enérgica, promocional" }),
  opt("English_ConfidentWoman", "Segura", { hint: "Convincente, directa" }),
  opt("English_compelling_lady1", "Persuasiva", { hint: "Convincente, pulida" }),
  opt("English_captivating_female1", "Cautivante", { hint: "Fluida, atrapante" }),
  opt("English_Graceful_Lady", "Elegante", { hint: "Sofisticada, pausada" }),
  opt("English_CalmWoman", "Calma", { hint: "Serena, pareja" }),
  opt("English_SereneWoman", "Serena", { hint: "Tranquila, meditativa" }),
  opt("English_Wiselady", "Sabia", { hint: "Madura, reflexiva" }),
  opt("English_PlayfulGirl", "Juguetona", { hint: "Liviana, animada" }),
  opt("English_Whispering_girl", "Susurro", { hint: "Cercana, en voz baja" }),
];

const EMOTIONS: Option[] = [
  opt("auto", "Auto"),
  opt("calm", "Calm"),
  opt("happy", "Happy"),
  opt("sad", "Sad"),
  opt("angry", "Angry"),
  opt("surprised", "Surprised"),
  opt("fearful", "Fearful"),
  opt("disgusted", "Disgusted"),
];

function minimaxSpeech(id: string, model: string, endpoint: string, name: string, tagline: string, featured: boolean): ModelDef {
  return {
    id,
    kind: "audio",
    name,
    vendor: "MiniMax",
    tagline,
    featured,
    badges: featured ? ["HD"] : ["Fast"],
    status: "available",
    surfaces: ["speech"],
    prompt: SCRIPT,
    slots: [],
    controls: [
      select("voice", "Voice", MINIMAX_VOICES, "English_expressive_narrator", { display: "menu" }),
      select("emotion", "Emotion", EMOTIONS, "auto", { display: "menu" }),
      slider("speed", "Speed", 0.5, 2, 0.1, 1, { unit: "x" }),
      slider("pitch", "Pitch", -12, 12, 1, 0, { advanced: true }),
    ],
    batch: { max: 1, native: false },
    output: "audio",
    eta: 8,
    build({ prompt, values }) {
      const voice: Record<string, unknown> = { voice_id: values.voice, speed: Number(values.speed), vol: 1, pitch: Number(values.pitch ?? 0) };
      if (values.emotion && values.emotion !== "auto") voice.emotion = values.emotion;
      return {
        endpoint,
        body: {
          model,
          text: prompt,
          stream: false,
          output_format: "url",
          voice_setting: voice,
          audio_setting: { sample_rate: 32000, bitrate: 128000, format: "mp3", channel: 1 },
        },
      };
    },
  };
}

/* -------------------------------------------------------------------------- */
/* Gemini TTS                                                                  */
/* -------------------------------------------------------------------------- */

const GEMINI_VOICES = [
  "Kore", "Puck", "Zephyr", "Charon", "Fenrir", "Leda", "Orus", "Aoede", "Callirrhoe", "Autonoe",
  "Enceladus", "Iapetus", "Umbriel", "Algieba", "Despina", "Erinome", "Algenib", "Rasalgethi", "Laomedeia", "Achernar",
  "Alnilam", "Schedar", "Gacrux", "Pulcherrima", "Achird", "Zubenelgenubi", "Vindemiatrix", "Sadachbia", "Sadaltager", "Sulafat",
];

function geminiSpeech(id: string, model: string, endpoint: string, name: string, tagline: string): ModelDef {
  return {
    id,
    kind: "audio",
    name,
    vendor: "Google",
    tagline,
    badges: ["Duración fija"],
    status: "available",
    surfaces: ["speech"],
    prompt: { ...SCRIPT, maxLength: 3000 },
    slots: [],
    controls: [
      select("voice", "Voice", GEMINI_VOICES, "Kore", { display: "menu" }),
      text("style", "Interpretación", 200, { placeholder: "alegre, lenta, como un cuento para dormir", hint: "Una indicación para la voz. No se lee en voz alta." }),
    ],
    batch: { max: 1, native: false },
    output: "audio",
    eta: 12,
    build({ prompt, values }) {
      const part: Record<string, unknown> = { text: prompt };
      const style = String(values.style ?? "").trim();
      if (style) part.speechMetadata = { style };
      return {
        endpoint,
        query: { model },
        body: {
          contents: [{ parts: [part] }],
          generationConfig: {
            responseModalities: ["AUDIO"],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: values.voice } } },
          },
        },
      };
    },
  };
}

/* -------------------------------------------------------------------------- */
/* Fish Audio                                                                  */
/* -------------------------------------------------------------------------- */

const fishSpeech: ModelDef = {
  id: "fish-s2.1-pro",
  kind: "audio",
  name: "Fish S2.1 Pro",
  vendor: "Fish Audio",
  tagline: "Lecturas naturales y conversacionales, según el largo del guion.",
  status: "available",
  surfaces: ["speech"],
  prompt: SCRIPT,
  slots: [],
  controls: [
    slider("speed", "Speed", 0.5, 2, 0.1, 1, { unit: "x" }),
    slider("variation", "Variación", 0, 1, 0.1, 0.7, { hint: "Un valor más alto se toma más libertades con la lectura.", advanced: true }),
  ],
  batch: { max: 1, native: false },
  output: "audio",
  eta: 8,
  build({ prompt, values }) {
    return {
      endpoint: "fishaudio.tts.s2-1-pro",
      // Fish Audio picks the voice model from a header, not the body.
      headers: { model: "s2.1-pro" },
      body: {
        text: prompt,
        format: "mp3",
        mp3_bitrate: 128,
        temperature: Number(values.variation ?? 0.7),
        prosody: { speed: Number(values.speed), volume: 0 },
      },
    };
  },
};

/* -------------------------------------------------------------------------- */
/* Music                                                                       */
/* -------------------------------------------------------------------------- */

function lyria(id: string, model: string, endpoint: string, name: string, tagline: string, featured: boolean, eta: number): ModelDef {
  return {
    id,
    kind: "music",
    name,
    vendor: "Google",
    tagline,
    featured,
    badges: ["Duración fija"],
    status: "available",
    surfaces: ["music"],
    prompt: { required: true, maxLength: 2000, label: "Describí la pista", placeholder: "Género, clima, instrumentos, tempo." },
    slots: [],
    controls: [
      toggle("instrumental", "Instrumental", true, { hint: "Sin voces." }),
      text("lyrics", "Letra", 1500, { placeholder: "Escribí la letra que se canta, o dejalo vacío para que la escriba el modelo.", when: { instrumental: false } }),
    ],
    batch: { max: 2, native: false },
    output: "audio",
    eta,
    build({ prompt, values }) {
      const lyrics = String(values.lyrics ?? "").trim();
      const brief = values.instrumental
        ? `${prompt}\n\nInstrumental only. No vocals.`
        : lyrics
          ? `${prompt}\n\nLyrics:\n${lyrics}`
          : `${prompt}\n\nWith vocals.`;
      return { endpoint, query: { model }, body: { contents: [{ parts: [{ text: brief }] }] } };
    },
  };
}

export const speechModels: ModelDef[] = [
  minimaxSpeech("minimax-speech-2.8-hd", "speech-2.8-hd", "minimax.voice-gen.speech-2-8-hd", "Speech 2.8 HD", "Voces con calidad de estudio y control de emoción.", true),
  minimaxSpeech("minimax-speech-2.8-turbo", "speech-2.8-turbo", "minimax.voice-gen.speech-2-8-turbo", "Speech 2.8 Turbo", "Las mismas voces, más rápido y más livianas.", false),
  geminiSpeech("gemini-tts", "gemini-3.8-flash-tts", "google-ai.voice-gen.gemini-3-8-flash-tts", "Gemini 3.8 TTS", "Treinta voces que dirigís con palabras simples."),
  geminiSpeech("gemini-tts-lite", "gemini-3.8-flash-lite-tts", "google-ai.voice-gen.gemini-3-8-flash-lite-tts", "Gemini 3.8 TTS Lite", "El modelo de voz Gemini más liviano."),
  fishSpeech,
];

export const musicModels: ModelDef[] = [
  lyria("lyria-3.5", "lyria-3.5", "google-ai.music-gen.lyria-3-5", "Lyria 3.5", "Canciones completas, con o sin voces.", true, 45),
  lyria("lyria-3-clip", "lyria-3-clip-preview", "google-ai.music-gen.lyria-3-clip", "Lyria 3 Clip", "Cortinas y loops cortos, más livianos.", false, 25),
];
