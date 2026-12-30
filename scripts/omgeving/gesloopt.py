"""Zoekt gebouwen in Delft die nog in het 3D-model van het Kadaster staan, maar niet meer in het gebouwenregister (BAG).

Eerst `gebouwenlijst.mjs.txt` draaien (als .mjs, vanuit de hoofdmap), dan: python3 scripts/omgeving/gesloopt.py <map met drie.json>
Schrijft src/lib/3d/omgeving/bijzonder/gesloopt.json. Staat er op dezelfde plek een ander pand, dan is het gebouw alleen
hernummerd: dat blijft gewoon staan.
"""
import json, math, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

STATION = json.load(open('src/services/omgeving/kaarten/DT.json'))['plattegrond']['station']
LAT, LNG = STATION['lat'], STATION['lng']
PER_LNG, PER_LAT = 111320 * math.cos(math.radians(LAT)), 111320
# Het 3D-model is in echte meters, de kaart niet helemaal: zie `kaartschaal` in src/lib/3d/spoor/wereld.ts.
SCHAAL_X, SCHAAL_Z = 0.99792, 1.00053
GEBIED, VAK, RASTER, OVER = (-2480, -2890, 3540, 4490), 343, 6, 9
BRON = 'https://service.pdok.nl/lv/bag/wfs/v2_0?'


def haal(vak):
    x, z = vak
    kader = [LAT - (z + VAK) / PER_LAT, LNG + x / PER_LNG, LAT - z / PER_LAT, LNG + (x + VAK) / PER_LNG]
    uit, begin = [], 0
    while True:
        vraag = {'service': 'WFS', 'version': '2.0.0', 'request': 'GetFeature', 'typeNames': 'bag:pand', 'count': 1000,
                 'outputFormat': 'application/json', 'srsName': 'EPSG:4326', 'startIndex': begin,
                 'bbox': ','.join(map(str, kader)) + ',urn:ogc:def:crs:EPSG::4326'}
        for poging in range(5):
            try:
                deel = json.load(urllib.request.urlopen(BRON + urllib.parse.urlencode(vraag), timeout=30))['features']
                break
            except OSError:
                if poging == 4:
                    raise
                time.sleep(1 + poging)
        uit += deel
        begin += 1000
        if len(deel) < 1000:
            return uit


def ligt_in(ring, x, z):
    binnen = False
    for (ax, az), (bx, bz) in zip(ring, ring[1:] + ring[:1]):
        if (az > z) != (bz > z) and x < (bx - ax) * (z - az) / (bz - az) + ax:
            binnen = not binnen
    return binnen


west, noord, oost, zuid = GEBIED
vakken = [(x, z) for x in range(west, oost, VAK) for z in range(noord, zuid, VAK)]
with ThreadPoolExecutor(4) as ploeg:
    panden = {p['properties']['identificatie']: p for deel in ploeg.map(haal, vakken) for p in deel}
ringen = []
for pand in panden.values():
    if pand['properties']['status'] == 'Bouwvergunning verleend':
        continue
    vorm = pand['geometry']
    for vlak in [vorm['coordinates']] if vorm['type'] == 'Polygon' else vorm['coordinates']:
        ring = [((lng - LNG) * PER_LNG, (LAT - lat) * PER_LAT) for lng, lat, *_ in vlak[0]]
        xs, zs = [p[0] for p in ring], [p[1] for p in ring]
        ringen.append((min(xs), min(zs), max(xs), max(zs), ring))

gesloopt = []
for nummer, (x1, z1, x2, z2) in json.load(open(sys.argv[1] + '/drie.json')).items():
    x1, x2, z1, z2 = x1 * SCHAAL_X, x2 * SCHAAL_X, z1 * SCHAAL_Z, z2 * SCHAAL_Z
    # Van de buurgemeenten hebben we het register maar deels.
    if nummer in panden or not nummer.startswith('0503'):
        continue
    buren = [r[4] for r in ringen if r[0] < x2 and r[2] > x1 and r[1] < z2 and r[3] > z1]
    punten = [(x1 + (x2 - x1) * (i + .5) / RASTER, z1 + (z2 - z1) * (j + .5) / RASTER) for i in range(RASTER) for j in range(RASTER)]
    if sum(any(ligt_in(r, *p) for r in buren) for p in punten) <= OVER:
        gesloopt.append(nummer)
json.dump(sorted(gesloopt), open('src/lib/3d/omgeving/bijzonder/gesloopt.json', 'w'), indent=0)
print(len(gesloopt), 'gebouwen bestaan niet meer')
