import re, sys

LIT = re.compile(r'"((?:\\.|[^"\\]){2,120})"')

ESWORDS = set("""de la el que los las para con una un por tus es está más sin como al del se su lo te
tu podés querés tenés hacé elegí agregá mirá andá dale vas sos acá ahora también desde hasta entre sobre
cuando donde porque aunque siempre nunca cada todos todas este esta estos estas ese esa otro otra
y o en a no si ya muy bien mal así solo sólo cosa cosas vez veces todo nada algo alguien nadie
hay fue son era ver haz usa usar poner pone sacar sale entra subir bajar nuevo nueva viejo vieja
cada cual quien quienes poco mucho todos mi mis nuestro nuestra gratis listo lista dos tres cuatro
minutos hora horas día días semana mes año años""".split())

BRAND = re.compile(r"^(Parallax|Veo|Gemini|Google|OpenAI|Anthropic|Claude|Sora|Kling|Runway|Luma|Pika|MiniMax|ElevenLabs|Suno|Flux|Imagen|Nano|Banana|Higgsfield|Midjourney|DALL|Stable|Treg|MCP|API|JSON|URL|HTTP|SDK|GPT|LLM|AI|UI|UX|REST|Webhook|Pro|Max|Plus|Free|Studio|Home|Prompt|Seed|Seedance|Hailuo|Wan|Qwen|Ideogram|Recraft|Playground|Luma|Dream|Machine|Hedra|HeyGen|Synthesia|Sora|Veo3)$")

seen = {}
for f in sys.argv[1:]:
    src = open(f, encoding="utf-8").read()
    for m in LIT.finditer(src):
        s = m.group(1)
        if " " not in s and len(s) < 3:
            continue
        if any(c in s for c in "áéíóúñ¿¡"):
            continue
        if not re.fullmatch(r"[A-Za-z0-9 ,'’\-—.:/&()!?%$+*º°]+", s):
            continue
        words = [w.strip("',.:;!?—-").lower() for w in s.split()]
        words = [w for w in words if w]
        if not words:
            continue
        if any(w in ESWORDS for w in words):
            continue
        if BRAND.match(s):
            continue
        seen.setdefault(s, []).append(f.split("/")[-1] + ":" + str(src[: m.start()].count("\n") + 1))

print("CANDIDATOS", len(seen))
for s in sorted(seen, key=str.lower):
    print(f"{s}   [{seen[s][0]}]")
