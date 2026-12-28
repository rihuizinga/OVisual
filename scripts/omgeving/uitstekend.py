"""Zoekt balkons, galerijen en luifels in het centrum en Hof van Delft: wat er echt voor de gevel uitsteekt.

- Luifels: vorm uit de BGT, hoogte uit het AHN.
- Balkons: gemeten in het AHN, als een vlak plateau vlak voor de muur dat hoger dan een deur en lager dan het dak hangt.
- Galerijen en balkons onder een dakrand mist het AHN. Die van de grootste flats staan in `flats.json`, gelezen van de luchtfoto.

Bronnen via PDOK: BAG en BGT (Kadaster, CC BY 4.0), AHN (CC0) en Beeldmateriaal.nl (CC BY 4.0).
Gebruik, met `pip install shapely pyproj numpy tifffile imagecodecs`:
  python3 scripts/omgeving/uitstekend.py src/lib/3d/omgeving/bijzonder/binnenstad/uitstekend.json
"""
import io
import json
import logging
import math
import os
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import tifffile
from pyproj import Transformer
from shapely.geometry import Point, shape
from shapely.ops import transform
from shapely.strtree import STRtree

from voorkant import LAT, LNG, METER_PER_GRAAD, NOORD, OOST, WEST, ZUID, haal, heel, lees_wijken, naar_meters

logging.disable(logging.ERROR)
BLOK_M = 500
NAAR_RD = Transformer.from_crs(4326, 28992, always_xy=True)
SOORTEN = {"luifel": 0, "balkon": 1, "galerij": 2}
# Tot zo ver voor de muur kijken we, in stappen van een beeldpunt van het AHN.
DIEPTES = np.array([0.75, 1.25, 1.75, 2.25, 2.75, 3.5])
VLAK_M = 0.35
DIEPSTE_LUIFEL_M = 6


def lees_ahn(soort):
    """Hoogtes op een halve meter, met de zuidwesthoek van het gebied."""
    x0, y0 = (math.floor(w / BLOK_M) * BLOK_M for w in NAAR_RD.transform(WEST, ZUID))
    x1, y1 = NAAR_RD.transform(OOST, NOORD)
    breed, hoog = math.ceil((x1 - x0) / BLOK_M), math.ceil((y1 - y0) / BLOK_M)
    kaart = np.full((hoog * BLOK_M * 2, breed * BLOK_M * 2), np.nan, "f4")

    def blok(plek):
        x, y = x0 + BLOK_M * plek[0], y0 + BLOK_M * plek[1]
        adres = (
            "https://service.pdok.nl/rws/ahn/wcs/v1_0?service=WCS&version=2.0.1&request=GetCoverage&format=image/tiff"
            f"&CoverageId={soort}_05m&subset=x({x},{x + BLOK_M})&subset=y({y},{y + BLOK_M})"
        )
        with urllib.request.urlopen(adres, timeout=60) as antwoord:
            return plek, tifffile.imread(io.BytesIO(antwoord.read()))[::-1]

    with ThreadPoolExecutor(5) as rij:
        for (i, j), beeld in rij.map(blok, [(i, j) for i in range(breed) for j in range(hoog)]):
            kaart[j * BLOK_M * 2 : (j + 1) * BLOK_M * 2, i * BLOK_M * 2 : (i + 1) * BLOK_M * 2] = beeld
    kaart[(kaart > 300) | (kaart < -50)] = np.nan

    def hoogte(x, z):
        lng = np.asarray(x) / (METER_PER_GRAAD * math.cos(math.radians(LAT))) + LNG
        rx, ry = NAAR_RD.transform(lng, LAT - np.asarray(z) / METER_PER_GRAAD)
        rij_, kolom = ((np.asarray(ry) - y0) * 2).astype(int), ((np.asarray(rx) - x0) * 2).astype(int)
        return kaart[np.clip(rij_, 0, kaart.shape[0] - 1), np.clip(kolom, 0, kaart.shape[1] - 1)]

    return hoogte


def in_meters(vorm):
    return heel(transform(lambda x, y, z=None: naar_meters(x, y), shape(vorm)))


def muren(vlak, minstens):
    """Rechte stukken buitenmuur: begin, richting langs de muur, richting naar buiten en lengte."""
    for deel in getattr(vlak.simplify(0.35), "geoms", [vlak.simplify(0.35)]):
        hoeken, om = list(deel.exterior.coords), 1 if deel.exterior.is_ccw else -1
        for (ax, az), (bx, bz) in zip(hoeken, hoeken[1:]):
            lengte = math.hypot(bx - ax, bz - az)
            if lengte >= minstens:
                ux, uz = (bx - ax) / lengte, (bz - az) / lengte
                yield (ax, az), (ux, uz), (om * uz, -om * ux), lengte


def kompas(naar_buiten):
    return round(math.degrees(math.atan2(*naar_buiten)))


def stuk(soort, muur, van, tot, diep, hoog):
    (ax, az), (ux, uz), naar_buiten, _ = muur
    midden = (van + tot) / 2
    return {"soort": soort, "x": ax + ux * midden, "z": az + uz * midden, "breed": tot - van, "diep": diep, "hoog": hoog,
            "kant": kompas(naar_buiten)}


def meet_balkons(vlak, dsm, dtm, bezet):
    for muur in muren(vlak, 4):
        (ax, az), (ux, uz), (nx, nz), lengte = muur
        langs = np.arange(0.25, lengte, 0.5)
        x, z = ax + ux * langs, az + uz * langs
        grond = np.nanmedian(dtm(x + nx * 4, z + nz * 4))
        dak = np.nanmedian(dsm(x - nx * 2, z - nz * 2)) - grond
        if not dak > 5:
            continue
        hoog = np.array([dsm(x + nx * d, z + nz * d) for d in DIEPTES]) - grond

        def plateau(i):
            h = hoog[:, i]
            if np.isnan(h[:3]).any() or not 2.6 < h[1] < dak - 0.7 or abs(h[0] - h[1]) > VLAK_M:
                return None
            eind = next((k for k in range(2, len(h)) if not abs(h[k] - h[1]) < VLAK_M), len(h))
            if eind == len(h) or not h[eind] < h[1] - 1 or bezet(x[i] + nx, z[i] + nz):
                return None
            return h[1], DIEPTES[eind - 1] + 0.25

        rij = [plateau(i) for i in range(len(langs))] + [None]
        begin = None
        for i, hier in enumerate(rij):
            if begin is not None and (hier is None or abs(hier[0] - rij[i - 1][0]) > VLAK_M):
                deel = rij[begin:i]
                if len(deel) >= 3 and np.std([h for h, _ in deel]) < 0.2:
                    maten = [float(np.median(maat)) for maat in zip(*deel)]
                    yield stuk("balkon", muur, begin * 0.5, i * 0.5, maten[1], maten[0])
                begin = None
            if hier is not None and begin is None:
                begin = i


def van_foto(vlak, regels, bezet):
    """Een regel is [soort, kompasrichting, hart op hart in meters of 0]. Hoogte 0: tot en met de bovenste verdieping."""
    for soort, kant, om in regels:
        for muur in muren(vlak, 4):
            (ax, az), (ux, uz), (nx, nz), lengte = muur
            if abs((kompas((nx, nz)) - kant + 180) % 360 - 180) > 25 or bezet(ax + ux * lengte / 2 + nx, az + uz * lengte / 2 + nz):
                continue
            if soort == "galerij":
                yield stuk(soort, muur, 0, lengte, 1.5, 0)
                continue
            aantal = max(1, round(lengte / om))
            for i in range(aantal):
                midden = (i + 0.5) * lengte / aantal
                half = min(1.6, lengte / aantal / 2 - 0.3)
                yield stuk(soort, muur, midden - half, midden + half, 1.3, 0)


def lees_luifels(kader):
    adres = f"https://api.pdok.nl/lv/bgt/ogc/v1/collections/gebouwinstallatie/items?f=json&limit=1000&bbox={kader}"
    while adres:
        with urllib.request.urlopen(adres, timeout=60) as antwoord:
            deel = json.load(antwoord)
        for ding in deel["features"]:
            if ding["properties"]["plus_type"] == "luifel" and not ding["properties"]["eind_registratie"]:
                yield in_meters(ding["geometry"])
        adres = next((link["href"] for link in deel["links"] if link["rel"] == "next"), None)


def zet_luifel(luifel, vlak, dsm, dtm):
    """Legt de vorm langs de muur waar hij aan vastzit. Een grillige of heel diepe vorm is een ander soort dak; die slaan we over."""
    kandidaten = []
    for muur in muren(vlak, 1):
        (ax, az), (ux, uz), (nx, nz), lengte = muur
        punten = [(x - ax, z - az) for deel in getattr(luifel, "geoms", [luifel]) for x, z in deel.exterior.coords]
        langs, uit = [x * ux + z * uz for x, z in punten], [x * nx + z * nz for x, z in punten]
        mee = min(max(langs), lengte) - max(min(langs), 0)
        if abs(min(uit)) < 0.6 and max(uit) > 0.4 and mee > 0.5:
            kandidaten.append((mee, muur, min(langs), max(langs), max(uit)))
    if not kandidaten:
        return None
    _, muur, van, tot, diep = max(kandidaten, key=lambda k: k[0])
    if diep > DIEPSTE_LUIFEL_M or luifel.area < 0.7 * diep * (tot - van):
        return None
    x0, z0, x1, z1 = luifel.bounds
    x, z = (rooster.ravel() for rooster in np.meshgrid(np.arange(x0, x1, 0.3), np.arange(z0, z1, 0.3)))
    binnen = np.array([luifel.buffer(-0.25).contains(Point(*p)) for p in zip(x, z)], bool)
    buiten = muur[2]
    grond = np.nanmedian(dtm(x + buiten[0] * (diep + 2), z + buiten[1] * (diep + 2)))
    hoog = float(np.nanmedian(dsm(x[binnen], z[binnen])) - grond) if binnen.any() else math.nan
    return stuk("luifel", muur, van, tot, diep, hoog if 2.2 < hoog < 7 else 2.7)


def main(uit):
    wijken, panden, luifels = in_meters(lees_wijken()), haal("pand"), list(lees_luifels(f"{WEST},{ZUID},{OOST},{NOORD}"))
    with ThreadPoolExecutor(2) as rij:
        dsm, dtm = rij.map(lees_ahn, ("dsm", "dtm"))
    with open(os.path.join(os.path.dirname(__file__), "flats.json"), encoding="utf8") as bestand:
        flats = json.load(bestand)
    namen, jaren = zip(*((p["properties"]["identificatie"], p["properties"]["bouwjaar"]) for p in panden))
    vlakken = [in_meters(p["geometry"]) for p in panden]
    boom = STRtree(vlakken)
    bezet = lambda x, z: any(vlakken[i].contains(Point(x, z)) for i in boom.query(Point(x, z)))
    alles = {}
    for naam, jaar, vlak in zip(namen, jaren, vlakken):
        if not wijken.contains(vlak.centroid):
            continue
        # Bij oude huizen is zo'n plateau meestal een lage aanbouw, geen balkon.
        gemeten = list(meet_balkons(vlak, dsm, dtm, bezet)) if jaar >= 1920 and vlak.area > 120 else []
        gezien = list(van_foto(vlak, flats.get(naam, []), bezet))
        zijden = {s["kant"] for s in gezien}
        delen = gezien + [s for s in gemeten if all(abs((s["kant"] - k + 180) % 360 - 180) > 30 for k in zijden)]
        if delen or naam in flats:
            alles[naam] = (vlak, delen)
    gezet = 0
    for luifel in luifels:
        buren = [i for i in boom.query(luifel.buffer(0.5)) if wijken.contains(vlakken[i].centroid)]
        stukken = [(s["breed"] if s else 0, i, s) for i in buren if (s := zet_luifel(luifel, vlakken[i], dsm, dtm))]
        if stukken:
            _, i, s = max(stukken, key=lambda k: k[0])
            alles.setdefault(namen[i], (vlakken[i], []))[1].append(s)
            gezet += 1
    schrijf(uit, alles, flats)
    print(f"{gezet} van {len(luifels)} luifels in en rond de wijken; {len(alles)} gebouwen", tel(alles))


def tel(alles):
    return {soort: sum(s["soort"] == soort for _, delen in alles.values() for s in delen) for soort in SOORTEN}


def schrijf(uit, alles, flats):
    """Per pand [soort, x, z, breed, diep, hoog, kant], met de plek in decimeters vanaf het midden van zijn omhullende rechthoek."""
    regels = []
    for naam, (vlak, delen) in sorted(alles.items()):
        x0, z0, x1, z1 = vlak.bounds
        dm = lambda s: [SOORTEN[s["soort"]], *(round(w * 10) for w in
                        (s["x"] - (x0 + x1) / 2, s["z"] - (z0 + z1) / 2, s["breed"], s["diep"], s["hoog"])), s["kant"]]
        regels.append(f'"{int(naam[5:])}":' + json.dumps([dm(s) for s in delen], separators=(",", ":")))
    with open(uit, "w", encoding="utf8") as bestand:
        bestand.write("{\n" + ",\n".join(regels) + "\n}\n")


if __name__ == "__main__":
    main(*sys.argv[1:])
