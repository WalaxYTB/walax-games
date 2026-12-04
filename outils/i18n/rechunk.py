# Remet les paquets de 50 à plat puis les redécoupe (après une correction) ; option : insérer « texte » à l'index i
import json, sys, os
ICI = os.path.dirname(os.path.abspath(__file__)); p = os.path.join(ICI, sys.argv[1] + '.json'); T = json.load(open(p, encoding='utf-8'))
F = [x for c in T['t'] for x in c]
for arg in sys.argv[2:]:
    i, txt = arg.split('=', 1); F.insert(int(i), txt)
T['t'] = [F[i:i + 50] for i in range(0, len(F), 50)]
s = json.dumps(T, ensure_ascii=False)
s = s.replace('"t": [[', '"t": [\n[').replace('], [', '],\n[').replace('"h":', '\n"h":').replace('"p":', '\n"p":').replace('"b":', '\n"b":').replace('"m":', '\n"m":')
open(p, 'w', encoding='utf-8').write(s); print(len(F))
