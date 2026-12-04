# Vérifie l'alignement d'une langue (à plat) à quelques points de repère, puis redécoupe et construit
import json, sys, os, subprocess
ICI = os.path.dirname(os.path.abspath(__file__)); lg = sys.argv[1]
subprocess.run([sys.executable, os.path.join(ICI, 'rechunk.py'), lg], check=True)
C = json.load(open(os.path.join(ICI, 'corpus.json')))['t']; T = json.load(open(os.path.join(ICI, lg + '.json')))
F = [x for p in T['t'] for x in p]
for i in (49, 99, 149, 196, 250, 300, 349, 399, 437, 452, 500, 549, 599, 650, len(C) - 1): print(i, C[i][:28], '|', F[i][:34] if i < len(F) else '—')
