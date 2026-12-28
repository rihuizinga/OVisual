"""Zoekt van elk huis van voor 1946 in de binnenstad en in Hof van Delft de gevels aan straat, met de voordeur eerst.

Bronnen, allemaal via PDOK: omtrek, bouwjaar en adres uit de BAG en straten uit onze eigen kaart (BGT), van het Kadaster (CC BY 4.0);
grenzen van de wijken van het CBS (CC BY 4.0); en het Nationaal Wegenbestand van Rijkswaterstaat (CC0), dat van elke straat de naam weet.
Gebruik, met `pip install shapely`:
  node scripts/omgeving/straten.ts /tmp/straten.json
  python3 scripts/omgeving/voorkant.py /tmp/straten.json src/lib/3d/omgeving/bijzonder/binnenstad/voorkant.json \
    src/lib/3d/omgeving/bijzonder/binnenstad/winkels.json
"""
import json
import math
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor

from shapely.geometry import MultiLineString, Point, Polygon, shape
from shapely.ops import nearest_points, unary_union
from shapely.strtree import STRtree

LAT, LNG = 52.0066680908203, 4.35638904571533
METER_PER_GRAAD = 111320
ZUID, WEST, NOORD, OOST = 52.0020, 4.3380, 52.0206, 4.3655
VAKKEN = 10
OUD_TOT = 1946
WIJKEN = {"WK050311", "WK050313"}
# Zo ver ligt een huis met een voortuin hooguit van het midden van zijn eigen straat.
TUIN_M = 28
# Achter deze gebruiksdoelen in de BAG zit meestal een pui met een etalage: winkels, en horeca.
WINKEL = ("winkelfunctie", "bijeenkomstfunctie")
GEEN_STRAAT = {"muur", "kademuur", "waterloop", "trambaan", "niet-bgt"}


def naar_meters(lng, lat):
    return (lng - LNG) * METER_PER_GRAAD * math.cos(math.radians(LAT)), -(lat - LAT) * METER_PER_GRAAD


def vraag(dienst, soort, kader):
    """De bron geeft hooguit duizend dingen per keer, dus we vragen door tot er niets meer komt."""
    dingen, begin = [], 0
    while True:
        adres = (
            f"https://service.pdok.nl/{dienst}?service=WFS&version=2.0.0&request=GetFeature&count=1000&startIndex={begin}"
            f"&typeName={soort}&outputFormat=application/json&srsName=EPSG:4326"
            f"&bbox={','.join(map(str, kader))},urn:ogc:def:crs:EPSG::4326"
        )
        with urllib.request.urlopen(adres, timeout=60) as antwoord:
            deel = json.load(antwoord)["features"]
        dingen, begin = dingen + deel, begin + 1000
        if len(deel) < 1000:
            return dingen


def per_blok(dienst, soort, sleutel):
    """Vraagt het gebied in blokjes op. In één keer laat de bron ongemerkt dingen weg, zoals bij het wegenbestand de Oude Delft."""
    hoog, breed = (NOORD - ZUID) / VAKKEN, (OOST - WEST) / VAKKEN
    kaders = [
        (ZUID + hoog * i, WEST + breed * j, ZUID + hoog * (i + 1), WEST + breed * (j + 1)) for i in range(VAKKEN) for j in range(VAKKEN)
    ]
    with ThreadPoolExecutor(4) as rij:
        delen = rij.map(lambda kader: vraag(dienst, soort, kader), kaders)
        return {ding["properties"][sleutel]: ding for deel in delen for ding in deel}.values()


def haal(soort):
    return per_blok("kadaster/bag/wfs/v2_0", f"bag:{soort}", "identificatie")


def lees_wijken():
    buurten = vraag("cbs/wijkenbuurten/2024/wfs/v1_0", "wijkenbuurten:buurten", (ZUID, WEST, NOORD, OOST))
    return unary_union([shape(b["geometry"]) for b in buurten if b["properties"]["wijkcode"] in WIJKEN])


def lees_namen():
    """Per straatnaam de lijnen waar die straat loopt, in meters."""
    namen = {}
    for weg in per_blok("rws/nationaal-wegenbestand-wegen/wfs/v1_0", "nationaal-wegenbestand-wegen:wegvakken", "wvkId"):
        for lijn in weg["geometry"]["coordinates"]:
            namen.setdefault(weg["properties"]["sttNaam"], []).append([naar_meters(*punt[:2]) for punt in lijn])
    return {naam: MultiLineString(lijnen) for naam, lijnen in namen.items()}


def heel(vlak):
    return vlak if vlak.is_valid else vlak.buffer(0)


def lees_straten(pad):
    with open(pad, encoding="utf8") as bestand:
        delen = [d for d in json.load(bestand) if d.get("soort") not in GEEN_STRAAT and "verharding" in d]
    ringen = [[[naar_meters(lng, lat) for lat, lng in ring] for ring in deel["randen"]] for deel in delen]
    return [heel(Polygon(ring[0], ring[1:])) for ring in ringen]


def zoekt(vlakken, namen=None):
    boom = STRtree(vlakken)
    return lambda x, z, niet=None: any(
        vlakken[i].contains(Point(x, z)) for i in boom.query(Point(x, z)) if namen is None or namen[i] != niet
    )


def ziet_straat(x, z, nx, nz, straat, naam, in_pand):
    """Kijkt deze plek op de gevel uit op de straat van het adres, zonder ander huis ertussen?"""
    if straat is None:
        return False
    ander = nearest_points(Point(x, z), straat)[1]
    dx, dz = ander.x - x, ander.y - z
    ver = math.hypot(dx, dz)
    if ver > TUIN_M or ver < 0.5 or (dx * nx + dz * nz) / ver < 0.7:
        return False
    return not any(in_pand(x + dx * deel, z + dz * deel, naam) for deel in (0.15, 0.35, 0.55, 0.75, 0.95))


def gevels(naam, vlak, in_pand, op_straat, straat):
    """Zijden met straat ervoor en geen ander huis ertegenaan: (eigen straat, breedte, richting), de voordeur eerst."""
    vlak = vlak.simplify(0.35)
    if vlak.geom_type != "Polygon":
        return []
    hoeken, om = list(vlak.exterior.coords), 1 if vlak.exterior.is_ccw else -1
    uit = []
    for (ax, az), (bx, bz) in zip(hoeken, hoeken[1:]):
        lengte = math.hypot(bx - ax, bz - az)
        if lengte < 2:
            continue
        nx, nz = om * (bz - az) / lengte, -om * (bx - ax) / lengte
        plekken = [(i + 0.5) / max(3, int(lengte / 1.5)) for i in range(max(3, int(lengte / 1.5)))]
        vrij, eigen = 0, 0
        for deel in plekken:
            x, z = ax + (bx - ax) * deel, az + (bz - az) * deel
            if in_pand(x + nx * 0.8, z + nz * 0.8, naam):
                continue
            vrij += op_straat(x + nx * 1.2, z + nz * 1.2) or op_straat(x + nx * 2.5, z + nz * 2.5)
            eigen += ziet_straat(x, z, nx, nz, straat, naam, in_pand)
        if max(vrij, eigen) > 0.6 * len(plekken):
            uit.append((eigen > 0.6 * len(plekken), round(lengte, 2), round(math.degrees(math.atan2(nx, nz)))))
    return sorted(uit, reverse=True)


def verschil(a, b):
    return abs((a - b + 180) % 360 - 180)


def zet_deur_vooraan(huizen):
    """Weten we niet welke gevel aan de eigen straat ligt, dan kijkt een hoekhuis dezelfde kant op als de huizen ernaast."""
    zeker = [h for h in huizen if len(h["voor"]) == 1]
    for huis in huizen:
        if len(huis["voor"]) < 2 or huis["voor"][0][0]:
            continue
        buren = sorted(
            (h for h in zeker if h["straat"] == huis["straat"]), key=lambda h: math.dist(h["plek"], huis["plek"]),
        )[:4]
        if buren:
            huis["voor"].sort(key=lambda gevel: sum(min(verschil(gevel[2], b["voor"][0][2]), 60) for b in buren))


def main(straten, uit, winkeluit):
    panden = {p["properties"]["identificatie"]: p for p in haal("pand")}
    vlakken = {
        naam: heel(Polygon([naar_meters(*hoek[:2]) for hoek in pand["geometry"]["coordinates"][0]])) for naam, pand in panden.items()
    }
    in_pand, op_straat = zoekt(list(vlakken.values()), list(vlakken)), zoekt(lees_straten(straten))
    wijken, namen, adressen = lees_wijken(), lees_namen(), {}
    winkels = set()
    for plek in haal("verblijfsobject"):
        eigen = plek["properties"]
        if any(doel in (eigen.get("gebruiksdoel") or "") for doel in WINKEL):
            winkels.add(eigen["pandidentificatie"])
        adressen.setdefault(eigen["pandidentificatie"], []).append((eigen["openbare_ruimte"], eigen["huisnummer"]))
    huizen = []
    for naam, adres in adressen.items():
        if naam not in panden or panden[naam]["properties"]["bouwjaar"] >= OUD_TOT:
            continue
        if not wijken.contains(shape(panden[naam]["geometry"]).representative_point()):
            continue
        van = [straat for straat, _ in adres]
        straat, midden = max(sorted(set(van)), key=van.count), vlakken[naam].centroid
        voor = gevels(naam, vlakken[naam], in_pand, op_straat, namen.get(straat))
        if voor:
            huizen.append({"naam": naam, "voor": voor, "straat": straat, "plek": (midden.x, midden.y)})
    zet_deur_vooraan(huizen)
    groepen = {}
    for huis in huizen:
        richtingen = [richting for _, _, richting in huis["voor"]]
        los = [r for i, r in enumerate(richtingen) if all(verschil(r, eerder) > 30 for eerder in richtingen[:i])]
        groepen.setdefault(",".join(map(str, los)), []).append(int(huis["naam"][5:]))
    regels = [f'  "{richting}": {json.dumps(sorted(groep), separators=(",", ":"))}' for richting, groep in sorted(groepen.items())]
    with open(uit, "w", encoding="utf8") as bestand:
        bestand.write("{\n" + ",\n".join(regels) + "\n}\n")
    met_pui = sorted(int(huis["naam"][5:]) for huis in huizen if huis["naam"] in winkels)
    with open(winkeluit, "w", encoding="utf8") as bestand:
        bestand.write(json.dumps(met_pui, separators=(",", ":")) + "\n")
    print(f"{len(huizen)} huizen, {len(met_pui)} met een winkel of horeca, waarvan {sum(len(h['voor']) > 1 for h in huizen)} met meer dan een gevel aan straat")


if __name__ == "__main__":
    main(*sys.argv[1:])
