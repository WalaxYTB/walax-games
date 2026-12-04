# python3 outils/i18n/aligner.py en 3  → montre le paquet 3 du français à côté de la traduction (pour repérer un décalage)
import json, sys, os
ICI = os.path.dirname(os.path.abspath(__file__)); C = json.load(open(os.path.join(ICI, 'corpus.json'))); T = json.load(open(os.path.join(ICI, sys.argv[1] + '.json')))
i = int(sys.argv[2]); fr = C['t'][i*50:i*50+50]; tr = T['t'][i]
for k in range(max(len(fr), len(tr))): print(i*50+k, '|', (fr[k] if k < len(fr) else '-')[:45], '|', (tr[k] if k < len(tr) else '-')[:45])
