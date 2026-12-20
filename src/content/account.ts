/**
 * Words for the member's own pages: settings and notification settings.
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
  guestPlan: "Invitado",
} as const;

export const gate = {
  signedOut: {
    settings: { title: "Tus ajustes están acá", body: "Iniciá sesión para cambiar tu perfil, tu contraseña, tus dispositivos y tus preferencias." },
    notifications: { title: "Elegí de qué querés enterarte", body: "Iniciá sesión para elegir qué avisos te llegan." },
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
  body: `Esto borra tu cuenta y todo lo que hay en ella: archivos, trabajos y todo lo demás. Esto no se puede recuperar.`,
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
