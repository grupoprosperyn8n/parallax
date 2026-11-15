import re, glob, sys

LIT = re.compile(r'"((?:\\.|[^"\\]){4,400})"')

EN = set("""the your you with from this that and for are is not will can to of in on we it be at or as if do does have has
by their our my me its what who how when where which was were been make makes made keep keeps add adds choose pick
start starts stop stops take takes give gives show shows every each any all some more most less than then there here
before after while during without into over under about between both other another same different new old good best
ready done again back next first last only just also very too much many few own see look want need use used using""".split())
ES = set("""de la el que los las para con una un por tus es está más sin como al del se su lo te tu
podés querés tenés hacé elegí agregá mirá andá dale vas sos acá ahora también desde hasta entre sobre
cuando donde porque aunque siempre nunca cada todos todas este esta estos estas ese esa otro otra""".split())


def score(s):
    w = re.findall(r"[a-záéíóúñ']+", s.lower())
    en = sum(1 for x in w if x in EN)
    es = sum(1 for x in w if x in ES)
    return en, es


def has_es_accent(s):
    return any(c in s for c in "áéíóúñ¿¡")


total = 0
for f in sys.argv[1:]:
    if "*" in f:
        continue
    src = open(f, encoding="utf-8").read()
    hits = []
    for m in LIT.finditer(src):
        body = m.group(1)
        if " " not in body and len(body) < 12:
            continue
        en, es = score(body)
        if (en >= 2 and en > es) or (en >= 1 and es == 0 and not has_es_accent(body) and len(body.split()) >= 3):
            hits.append(body)
    total += len(hits)
    print(f"{len(hits):5d}  {f}")
print("TOTAL", total)
