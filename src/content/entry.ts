/**
 * The words of the entry screens: the sign-in window, search, notifications and "What's new".
 * Layout and style come from the design; every word here is ours.
 */
import { brand } from "@/config/brand";

export const loginCopy = {
  join: {
    title: "Creá tu cuenta",
    headline: "Empezá a crear",
    submit: "Crear cuenta",
    busy: "Creando cuenta…",
    switchPrompt: "¿Ya tenés cuenta?",
    switchLabel: "Mejor iniciá sesión",
  },
  login: {
    title: "Iniciar sesión",
    headline: "De nuevo por acá",
    submit: "Iniciar sesión",
    busy: "Iniciando sesión…",
    switchPrompt: "¿Sos nuevo?",
    switchLabel: "Creá una cuenta",
  },
  withWord: { join: "con", login: "en" },
  brandName: brand.name,
  email: "Correo electrónico",
  password: "Contraseña",
  passwordHintJoin: "Contraseña (8 caracteres o más)",
  showPassword: "Mostrar contraseña",
  hidePassword: "Ocultar contraseña",
  divider: "o",
  /** Shown to a guest who has already made something. */
  guestKeep: "Si creás una cuenta, conservás todo lo que hiciste como invitado.",
  guestLose: "Si iniciás sesión en otra cuenta, tu trabajo de invitado queda atrás.",
  /** Shown to everyone else on the join side. */
  joinPerk: "Las cuentas nuevas arrancan con créditos gratis",
  smallPrint: `Al continuar, aceptás los términos de ${brand.name} y confirmás que tenés al menos 18 años.`,
  signedInAs: (name: string) => `Tenés la sesión iniciada como ${name}.`,
  pageDone: "Continuar",
};

export const searchCopy = {
  title: "Buscar",
  placeholder: "Buscá modelos, archivos y publicaciones",
  close: "Cerrar la búsqueda",
  clear: "Borrar",
  tabsLabel: "Buscar en",
  recents: "Búsquedas recientes",
  recentSubtitle: "Ya buscaste esto",
  clearRecents: "Borrar todo",
  removeRecent: (q: string) => `Quitar “${q}” de las búsquedas recientes`,
  popular: "Modelos populares",
  seeAll: "Ver todo",
  yourFiles: "Tus archivos más recientes",
  jumpTo: "Ir a",
  commands: "Comandos",
  noResults: (q: string) => `No hay nada que coincida con “${q}”.`,
  noResultsHint: "Probá con una palabra más corta, el nombre de un modelo o de un creador.",
  groupEmpty: "No hay resultados acá.",
  error: "La búsqueda no responde en este momento.",
  retry: "Probá de nuevo",
  showAll: (q: string) => `Ver todos los resultados de “${q}”`,
  pageTitle: "Buscar",
  pageEmpty: "Escribí una palabra para buscar entre modelos, tus archivos, generaciones, carpetas y publicaciones públicas.",
  loadMore: "Ver más",
  signedOutNote: "Iniciá sesión para buscar en tus propios archivos, generaciones y carpetas.",
  signIn: "Iniciar sesión",
  hints: { move: "para moverte", open: "para abrir", close: "para cerrar" },
};

/** The tabs of search, in the order the API returns groups. */
export const searchTabs = [
  { id: "all", label: "Todo" },
  { id: "models", label: "Modelos" },
  { id: "files", label: "Tus archivos" },
  { id: "generations", label: "Generaciones" },
  { id: "folders", label: "Carpetas" },
  { id: "posts", label: "Publicaciones" },
] as const;

export type SearchTab = (typeof searchTabs)[number]["id"];

export const notifyCopy = {
  title: "Notificaciones",
  intro: "Qué pasó con tu trabajo y con tu cuenta.",
  filtersLabel: "Mostrar",
  filters: [
    { id: "all", label: "Todo", kinds: null, unread: false },
    { id: "unread", label: "Sin leer", kinds: null, unread: true },
    { id: "activity", label: "Generaciones", kinds: "generation_done,generation_failed", unread: false },
    { id: "account", label: "Cuenta", kinds: "credits_low,plan,system", unread: false },
    { id: "social", label: "Social", kinds: "like,comment,follow", unread: false },
    { id: "news", label: "Novedades", kinds: "announcement", unread: false },
  ],
  markAll: "Marcar todo como leído",
  markRead: "Marcar como leído",
  markUnread: "Marcar como no leído",
  remove: "Eliminar",
  open: "Abrir",
  empty: "Todavía no hay nada. Acá van a aparecer los avisos sobre tus generaciones y tu cuenta.",
  emptyFiltered: "Ningún aviso coincide con este filtro.",
  emptyAction: "Creá algo",
  error: "Las notificaciones no cargaron.",
  retry: "Probá de nuevo",
  loadMore: "Ver más antiguos",
  unreadCount: (n: number) => (n === 1 ? "1 sin leer" : `${n} sin leer`),
  live: "En vivo",
  prefsTitle: "Sobre qué querés que te avise",
  prefsIntro: "Los tipos silenciados no se generan.",
  locked: "Siempre activo",
  groups: { activity: "Generaciones", account: "Cuenta", social: "Social", news: "Novedades" } as Record<string, string>,
  signedOutTitle: "Iniciá sesión para ver tus notificaciones",
  signedOutBody: "Cuando termina una generación o te quedan pocos créditos, te vas a enterar acá.",
  signIn: "Iniciar sesión",
  join: "Crear cuenta",
  whatsNew: "Novedades",
};

export const whatsNewCopy = {
  title: "Novedades",
  intro: `Cambios en ${brand.name}, de lo más nuevo a lo más viejo.`,
  markSeen: "Marcar todo como visto",
  allSeen: "Estás al día",
  unseen: (n: number) => (n === 1 ? "1 nueva" : `${n} nuevas`),
  empty: "Todavía no hay notas de la versión.",
  error: "Las notas de la versión no cargaron.",
  retry: "Probá de nuevo",
  tags: { new: "Nueva", improved: "Mejora", fixed: "Corrección" } as Record<string, string>,
  open: "Echale un vistazo",
  signedOutNote: "Iniciá sesión para seguir la cuenta de lo que ya leíste.",
};
