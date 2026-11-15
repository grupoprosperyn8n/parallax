import io, glob, sys

MAP = [
    # compact-nav (barra de visitante)
    ('aria-label="Language"', 'aria-label="Idioma"', 2),
    ("<MenuLabel>Language</MenuLabel>", "<MenuLabel>Idioma</MenuLabel>", 1),
    ("<MenuItem selected>English</MenuItem>", "<MenuItem selected>Español</MenuItem>", 1),
    ("More languages are on the way.", "Más idiomas en camino.", 1),
    ('/** The app is in English only for now, and says so. */', "/** La app está en español; el selector avisa que faltan más idiomas. */", 1),
    ('<PlansLink label="Pricing" />', '<PlansLink label="Precios" />', 1),
    ('<PlansLink label="Upgrade" />', '<PlansLink label="Mejorar plan" />', 1),
    ('aria-label="Library"', 'aria-label="Biblioteca"', 1),
    ("          Login\n", "          Ingresar\n", 1),
    ("            Get started\n", "            Comenzar\n", 1),
    # botones/pills sueltos
    ('<Pill tone="muted">Off</Pill>', '<Pill tone="muted">Inactivo</Pill>', 1),
    ("<MenuLabel>Upload to</MenuLabel>", "<MenuLabel>Subir a</MenuLabel>", 1),
    ("<MenuLabel>From your library</MenuLabel>", "<MenuLabel>Desde tu biblioteca</MenuLabel>", 1),
    ("<MenuLabel>More settings</MenuLabel>", "<MenuLabel>Más ajustes</MenuLabel>", 1),
    ('<span className="sr-only">Was </span>', '<span className="sr-only">Antes </span>', 1),
    # aria-labels y spinners
    ('aria-label="Main"', 'aria-label="Principal"', 2),
    ('aria-label="Footer"', 'aria-label="Pie de página"', 1),
    ('aria-label="Offer"', 'aria-label="Oferta"', 1),
    ('aria-label="Launch offer"', 'aria-label="Oferta de lanzamiento"', 1),
    ('aria-label="Close this offer"', 'aria-label="Cerrar esta oferta"', 1),
    ('aria-label="Clear search"', 'aria-label="Borrar búsqueda"', 1),
    ('aria-label="Filter tools"', 'aria-label="Filtrar herramientas"', 1),
    ('aria-label="Gallery view"', 'aria-label="Vista de galería"', 1),
    ('aria-label="Gallery"', 'aria-label="Galería"', 1),
    ('aria-label="Remix settings"', 'aria-label="Ajustes de remix"', 1),
    ('aria-label="Categories"', 'aria-label="Categorías"', 1),
    ('aria-label="Sample directions"', 'aria-label="Indicaciones de ejemplo"', 1),
    ('aria-label="Favourite"', 'aria-label="Favorito"', 1),
    ('aria-label="Progress"', 'aria-label="Progreso"', 1),
    ('aria-label="Remove this failed remix"', 'aria-label="Quitar este remix fallido"', 1),
    ('aria-label="Plan audience"', 'aria-label="Público del plan"', 1),
    ('aria-label="Plan help"', 'aria-label="Ayuda de planes"', 1),
    ('aria-label="Billing period"', 'aria-label="Período de facturación"', 1),
    ('aria-label="Bill yearly"', 'aria-label="Facturar por año"', 1),
    ('aria-label="Annual billing"', 'aria-label="Facturación anual"', 1),
    ('<Spinner label="Sending" />', '<Spinner label="Enviando" />', 1),
    ('<Spinner label="Deleting" />', '<Spinner label="Eliminando" />', 1),
    ('<Spinner label="Confirming" />', '<Spinner label="Confirmando" />', 1),
]

# "Cancel" como texto JSX suelto
CANCEL = [("src/components/remix/remix-history.tsx", 1), ("src/components/mcp/dev-parts.tsx", 1)]

errs = []
for old, new, expect in MAP:
    hits = 0
    for f in glob.glob("src/**/*.tsx", recursive=True) + glob.glob("src/**/*.ts", recursive=True):
        src = io.open(f, encoding="utf-8").read()
        n = src.count(old)
        if not n:
            continue
        io.open(f, "w", encoding="utf-8").write(src.replace(old, new))
        hits += n
        print(f"ok {f}: {n}x {old[:45]!r}")
    if hits != expect:
        errs.append(f"{old!r}: {hits} (esperaba {expect})")

for f, expect in CANCEL:
    src = io.open(f, encoding="utf-8").read()
    n = src.count("Cancel")
    if n != expect:
        errs.append(f"{f} Cancel: {n} (esperaba {expect})")
        continue
    io.open(f, "w", encoding="utf-8").write(src.replace("Cancel", "Cancelar"))
    print(f"ok {f}: Cancel->Cancelar")

print("\nERRORES:", errs)
sys.exit(1 if errs else 0)
