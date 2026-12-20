/**
 * Words for the member's own pages: settings, notification settings, wallet and invites.
 * Layout and style come from the design; every word here is Parallax's own.
 */
import { brand } from "@/config/brand";

export const accountNav = {
  label: "Cuenta",
  sections: [
    { id: "profile", label: "Perfil", anchor: "profile" },
    { id: "sign-in", label: "Inicio de sesión", anchor: "sign-in" },
    { id: "sessions", label: "Dispositivos", anchor: "sessions" },
    { id: "preferences", label: "Preferencias", anchor: "preferences" },
    { id: "ai-keys", label: "Claves de IA", anchor: "ai-keys" },
    { id: "delete", label: "Eliminar cuenta", anchor: "delete" },
  ],
  notifications: "Notificaciones",
  wallet: "Billetera",
  invite: "Invitar amigos",
  guestPlan: "Invitado",
  planSuffix: "plan",
} as const;

export const gate = {
  signedOut: {
    settings: { title: "Tus ajustes están acá", body: "Iniciá sesión para cambiar tu perfil, tu contraseña, tus dispositivos y tus preferencias." },
    notifications: { title: "Elegí de qué querés enterarte", body: "Iniciá sesión para elegir qué avisos te llegan." },
    wallet: { title: "Tus créditos, en un solo lugar", body: "Iniciá sesión para ver tu saldo, cargar créditos y revisar tu historial." },
    invite: { title: "Traé a un amigo y los dos ganan créditos", body: "Iniciá sesión para obtener tu propio link de invitación." },
  },
  signIn: "Iniciar sesión",
  join: "Crear cuenta",
  guestTitle: "Estás usando una cuenta de invitado",
  guestBody: "Creá una cuenta para conservar tu trabajo, poner una contraseña y usar todos los ajustes.",
} as const;

export const common = {
  save: "Guardar",
  saving: "Guardando…",
  saved: "Guardado.",
  retry: "Probá de nuevo",
  loadFailed: "Esta parte no cargó.",
  showMore: "Ver más",
  loadingMore: "Cargando…",
  end: "Eso es todo.",
  demoNote: "Demo: no se cobra nada.",
} as const;

export const profileCopy = {
  title: "Perfil",
  hint: "Cómo te ven los demás",
  name: "Nombre visible",
  handle: "Nombre de usuario",
  handleChecking: "Verificando…",
  handleFree: "Ese nombre de usuario está disponible.",
  handleOwn: "Este nombre de usuario ahora es tuyo.",
  bio: "Bio",
  bioPlaceholder: "Una o dos líneas sobre lo que hacés",
  bioCount: (n: number) => `${n}/300`,
  avatar: "Foto",
  avatarPick: "Elegí entre tus imágenes",
  avatarRemove: "Quitar foto",
  avatarEmpty: "Primero creá o subí una imagen y después elegila acá.",
  avatarOpenLibrary: "Abrir la biblioteca",
  avatarSaved: "Foto actualizada.",
  avatarRemoved: "Foto eliminada.",
  pickerTitle: "Elegí una foto",
  nothingChanged: "Todavía no hay nada para guardar.",
} as const;

export const signInCopy = {
  title: "Inicio de sesión",
  hint: "Correo y contraseña",
  email: "Correo electrónico",
  newEmail: "Correo nuevo",
  currentPassword: "Contraseña actual",
  newPassword: "Contraseña nueva",
  passwordRule: "8 caracteres o más.",
  changeEmail: "Cambiar correo",
  changePassword: "Cambiar contraseña",
  emailSaved: "Correo actualizado.",
  passwordSaved: (n: number) =>
    n > 0 ? `Contraseña actualizada. Se cerró la sesión en ${n} ${n === 1 ? "dispositivo más" : "dispositivos más"}.` : "Contraseña actualizada.",
  guest: "Las cuentas de invitado no tienen correo ni contraseña. Creá una cuenta para agregarlos.",
} as const;

export const sessionsCopy = {
  title: "Dispositivos",
  hint: "Dónde tenés la sesión abierta",
  thisDevice: "Este dispositivo",
  unknown: "Dispositivo desconocido",
  lastSeen: "Activo",
  signedInAt: "Sesión iniciada",
  signOut: "Cerrar sesión",
  signOutOthers: "Cerrar el resto de las sesiones",
  signedOutOne: "Ese dispositivo cerró sesión.",
  signedOutMany: (n: number) => (n === 0 ? "No había otros dispositivos con sesión abierta." : `Se cerró la sesión en ${n} ${n === 1 ? "dispositivo" : "dispositivos"}.`),
  onlyThis: "Solo este dispositivo tiene la sesión abierta.",
} as const;

export const prefsCopy = {
  title: "Preferencias",
  hint: "Valores por defecto para trabajo nuevo",
  privacy: "Generaciones nuevas",
  privacyOptions: { private: "Privadas", public: "Públicas" } as Record<string, string>,
  privacyHelp: "Quién puede ver lo que hacés, hasta que lo cambies.",
  language: "Idioma",
  theme: "Tema",
  themeOptions: { system: "Igual al dispositivo", dark: "Oscuro", light: "Claro" } as Record<string, string>,
  notices: "Avisos",
  noticesLink: "Elegí de qué querés enterarte",
} as const;

/** Native names, so a member can find their own language. */
export const languageNames: Record<string, string> = {
  en: "English",
  es: "Español",
  fr: "Français",
  de: "Deutsch",
  it: "Italiano",
  pt: "Português",
  nl: "Nederlands",
  pl: "Polski",
  tr: "Türkçe",
  ja: "日本語",
  ko: "한국어",
  zh: "中文",
};

export const deleteCopy = {
  title: "Eliminar cuenta",
  hint: "Esto no se puede deshacer",
  body: `Esto borra tu cuenta y todo lo que hay en ella: archivos, trabajos, créditos, plan, comprobantes e invitaciones. Los créditos no se reembolsan.`,
  typeLabel: "Escribí DELETE para confirmar",
  word: "DELETE",
  password: "Contraseña actual",
  button: "Eliminar mi cuenta",
  deleting: "Eliminando…",
} as const;

export const notifyCopy = {
  title: "Notificaciones",
  hint: "Cada interruptor se guarda apenas lo cambiás",
  groups: { activity: "Tu trabajo", account: "Cuenta", social: "Personas", news: `Novedades de ${brand.name}` } as Record<string, string>,
  locked: "Siempre activo",
  savedOn: (label: string) => `${label}: activado.`,
  savedOff: (label: string) => `${label}: desactivado.`,
  inbox: "Abrir notificaciones",
} as const;

export const walletCopy = {
  title: "Billetera",
  balance: "Créditos",
  left: "disponibles",
  balanceHelp: "Los créditos pagan cada generación. No vencen nunca.",
  plan: "Plan",
  planFree: "Plan Gratis: sin créditos mensuales.",
  renews: (date: string) => `Se renueva el ${date}`,
  ends: (date: string) => `Termina el ${date} y pasás al plan Gratis`,
  changesTo: (name: string, date: string) => `Cambia a ${name} el ${date}`,
  nextGrant: (amount: string, date: string) => `${amount} créditos llegan el ${date}`,
  perMonth: "créditos por mes",
  jobsAtOnce: "trabajos a la vez",
  nextCharge: (price: string) => `Próximo cobro: ${price}`,
  changePlan: "Cambiar de plan",
  seePlans: "Ver planes",
  cancel: "Cancelar el plan",
  resume: "Mantener mi plan",
  packs: "Recargar créditos",
  packsHint: "Se acreditan al instante",
  packCredits: (n: string) => `${n} créditos`,
  add: "Agregar",
  adding: "Agregando…",
  added: (n: string) => `Se acreditaron ${n} créditos.`,
  packsClosed: "Las recargas todavía no están abiertas.",
  promo: "Código de promoción",
  promoPlaceholder: "Ingresá un código",
  promoApply: "Aplicar",
  promoDone: (code: string, n: string) => `${code}: se acreditaron ${n} créditos.`,
  usage: "Uso",
  usageHint: "Últimos 30 días",
  spent: "Gastado",
  added30: "Acreditado",
  generations: "Creadas",
  failed: "Fallidas",
  noUsage: "No se creó nada en los últimos 30 días.",
  startMaking: "Empezá a crear",
  history: "Historial",
  historyHint: "Créditos que entran y salen",
  noHistory: "Todavía no se movió ningún crédito.",
  kinds: { grant: "Regalo", topup: "Recarga", hold: "En curso", charge: "Gasto", refund: "Reembolso", adjust: "Ajuste" } as Record<string, string>,
  receipts: "Comprobantes",
  receiptsHint: "Cobros del plan",
  noReceipts: "Todavía no hay comprobantes. Aparecen cuando se cobra un plan.",
  demoReceipt: "Demo",
} as const;

export const inviteCopy = {
  title: "Invitar amigos",
  lead: (n: string) => `Compartí tu link. Cuando un amigo cree una cuenta con él, cada uno recibe ${n} créditos.`,
  link: "Tu link de invitación",
  copy: "Copiar",
  copied: "Copiado",
  copyFailed: "No se pudo copiar. Seleccioná el link y copialo a mano.",
  code: "Código",
  youGet: "Vos recibís",
  theyGet: "Tu amigo recibe",
  perInvite: "créditos por invitación",
  onJoin: "créditos cuando se suma",
  sofar: "Hasta ahora",
  invited: "Amigos que se sumaron",
  earned: "Créditos ganados",
  limit: (n: number) => `Se pagan hasta ${n} invitaciones.`,
  limitReached: "Llegaste al límite de invitaciones. Tus amigos igual reciben sus créditos.",
  noneYet: "Todavía nadie se sumó con tu link. Mandáselo a un amigo.",
  listNote: "Los nombres de las personas que invitaste se mantienen en privado.",
  claim: "¿Tenés un código de invitación?",
  claimHint: "De otra persona",
  claimPlaceholder: "Su código",
  claimButton: "Canjear",
  claimed: (n: string) => `Listo. Se acreditaron ${n} créditos para los dos.`,
  alreadyClaimed: "Ya te sumaste con una invitación. Gracias por venir.",
  guestClaim: "Creá una cuenta para canjear un código de invitación.",
} as const;
