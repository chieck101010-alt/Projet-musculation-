"""Classe les shorts d'un fichier de recherche par vues affichees (formats FR et US). Usage : rank.py in.jsonl N -> ids"""
import json, re, sys
def n(s):
    if not s: return 0
    s = s.replace(' ', ' ').replace('\xa0', ' ')
    m = re.search(r'([\d][\d\s.,]*)\s*(k|K|M|Md|B|md)?\b', s)
    if not m: return 0
    num = m.group(1).strip().replace(' ', '')
    unit = m.group(2) or ''
    if unit: num = num.replace(',', '.')
    else: num = num.replace(',', '').replace('.', '')
    try: v = float(num)
    except ValueError: return 0
    return v * {'': 1, 'k': 1e3, 'K': 1e3, 'M': 1e6, 'Md': 1e9, 'md': 1e9, 'B': 1e9}[unit]
rows = [json.loads(l) for l in open(sys.argv[1])]
rows.sort(key=lambda d: -n(d.get('views_txt')))
for d in rows[:int(sys.argv[2])]:
    print(d['id'])
