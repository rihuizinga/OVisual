"""Zoekt van elk oud huis in de binnenstad van Delft de gevels aan straat, met de voordeur eerst.

Bronnen: omtrek, bouwjaar en adres uit de BAG, straten uit onze eigen kaart (BGT), allebei Kadaster via PDOK (CC BY 4.0).
Gebruik, met `pip install shapely`:
  node scripts/omgeving/straten.ts /tmp/straten.json
  python3 scripts/omgeving/voorkant.py /tmp/straten.json src/lib/3d/omgeving/bijzonder/binnenstad/voorkant.json
"""
import json
import math
import sys
import urllib.request

from shapely.geometry import Point, Polygon
from shapely.strtree import STRtree

LAT, LNG = 52.0066680908203, 4.35638904571533
METER_PER_GRAAD = 111320
BREEDTES = [52.0070, 52.0092, 52.0114, 52.0136, 52.0158]
LENGTES = [4.3520, 4.3570, 4.3600, 4.3630]
OUD_TOT = 1920
GEEN_STRAAT = {"muur", "kademuur", "waterloop", "trambaan", "niet-bgt"}


def naar_meters(lng, lat):
    return (lng - LNG) * METER_PER_GRAAD * math.cos(math.radians(LAT)), -(lat - LAT) * METER_PER_GRAAD


def haal(soort):
    """De bron geeft hooguit duizend dingen per keer, dus we vragen per blok."""
    alles = {}
    for zuid, noord in zip(BREEDTES, BREEDTES[1:]):
        for west, oost in zip(LENGTES, LENGTES[1:]):
            adres = (
                "https://service.pdok.nl/kadaster/bag/wfs/v2_0?service=WFS&version=2.0.0&request=GetFeature&count=1000"
                f"&typeName=bag:{soort}&outputFormat=application/json&srsName=EPSG:4326"
                f"&bbox={zuid},{west},{noord},{oost},urn:ogc:def:crs:EPSG::4326"
            )
            with urllib.request.urlopen(adres, timeout=60) as antwoord:
                for ding in json.load(antwoord)["features"]:
                    alles[ding["properties"]["identificatie"]] = ding
    return alles.values()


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


def gevels(naam, vlak, in_pand, op_straat):
    """Zijden met straat ervoor en geen ander huis ertegenaan: [breedte, richting], de breedste eerst."""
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
        vrij = 0
        for deel in plekken:
            x, z = ax + (bx - ax) * deel, az + (bz - az) * deel
            if in_pand(x + nx * 0.8, z + nz * 0.8, naam):
                continue
            vrij += op_straat(x + nx * 1.2, z + nz * 1.2) or op_straat(x + nx * 2.5, z + nz * 2.5)
        if vrij > 0.6 * len(plekken):
            uit.append((round(lengte, 2), round(math.degrees(math.atan2(nx, nz)))))
    return sorted(uit, reverse=True)


def verschil(a, b):
    return abs((a - b + 180) % 360 - 180)


def zet_deur_vooraan(huizen):
    """Een hoekhuis heeft zijn deur aan de straat van zijn adres: dezelfde kant op als de huizen ernaast in die straat."""
    zeker = [h for h in huizen if len(h["voor"]) == 1]
    for huis in huizen:
        buren = sorted(
            (h for h in zeker if h["straat"] == huis["straat"] and h is not huis),
            key=lambda h: math.dist(h["plek"], huis["plek"]),
        )[:4]
        if len(huis["voor"]) < 2 or not buren:
            continue
        huis["voor"].sort(key=lambda gevel: sum(min(verschil(gevel[1], b["voor"][0][1]), 60) for b in buren))


def main(straten, uit):
    panden = {p["properties"]["identificatie"]: p for p in haal("pand")}
    vlakken = {
        naam: heel(Polygon([naar_meters(*hoek[:2]) for hoek in pand["geometry"]["coordinates"][0]])) for naam, pand in panden.items()
    }
    in_pand, op_straat = zoekt(list(vlakken.values()), list(vlakken)), zoekt(lees_straten(straten))
    adressen = {}
    for plek in haal("verblijfsobject"):
        eigen = plek["properties"]
        adressen.setdefault(eigen["pandidentificatie"], []).append((eigen["openbare_ruimte"], eigen["huisnummer"]))
    huizen = []
    for naam, adres in adressen.items():
        if naam not in panden or panden[naam]["properties"]["bouwjaar"] >= OUD_TOT:
            continue
        voor = gevels(naam, vlakken[naam], in_pand, op_straat)
        namen = [straat for straat, _ in adres]
        straat, midden = max(sorted(set(namen)), key=namen.count), vlakken[naam].centroid
        if voor:
            huizen.append({"naam": naam, "voor": voor, "straat": straat, "plek": (midden.x, midden.y)})
    zet_deur_vooraan(huizen)
    groepen = {}
    for huis in huizen:
        richtingen = [richting for _, richting in huis["voor"]]
        los = [r for i, r in enumerate(richtingen) if all(verschil(r, eerder) > 30 for eerder in richtingen[:i])]
        groepen.setdefault(",".join(map(str, los)), []).append(int(huis["naam"][5:]))
    regels = [f'  "{richting}": {json.dumps(sorted(groep), separators=(",", ":"))}' for richting, groep in sorted(groepen.items())]
    with open(uit, "w", encoding="utf8") as bestand:
        bestand.write("{\n" + ",\n".join(regels) + "\n}\n")
    print(f"{len(huizen)} huizen, waarvan {sum(len(h['voor']) > 1 for h in huizen)} met meer dan een gevel aan straat")


if __name__ == "__main__":
    main(*sys.argv[1:])
