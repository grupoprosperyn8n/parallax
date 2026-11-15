import io, os, sys

E = []


def rep(path, old, new, count=None, expect=None):
    with io.open(path, encoding="utf-8") as f:
        src = f.read()
    n = src.count(old)
    if expect is not None and n != expect:
        E.append(f"{path}: esperaba {expect} de {old!r}, hay {n}")
        return
    if n == 0:
        E.append(f"{path}: no encontré {old!r}")
        return
    src = src.replace(old, new)
    with io.open(path, "w", encoding="utf-8") as f:
        f.write(src)
    print(f"ok {path}: {n}x {old[:40]!r}")


# --- categorías de Remix (son visibles como chips) ---
rep(
    "src/content/remix.ts",
    'export const remixCategories = ["All", "Everyday", "Playful", "Animals", "Music", "Travel", "Sport"] as const;',
    'export const remixCategories = ["Todos", "Cotidiano", "Juguetón", "Animales", "Música", "Viaje", "Deporte"] as const;',
    expect=1,
)
rep("src/content/remix.ts", 'category: "Everyday"', 'category: "Cotidiano"', expect=2)
rep("src/content/remix.ts", 'category: "Sport"', 'category: "Deporte"', expect=2)
rep("src/content/remix.ts", 'category: "Playful"', 'category: "Juguetón"', expect=2)
rep("src/content/remix.ts", 'category: "Animals"', 'category: "Animales"', expect=2)
rep("src/content/remix.ts", 'category: "Music"', 'category: "Música"', expect=2)
rep("src/content/remix.ts", 'category: "Travel"', 'category: "Viaje"', expect=2)
rep("src/content/remix.ts", 'Exclude<RemixCategory, "All">', 'Exclude<RemixCategory, "Todos">', expect=1)

rep("src/components/remix/remix-examples.tsx", 'useState<RemixCategory>("All")', 'useState<RemixCategory>("Todos")', expect=1)
rep("src/components/remix/remix-examples.tsx", 'category === "All"', 'category === "Todos"', expect=1)

# --- etiquetas de ranking ---
rep("src/content/home.ts", '{ id: "top", label: "Top" }', '{ id: "top", label: "Destacados" }', expect=1)
rep("src/content/community.ts", '{ id: "top", label: "Top" }', '{ id: "top", label: "Destacados" }', expect=1)
rep("src/content/home.ts", 'tag: { label: "Top", tone: "brand" }', 'tag: { label: "Destacados", tone: "brand" }', expect=1)
rep("src/content/site.ts", 'tag: { label: "Top", tone: "brand" }', 'tag: { label: "Destacados", tone: "brand" }', expect=1)

# --- On/Off visibles ---
rep("src/components/video/video-form.tsx", '{on ? "On" : "Off"}', '{on ? "Sí" : "No"}', expect=1)
rep(
    "src/components/video/video-form.tsx",
    'return v === true ? "On" : "Off";',
    'return v === true ? "Sí" : "No";',
    expect=1,
)
rep("src/components/video/video-form.tsx", '? "Soon"', '? "Pronto"', expect=1)
rep("src/components/video/video-form.tsx", '? "Offline"', '? "Sin conexión"', expect=1)
rep("src/components/video/video-form.tsx", ': "Open"', ': "Disponible"', expect=1)
rep("src/components/video/detail.tsx", '? "On"\n          : "Off"', '? "Sí"\n          : "No"', expect=1)
rep("src/components/community/post-view.tsx", 'v ? "On" : "Off"', 'v ? "Sí" : "No"', expect=1)
rep("src/components/image/viewer.tsx", 'raw ? "On" : "Off"', 'raw ? "Sí" : "No"', expect=1)

# --- aria-labels y botones sueltos ---
rep("src/components/remix/remix-form.tsx", 'aria-label="Dismiss"', 'aria-label="Cerrar"', expect=1)
rep("src/components/super/composer.tsx", 'aria-label="Dismiss"', 'aria-label="Cerrar"', expect=1)
rep("src/components/home/explore-feed.tsx", 'aria-label="Dismiss"', 'aria-label="Cerrar"', expect=1)
rep("src/components/studio/composer.tsx", 'aria-label="Dismiss"', 'aria-label="Cerrar"', expect=1)
rep("src/components/entry/login-dialog.tsx", 'aria-label="Close"', 'aria-label="Cerrar"', expect=1)
rep("src/components/shell/compact-nav.tsx", 'aria-label="Search"', 'aria-label="Buscar"', expect=1)
rep("src/components/mcp/dev-parts.tsx", 'aria-label="Loading"', 'aria-label="Cargando"', expect=1)
rep("src/components/mcp/dev-parts.tsx", 'retryLabel = "Try again"', 'retryLabel = "Probar de nuevo"', expect=1)
rep("src/components/mcp/copy.tsx", 'label = "Copy"', 'label = "Copiar"', expect=1)

print("\nERRORES:", len(E))
for e in E:
    print(" -", e)
sys.exit(1 if E else 0)
