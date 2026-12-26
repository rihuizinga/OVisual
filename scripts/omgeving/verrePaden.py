"""Zet de looppaden van een centrum bij het bestand dat verreSpullen.ts maakte.

Gebruik: python -I verrePaden.py paden.parquet src/services/omgeving/centrum/DT.json
Haal paden.parquet op met leesOverture.py (theme=transportation/type=segment, kolommen class,level_rules,road_flags,geometry),
met de grenzen van het centrum in plaats van heel Nederland. Alleen paden op straat: trappen en tunnels hebben een hoogte nodig.
"""
import json
import struct
import sys

import pyarrow.parquet as pq

SOORTEN = ('footway', 'pedestrian', 'path')


def is_op_straat(rij):
    if any(r['value'] < 0 for r in rij['level_rules'] or []):
        return False
    return not any('is_tunnel' in vlag['values'] or 'is_indoor' in vlag['values'] for vlag in rij['road_flags'] or [])


def main(bron, doel):
    paden = []
    for rij in pq.read_table(bron).to_pylist():
        wkb = rij['geometry']
        if rij['class'] not in SOORTEN or wkb[0] != 1 or not is_op_straat(rij):
            continue
        aantal = struct.unpack('<I', wkb[5:9])[0]
        punten = [struct.unpack('<dd', wkb[9 + 16 * i:25 + 16 * i]) for i in range(aantal)]
        paden.append({'soort': 'pad', 'punten': [[round(lat, 6), round(lng, 6), 0] for lng, lat in punten]})
    with open(doel) as bestand:
        inhoud = json.load(bestand)
    inhoud['bron'] = 'Kaart: BGT, Kadaster via PDOK, CC BY 4.0. Paden: OpenStreetMap via Overture, ODbL.'
    inhoud['paden'] = paden
    with open(doel, 'w') as bestand:
        bestand.write(json.dumps(inhoud, separators=(',', ':'), ensure_ascii=False) + '\n')
    print(len(paden), 'paden')


main(*sys.argv[1:])
