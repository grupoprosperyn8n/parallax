/** The words of «Claves de IA» in Configuración: one card per provider. */
export const aiKeysCopy = {
  title: "Claves de IA",
  intro: "Con tu propia clave, las imágenes y los videos de ese proveedor se cobran a tu cuenta en el proveedor, no a Parallax. Las claves se guardan cifradas y sólo se usan en tus generaciones.",
  connected: (last4: string) => `Conectada · termina en ${last4}`,
  disconnected: "Sin conectar",
  label: "Tu clave",
  placeholderEmpty: "Pegá tu clave acá",
  placeholderReplace: "Pegá una clave nueva para reemplazarla",
  help: "Nunca se vuelve a mostrar completa.",
  save: "Guardar",
  saving: "Guardando…",
  test: "Probar",
  testing: "Probando…",
  remove: "Quitar",
  removing: "Quitando…",
  saved: "Clave guardada. Tocá Probar para ver si el proveedor la acepta.",
  removed: "Clave quitada.",
  needKey: "Pegá una clave primero.",
  unreadable: "No pudimos abrir tu clave guardada (el servidor cambió su llave de cifrado). Pegala de nuevo y tocá Guardar.",
  limitTitle: "Límite diario",
  limitHelp: "Máximo de generaciones por día con esta clave. Cuenta las últimas 24 horas. De 0 a 500.",
  limitImages: "Imágenes",
  limitVideos: "Videos",
  limitSave: "Guardar límite",
  limitSaving: "Guardando…",
  limitSaved: "Límite guardado.",
  usage: (images: number, videos: number) => `Últimas 24 h: ${images} imágenes · ${videos} videos`,
  limitUsd: "Dólares por día",
  limitUsdHelp: "Tope de gasto estimado con esta clave, en dólares, sobre las últimas 24 horas (de 0 a 1.000). Se calcula con la tabla de valores que publica WaveSpeed, antes de enviar cada generación; la que lo pase no se envía.",
  usageUsd: (usd: string) => `Gasto estimado en las últimas 24 h: ${usd}`,
} as const;

export interface ProviderCopy {
  id: "google" | "wavespeed";
  name: string;
  /** What the provider charges for and what the key unlocks. */
  about: string;
  getKey: string;
  getKeyUrl: string;
}

export const providerCards: ProviderCopy[] = [
  {
    id: "google",
    name: "Google",
    about: "Las imágenes y los videos hechos con modelos de Google los cobra Google a la cuenta de esa clave. Para hacer video, tu proyecto de Google tiene que tener la facturación activa.",
    getKey: "Conseguí una clave en Google AI Studio",
    getKeyUrl: "https://aistudio.google.com/apikey",
  },
  {
    id: "wavespeed",
    name: "WaveSpeed",
    about: "Habilita los modelos «· WaveSpeed»: imagen, video (hasta 4K), mejora de imagen y de video, voz y música. WaveSpeed los cobra a tu cuenta; con Probar ves el saldo de dinero que tenés en WaveSpeed. Los modelos que no dicen «WaveSpeed» no usan esta clave.",
    getKey: "Conseguí una clave en WaveSpeed",
    getKeyUrl: "https://wavespeed.ai/accesskey",
  },
];
