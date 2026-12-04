# Fabrique site/portail/i18n/<langue>.js à partir de corpus.json (français) et <langue>.json (traductions dans le même ordre).
# Dans <langue>.json : "t" est une liste de paquets de 50 (pour repérer vite un décalage), les autres sections des listes simples.
import json, os, sys, re
ICI = os.path.dirname(os.path.abspath(__file__)); SORTIE = os.path.join(ICI, '..', '..', 'site', 'portail', 'i18n')
C = json.load(open(os.path.join(ICI, 'corpus.json'), encoding='utf-8'))
os.makedirs(SORTIE, exist_ok=True); ok = True
for f in sorted(os.listdir(ICI)):
    if not f.endswith('.json') or f == 'corpus.json': continue
    lg = f[:-5]; T = json.load(open(os.path.join(ICI, f), encoding='utf-8'))
    tt = T['t']; erreurs = []
    for i, paquet in enumerate(tt):
        att = min(50, len(C['t']) - i * 50)
        if len(paquet) != att: erreurs.append(f"t paquet {i} ({i*50}-{i*50+att-1}) : {len(paquet)} au lieu de {att}")
    flat = [x for p in tt for x in p]
    if len(flat) != len(C['t']): erreurs.append(f"t : {len(flat)} au lieu de {len(C['t'])}")
    for k in ['h', 'p', 'b', 'm']:
        if len(T.get(k, [])) != len(C[k]): erreurs.append(f"{k} : {len(T.get(k, []))} au lieu de {len(C[k])}")
    for fr, tr in zip(C['p'], T.get('p', [])):
        if sorted(re.findall(r'\{\w\}', fr)) != sorted(re.findall(r'\{\w\}', tr)): erreurs.append(f"motif « {fr} » → « {tr} » : variables différentes")
    if erreurs: ok = False; print(lg, 'ERREURS :\n  ' + '\n  '.join(erreurs[:12])); continue
    d = {'ordre': T.get('ordre', 'ab'), 't': dict(zip(C['t'] + C['b'], flat + T['b'])), 'h': dict(zip(C['h'], T['h'])), 'p': list(zip(C['p'], T['p'])), 'm': dict(zip(C['m'], T['m']))}
    open(os.path.join(SORTIE, lg + '.js'), 'w', encoding='utf-8').write('/* généré par outils/i18n/construire.py — ne pas modifier à la main */\nWalaxI18n.charger(' + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ');\n')
    print(lg, 'ok', len(d['t']) + len(d['h']) + len(d['p']) + len(d['m']), 'entrées')
sys.exit(0 if ok else 1)
