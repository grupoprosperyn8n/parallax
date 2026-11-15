import os, re, json

FILES = [
    'src/server/apps/catalog/image.ts',
    'src/server/apps/catalog/video.ts',
    'src/server/apps/catalog/effects.ts',
    'src/server/apps/catalog/soon.ts',
    'src/server/apps/catalog/templates.ts',
    'src/server/cinema/presets.ts',
]
# helpers whose positional args are visible copy: (file, helper, arg indexes 0-based)
POS = {
    'soon': [1, 3, 5],
    'videoEffect': [1, 2],
    'imageEffect': [1, 2],
    'photo': [0, 1],
    'still': [0, 1],
    'text': [1],
    'choice': [1, 2],
    'input': [1],
    'num': [1],
    'colour': [1],
    'p': [1],
    'template': [0],
}
KEYS = ('label', 'name', 'pitch', 'hint', 'placeholder', 'note', 'title')

s_lit = r'(["\'])((?:\\.|(?!\1).)*?)\1'

def split_args(s):
    out, cur, depth, q = [], '', 0, None
    i = 0
    while i < len(s):
        ch = s[i]
        if q:
            cur += ch
            if ch == '\\':
                cur += s[i+1:i+2]; i += 2; continue
            if ch == q: q = None
            i += 1; continue
        if ch in '"\'':
            q = ch; cur += ch; i += 1; continue
        if ch in '[({': depth += 1
        elif ch in '])}': depth -= 1
        if ch == ',' and depth == 0:
            out.append(cur); cur = ''; i += 1; continue
        cur += ch; i += 1
    if cur.strip(): out.append(cur)
    return out

found = {}
for f in FILES:
    txt = open(f, encoding='utf-8').read()
    for helper, idxs in POS.items():
        for m in re.finditer(r'\b' + helper + r'\(', txt):
            start = m.end(); depth = 1; i = start; q = None
            while i < len(txt) and depth:
                ch = txt[i]
                if q:
                    if ch == '\\': i += 2; continue
                    if ch == q: q = None
                elif ch in '"\'':
                    q = ch
                elif ch in '([{': depth += 1
                elif ch in ')]}': depth -= 1
                i += 1
            args = split_args(txt[start:i-1])
            for k in idxs:
                if k >= len(args): continue
                a = args[k].strip()
                if a.startswith('['):
                    # array of option strings / objects
                    inner = a[1:-1]
                    for part in split_args(inner):
                        p = part.strip()
                        mm = re.fullmatch(s_lit, p, re.S)
                        if mm and len(mm.group(2)) > 1:
                            found.setdefault(mm.group(2), f)
                        else:
                            for mm2 in re.finditer(r'\b(?:label|name)\s*:\s*' + s_lit, p):
                                found.setdefault(mm2.group(2), f)
                else:
                    mm = re.fullmatch(s_lit, a, re.S)
                    if mm and len(mm.group(2)) > 1:
                        found.setdefault(mm.group(2), f)
    # key: "..." occurrences
    for m in re.finditer(r'\b(' + '|'.join(KEYS) + r')\s*:\s*' + s_lit, txt):
        if len(m.group(3)) > 1:
            found.setdefault(m.group(3), f)

json.dump(list(found.items()), open('/tmp/vis2.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print('visibles unicos:', len(found))
for i, (s, f) in enumerate(found.items()):
    print(f'{i}|{os.path.basename(f)}|{s}')
