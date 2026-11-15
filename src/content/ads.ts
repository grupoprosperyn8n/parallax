/**
 * Every word on the Ads Studio page (/ads). The layout comes from the design; the words are ours.
 */

export const ads = {
  title: "Estudio de avisos",
  headline: { lit: "Escribí un guion, elegí un estilo", plain: "y hacemos el aviso" },
  placeholder: 'Escribí un guion o describí tu aviso, por ejemplo: "un spot de 15 s donde un corredor somnoliento descubre nuestro café"…',
  copyNote: "Guion inicial a partir de los datos de tu producto. Editalo antes de publicar.",

  sidebar: {
    home: "Inicio",
    allMedia: "Todo el material",
    assets: "Recursos",
    brands: "Marcas",
    products: "Productos",
    avatars: "Avatares",
    ads: "Avisos",
    drafts: "Borradores",
    noAds: "Todavía no hay avisos",
    noDrafts: "Todavía no hay borradores",
    collapse: "Ocultar la barra lateral",
    expand: "Mostrar la barra lateral",
    open: "Abrir la lista de avisos",
    sortNewest: "Más recientes primero",
    sortName: "Por nombre",
    newAd: "Aviso nuevo",
    guest: "Estás trabajando como invitado. Creá una cuenta para guardar tus avisos.",
    signedOut: "Tus avisos y borradores aparecen acá cuando hagas uno.",
    createAccount: "Crear cuenta",
    rename: "Renombrar",
    duplicate: "Duplicar",
    delete: "Eliminar",
    openAd: "Abrir",
    loadError: "No se pudieron cargar tus avisos.",
    retry: "Probar de nuevo",
  },

  chips: {
    add: "Más",
    style: "Estilo",
    product: "Producto",
    avatar: "Avatar",
    variations: (n: number) => `×${n}`,
    variationsLabel: "Versiones de cada estilo",
    draftScript: "Escribir un guion inicial",
    generate: "Hacer el aviso",
    styles: (n: number) => `${n} estilos`,
  },

  pickers: {
    styleTitle: "Elegí estilos",
    styleHint: "Elegí uno o varios. Cada estilo hace su propio aviso.",
    offline: "Sin conexión",
    productTitle: "Tus productos",
    noProducts: "Todavía no hay productos. Agregá uno con un nombre y unas fotos.",
    newProduct: "Producto nuevo",
    avatarTitle: "Presentador",
    avatarHint: "Una foto clara de una sola persona. La usan los estilos con voz.",
    noAvatars: "Todavía no hay fotos. Subí una para usarla como presentador.",
    upload: "Subir una foto",
    uploading: "Subiendo…",
    none: "Ninguno",
    perAd: "por aviso",
    loading: "Cargando…",
  },

  product: {
    title: "Producto nuevo",
    editTitle: "Editar producto",
    name: "Nombre",
    namePlaceholder: "Vela Ember",
    description: "Qué es",
    descriptionPlaceholder: "Una vela de soja que huele a fogón de campaña",
    benefits: "Beneficios principales, uno por línea",
    benefitsPlaceholder: "Arde durante 60 horas\nCera de soja limpia",
    audience: "Para quién es",
    price: "Precio",
    link: "Enlace",
    brand: "Marca",
    noBrand: "Sin marca",
    pictures: "Imágenes",
    addPictures: "Agregar imágenes",
    save: "Guardar producto",
    saving: "Guardando…",
  },

  brand: {
    title: "Marcas",
    hint: "Una marca define el tono y las palabras que usan tus avisos.",
    name: "Nombre de la marca",
    tone: "Tono de voz",
    tonePlaceholder: "Cálido y juguetón",
    use: "Palabras para usar, separadas por comas",
    avoid: "Palabras para evitar, separadas por comas",
    add: "Agregar marca",
    empty: "Todavía no hay marcas.",
  },

  productsDialog: { title: "Productos", hint: "Lo que anunciás. Las imágenes guían cada aviso." },
  avatarsDialog: { title: "Avatares", hint: "Fotos de personas que pueden presentar tus avisos." },

  player: {
    idle: "Tu aviso se reproduce acá",
    idleHint: "Elegí un producto y un estilo, después presioná el botón lima.",
    previous: "Aviso anterior",
    next: "Aviso siguiente",
    off: "Limpiar la pantalla",
    mute: "Silenciar",
    unmute: "Activar sonido",
    inLine: "En cola",
    making: "Haciendo tu aviso",
    failed: "Este no salió bien.",
    refunded: "Los créditos volvieron a tu saldo.",
    of: (i: number, n: number) => `${i} de ${n}`,
    badge: "Estudio de avisos",
    win: "Marcar como ganador",
    unwin: "Ya no es ganador",
  },

  actions: {
    variation: "Hacer una variante",
    download: "Descargar",
    howItWorks: "Cómo funciona",
    draftScript: "Escribir un guion",
  },

  how: {
    title: "Cómo funciona",
    steps: [
      { title: "Agregá un producto", body: "Ponele un nombre, una línea sobre qué es y unas fotos. Las imágenes guían cada aviso." },
      { title: "Elegí un estilo", body: "Cada estilo es una receta fija: una toma principal, un clip corto, un presentador que habla o un spot de voz. El precio se sabe antes de empezar." },
      { title: "Escribí el guion", body: "Poné tus propias palabras, o dejá que escribamos un guion inicial con los datos de tu producto. Los estilos con voz lo leen en voz alta." },
      { title: "Hacelo", body: "Presioná el botón lima. Tus avisos aparecen en pantalla a medida que terminan. Hacé una variante de los que te gusten." },
    ],
  },

  trending: { title: "Partí de un estilo", choose: "Usar este estilo", loadError: "No se pudieron cargar los estilos." },

  /** Starter words for a style chosen from the tiles, when the script box is empty. */
  starter: {
    spoken: "Abrí con el producto en la mano de alguien. Le cuenta a un amigo por qué le cambió la semana y después lo muestra en uso. Cerrá con el nombre y una razón para probarlo.",
    video: "Un clip corto del producto con su mejor luz. Acercamiento lento, un momento de uso y cierre con el producto solo.",
    image: "El producto solo, luz limpia, espacio para un titular.",
  },

  errors: {
    needProduct: "Elegí un producto primero.",
    needStyle: "Elegí un estilo primero.",
    needPresenter: "Este estilo necesita una foto de presentador. Elegí una en Avatar.",
  },

  untitled: "Aviso sin título",
  status: { draft: "Borrador", running: "Haciéndose", done: "Listo" },
};
