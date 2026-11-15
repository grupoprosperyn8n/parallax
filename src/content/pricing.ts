/**
 * The words on the pricing and enterprise pages. Layout and style come from the design;
 * every price, credit amount and limit comes from the server (`/api/billing/plans`). Nothing
 * here may state a number the server does not own.
 */
import { brand } from "@/config/brand";

export const pricingCopy = {
  offer: {
    lineOne: "Semana de lanzamiento",
    lineTwoLead: "Canjeá el código",
    countdownLabel: "La oferta termina en...",
    units: { hours: "horas", minutes: "minutos", seconds: "segundos" },
    redeemHint: "Canjealo en la ventana de pago o en Billetera.",
  },
  heading: {
    title: "Planes para cada ritmo de trabajo",
    /** `{saving}` is the largest yearly saving the server reports. */
    sub: "Créditos nuevos cada mes. Pagá al año y ahorrá hasta {saving}%.",
    subPlain: "Créditos nuevos cada mes en todos los planes pagos.",
  },
  audience: { individual: "Personal", business: "Planes para empresas" },
  period: { monthly: "Mensual", annual: "Anual", save: "Ahorrá hasta {saving}%" },
  card: {
    perMonthYearly: "por mes, facturado al año",
    perMonthMonthly: "por mes, facturado al mes",
    creditsUnit: "créditos",
    perMonth: "por mes",
    jobsAtOnce: "trabajos en paralelo",
    creditsKeep: "Los créditos sin usar quedan en tu saldo",
    included: "Incluido en el plan",
    billing: "Facturación",
    billedMonthly: "Facturado al mes",
    billedYearly: "Facturado al año",
    yearlySaving: "Ahorrás al año",
    demoNote: "Facturación demo: no se pide tarjeta",
    get: "Elegir {plan}",
  },
  button: {
    current: "Plan actual",
    upgrade: "Subir de plan",
    downgrade: "Bajar de plan",
    toYearly: "Pasar a anual",
    toMonthly: "Pasar a mensual",
    keep: "Mantener {plan}",
    signIn: "Iniciá sesión para elegir {plan}",
  },
  current: {
    label: "Tu plan",
    free: "Estás en Gratis. Elegí un plan abajo para recibir créditos todos los meses.",
    renews: "Se renueva el {date}",
    ends: "Termina el {date}. Lo mantenés hasta esa fecha.",
    nextCharge: "Próximo cobro {amount}",
    pending: "Cambia a {plan} ({interval}) el {date}.",
    cancel: "Cancelar plan",
    resume: "Reactivar plan",
    cancelTitle: "¿Cancelás tu plan?",
    cancelBody:
      "Mantenés tu plan y sus créditos hasta el {date}. Después pasás a Gratis. Los créditos que ya tenés en el saldo quedan.",
    cancelConfirm: "Cancelar plan",
    cancelKeep: "Mantener mi plan",
    monthly: "mensual",
    yearly: "anual",
  },
  checkout: {
    title: "Pago",
    changeTitle: "Cambiar de plan",
    demo: "Facturación demo: no se pide tarjeta y no se mueve dinero. Al confirmar, el plan cambia al instante.",
    plan: "Plan",
    billing: "Facturación",
    monthly: "Mensual",
    yearly: "Anual",
    credits: "Créditos",
    creditsValue: "{credits} créditos por mes",
    jobs: "Trabajos en paralelo",
    starts: "Empieza",
    now: "Ahora",
    total: "A pagar hoy",
    totalLater: "A pagar el {date}",
    promoLabel: "Código promocional",
    promoPlaceholder: "Ingresá un código",
    promoApply: "Aplicar",
    promoDone: "{code} agregó {credits} créditos a tu saldo.",
    promoNote: "Los códigos agregan créditos a tu saldo. No cambian el precio del plan.",
    confirm: "Confirmar {plan}",
    confirmChange: "Confirmar cambio",
    done: "Ya tenés el plan {plan}.",
    doneLater: "{plan} empieza el {date}.",
    doneBody: "Tu plan aparece arriba de esta página. Podés cambiarlo o cancelarlo cuando quieras.",
    close: "Listo",
    signedOutTitle: "Iniciá sesión para elegir un plan",
  },
  note: [
    "Los planes no incluyen generaciones ilimitadas: cada trabajo usa créditos, al precio que ves antes de tocar Generar.",
    "Los precios están en dólares. La facturación acá es demo: no se pide tarjeta y no se cobra nada.",
    "Los modelos nuevos pueden llegar a algunos usuarios antes que a otros.",
  ],
  links: {
    howPlans: `¿Cómo funcionan los planes de ${brand.name}?`,
    credits: "¿Dónde veo mis créditos?",
  },
  compare: {
    title: "Comparar planes",
    sub: "Todo lo que incluye cada plan, lado a lado",
    free: "Gratis",
    freeSub: "Sin tarjeta, sin cargo",
    perMonth: "{price}/mes",
    billedYearly: "Facturado al año",
    billedMonthly: "Facturado al mes",
    get: "Elegir plan",
    annual: "Anual",
    save: "−{saving}%",
    sections: {
      credits: "Créditos",
      making: "Creación",
      included: "Incluido",
    },
    rows: {
      monthlyCredits: "Créditos por mes",
      monthlyCreditsSub: "Se acreditan al inicio de cada mes",
      yearlyPrice: "Precio por año",
      yearlyPriceSub: "Con facturación anual",
      monthlyPrice: "Precio por mes",
      monthlyPriceSub: "Con facturación mensual",
      concurrency: "Trabajos en paralelo",
      concurrencySub: "En cola o corriendo juntos",
    },
    jobs: "{n} trabajos",
    none: "Ninguno",
    more: "Ver todas las filas",
    less: "Ver menos filas",
  },
  faq: {
    title: "Preguntas frecuentes",
    items: [
      {
        q: "¿Cómo funcionan los créditos?",
        a: "Cada generación tiene un precio en créditos que ves en el botón Generar antes de empezar. Los créditos se descuentan del saldo cuando el trabajo corre. Un trabajo fallido no se cobra.",
      },
      {
        q: "¿Mi plan se renueva solo?",
        a: "Sí. El plan se renueva al final de cada mes o año hasta que lo canceles. Si cancelás, mantenés el plan hasta el final del período que pagaste y después pasás a Gratis.",
      },
      {
        q: "¿Cuándo llegan los créditos del plan?",
        a: "Un plan pago suma sus créditos una vez por mes, al inicio de cada período mensual. Con facturación anual pasa lo mismo: el plan anual se acredita mes a mes.",
      },
      {
        q: "¿Los créditos sin usar vencen?",
        a: "No. Los créditos que no gastaste quedan en tu saldo, incluso si cancelás o cambiás de plan.",
      },
      {
        q: "¿Puedo sumar créditos sin cambiar de plan?",
        a: "Sí. Podés recargar desde Billetera cuando quieras, y los códigos promocionales también suman créditos.",
      },
      {
        q: "¿Puedo cambiar de plan más adelante?",
        a: "Cuando quieras. Un plan más grande o el pase a anual arranca al instante con un período nuevo. Un plan más chico o el pase a mensual arranca cuando termina tu período actual.",
      },
      {
        q: "¿Cuánto ahorro pagando al año?",
        a: "La facturación anual se cobra una vez al año y cuesta menos que doce pagos mensuales. El ahorro de cada plan aparece en su tarjeta.",
      },
      {
        q: "¿Se cobra algo ahora?",
        a: `No. La facturación de ${brand.name} corre en modo demo: no se pide tarjeta y no se cobra nada. Los cambios de plan, recibos y créditos funcionan como funcionarán de verdad.`,
      },
      {
        q: `¿Puedo usar ${brand.name} gratis?`,
        a: "Sí. Las cuentas gratis arrancan con créditos de bienvenida y pueden usar todos los estudios. Los planes pagos suman créditos cada mes y permiten más trabajos en paralelo.",
      },
    ],
  },
  ready: { lead: "¿Listo para arrancar?", cta: "Elegí tu plan" },
  errors: {
    plans: "No se pudieron cargar los planes.",
    retry: "Reintentar",
  },
} as const;

export const enterpriseCopy = {
  eyebrow: "Para equipos",
  title: `${brand.name} para equipos`,
  sub: "Un solo lugar para que todo tu equipo cree imágenes, video y audio con todos los modelos que alojamos, y vea cuánto cuesta antes de que corra cada trabajo.",
  points: [
    {
      title: "Todos los estudios, una cuenta para cada uno",
      body: "Estudios de imagen, video, avatar, voz y música, con la misma lista de modelos y los mismos precios a la vista para todos.",
    },
    {
      title: "Precios antes de tocar Generar",
      body: "Cada trabajo muestra primero su precio en créditos. Nada corre sin un costo conocido.",
    },
    {
      title: "Privado por defecto",
      body: "La biblioteca de cada integrante es privada hasta que decida compartir una pieza.",
    },
    {
      title: "Más trabajos en paralelo",
      body: "Los planes más grandes dejan más trabajos en cola y corriendo juntos, para lotes y video.",
    },
    {
      title: "Hecho a la vista de todos",
      body: `${brand.name} es código abierto. Podés leer cómo funciona y correrlo vos mismo.`,
    },
    {
      title: "Acceso para desarrolladores",
      body: "Usá los mismos modelos desde tus propias herramientas con la API y MCP.",
    },
  ],
  plansCta: "Ver planes",
  apiCta: "Leer la API",
  contactTitle: "Hablar con nosotros",
  contactBody:
    "Las cuentas de equipo con facturación compartida todavía no están abiertas. Mientras tanto, cada persona puede elegir su plan en la página de precios.",
} as const;

/** "{plan}" style fill-ins. */
export function fill(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ""));
}
