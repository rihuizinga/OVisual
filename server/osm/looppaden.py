"""Maakt looppaden.json.gz uit een selectie van Overture Maps (theme=transportation/type=segment).

Gebruik: python -I looppaden.py paden.parquet spoornummers.json looppaden.json.gz
De selectie bevat de klassen hieronder, met kolommen class, connectors, level_rules, road_flags en geometry.
Verandert de verdieping halverwege een pad, dan knippen we het daar: anders lijkt een doorgang ineens een lift.
"""
import collections
import gzip
import json
import math
import struct
import sys

import pyarrow.parquet as pq

SOORTEN = ('footway', 'steps', 'pedestrian', 'path')
STRAAL_M = 230
VAK = 0.0022


def lijn(geometrie):
    aantal = struct.unpack('<I', geometrie[5:9])[0]
    return [struct.unpack('<dd', geometrie[9 + 16 * i:25 + 16 * i]) for i in range(aantal)]


def afstanden(punten):
    krimp, uit = math.cos(math.radians(punten[0][1])), [0]
    for (x, y), (p, q) in zip(punten, punten[1:]):
        uit.append(uit[-1] + math.hypot((p - x) * krimp, q - y) * 111320)
    return uit


def verdiepingen(rij, lengte):
    """Aaneengesloten delen [van, tot, verdieping]; None als de kaart niets zegt."""
    regels = [(r['between'] or [0, 1], r['value']) for r in rij['level_rules'] or []]
    if not regels:
        for vlag in rij['road_flags'] or []:
            hoogte = -1 if 'is_tunnel' in vlag['values'] else 1 if 'is_bridge' in vlag['values'] else None
            if hoogte is not None:
                regels.append((vlag['between'] or [0, 1], hoogte))
    grenzen = sorted({0, 1, *(g for tussen, _ in regels for g in tussen)})
    delen = []
    for van, tot in zip(grenzen, grenzen[1:]):
        niveau = next((n for (a, b), n in regels if a <= (van + tot) / 2 <= b), None)
        # Minder dan een meter is afronding.
        if delen and (delen[-1][2] == niveau or (tot - van) * lengte < 1):
            delen[-1][1] = tot
        else:
            delen.append([van, tot, niveau])
    if len(delen) > 1 and (delen[0][1] - delen[0][0]) * lengte < 1:
        delen[1][0] = 0
        delen.pop(0)
    return delen


def knip(punten, langs, van, tot):
    def plek(ver):
        for i in range(1, len(punten)):
            if langs[i] >= ver and langs[i] > langs[i - 1]:
                t = (ver - langs[i - 1]) / (langs[i] - langs[i - 1])
                return tuple(a + (b - a) * t for a, b in zip(punten[i - 1], punten[i]))
        return punten[-1]
    lengte = langs[-1]
    return [plek(van * lengte), *(p for p, m in zip(punten, langs) if van * lengte < m < tot * lengte), plek(tot * lengte)]


def main(bron, nummers, doel):
    haltes = collections.defaultdict(list)
    for soort, _, lat, lng, *_ in json.load(open(nummers)):
        if soort == 'trein':
            haltes[int(lat / VAK), int(lng / (VAK * 1.6))].append((lat, lng))

    def dichtbij(lng, lat):
        i, j = int(lat / VAK), int(lng / (VAK * 1.6))
        return any(math.hypot((lat - a) * 111320, (lng - b) * 68500) < STRAAL_M
                   for di in (-1, 0, 1) for dj in (-1, 0, 1) for a, b in haltes.get((i + di, j + dj), ()))

    knopen, uit = {}, []
    for nummer, rij in enumerate(pq.read_table(bron).to_pylist()):
        if rij['geometry'][0] != 1:
            continue
        punten = [(round(x, 6), round(y, 6)) for x, y in lijn(rij['geometry'])]
        if not any(dichtbij(*p) for p in (punten[0], punten[len(punten) // 2], punten[-1])):
            continue
        langs = afstanden(punten)
        lengte = langs[-1] or 1
        aansluitingen = sorted(((round(c['at'], 3), c['connector_id']) for c in rij['connectors'] or []), key=lambda c: c[0])
        delen = verdiepingen(rij, lengte)
        for i in range(1, len(delen)):
            grens = delen[i][0]
            buur = next((c for c in aansluitingen if abs(c[0] - grens) * lengte < 1), None)
            if not buur:
                buur = (grens, f'knip-{nummer}-{i}')
                aansluitingen.append(buur)
            delen[i][0] = delen[i - 1][1] = buur[0]
        aansluitingen.sort(key=lambda c: c[0])
        for van, tot, niveau in delen:
            if tot <= van:
                continue
            stuk = punten if len(delen) == 1 else knip(punten, langs, van, tot)
            knoop = [[knopen.setdefault(k, len(knopen)), round((t - van) / (tot - van), 3)] for t, k in aansluitingen if van <= t <= tot]
            uit.append([SOORTEN.index(rij['class']), niveau, [round(c, 6) for x, y in stuk for c in (y, x)], knoop])
    with open(doel, 'wb') as bestand:
        bestand.write(gzip.compress(json.dumps(uit, separators=(',', ':')).encode(), 9, mtime=0))
    print(len(uit), 'paden,', len(knopen), 'knopen')


main(*sys.argv[1:])
