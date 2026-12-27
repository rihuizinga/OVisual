"""Maakt `src/lib/3d/omgeving/straat/hoogte/delft.json`: hoeveel lager de straat ten westen van station Delft ligt.

Bron: hoogtekaart AHN (maaiveld, 0,5 meter) via PDOK, vrij te gebruiken.
Draaien: python3 scripts/omgeving/straathoogte.py   (nodig: numpy, pillow, curl)
"""
import io
import json
import math
import subprocess
import warnings
from pathlib import Path

import numpy as np
from PIL import Image

LAT, LNG = 52.0066680908203, 4.35638904571533
"""Het plein voor de ingang van NS ligt op deze hoogte boven NAP; dat is nul in de app."""
PLEIN_NAP = 2.0
STAP, X0, X1, Z0, Z1 = 10, -300, 60, -250, 250
RAND = 340
UIT = Path(__file__).parents[2] / "src/lib/3d/omgeving/straat/hoogte/delft.json"
PER_GRAAD = 111320
"""De verhoogde tuin achter het oude station, met een meter eromheen (`OMTREK` in `oudstation/tuin.ts`). Dat is geen straat."""
TUIN_HOEK = 52.0068594, 4.3562606
TUIN = [(-29, 14), (-20, 5), (0, 0), (7, 21), (21, 88), (-18, 91), (-28, 52)]
"""Zo ver binnen de rand meten we de straat langs de westkant; onder de tuin houden we die hoogte aan, dan klopt de voet van elke trap."""
TUIN_RAND = 2
"""Voor de noorddeur van het station blijft de grond gelijk met de vloer binnen; anders ligt daar een randje van 9 cm."""
DREMPEL_X, DREMPEL_Z = (-10, 0), (-160, -150)


def rijksdriehoek(lat, lng):
    p, q = 0.36 * (lat - 52.15517440), 0.36 * (lng - 5.38720621)
    x = [(0, 1, 190094.945), (1, 1, -11832.228), (2, 1, -114.221), (0, 3, -32.391), (1, 0, -0.705), (3, 1, -2.340)]
    y = [(1, 0, 309056.544), (0, 2, 3638.893), (2, 0, 73.077), (1, 2, -157.984), (3, 0, 59.788), (2, 2, -6.439)]
    som = lambda rij: sum(c * p**i * q**j for i, j, c in rij)
    return 155000 + som(x), 463000 + som(y)


def haal_kaart(mx, my):
    adres = (
        "https://service.pdok.nl/rws/ahn/wcs/v1_0?service=WCS&version=2.0.1&request=GetCoverage&coverageId=dtm_05m"
        f"&format=image/tiff&subset=x({mx - RAND},{mx + RAND})&subset=y({my - RAND},{my + RAND})"
    )
    beeld = subprocess.run(["curl", "-sSf", adres], capture_output=True, check=True).stdout
    kaart = np.array(Image.open(io.BytesIO(beeld))).astype(float)
    kaart[(kaart > 1000) | (kaart < -100)] = np.nan
    return kaart


def meet(kaart, mx, my, x, z):
    oost, noord = rijksdriehoek(LAT - z / PER_GRAAD, LNG + x / (PER_GRAAD * math.cos(math.radians(LAT))))
    k, r = int((oost - mx + RAND) * 2), int((my + RAND - noord) * 2)
    return np.nanmedian(kaart[r - 5 : r + 6, k - 5 : k + 6])


def snijpunten(z, rand):
    """Waar de lijn van west naar oost op hoogte z de rand kruist, van west naar oost."""
    paren = zip(rand, rand[1:] + rand[:1])
    return sorted(ax + (bx - ax) * (z - az) / (bz - az) for (ax, az), (bx, bz) in paren if (az > z) != (bz > z))


def naast_tuin(x, z):
    """Onder de tuin: de plek op straat langs de westkant ervan."""
    breed = PER_GRAAD * math.cos(math.radians(LAT))
    hoek_x, hoek_z = (TUIN_HOEK[1] - LNG) * breed, (LAT - TUIN_HOEK[0]) * PER_GRAAD
    west, *_, oost = snijpunten(z - hoek_z, TUIN) or (0, 0)
    return (hoek_x + west + TUIN_RAND, z) if west < x - hoek_x < oost else (x, z)


def vul(gemeten):
    """Onder gebouwen en water is niets gemeten; daar loopt de hoogte vloeiend door."""
    bekend = np.isfinite(gemeten)
    uit = np.where(bekend, np.minimum(gemeten, 0), 0)
    for _ in range(3000):
        p = np.pad(uit, 1, mode="edge")
        rondom = (p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]) / 4
        uit = np.where(bekend, np.minimum(gemeten, 0), rondom)
    return uit


def glad(vlak, keer=2):
    for _ in range(keer):
        p = np.pad(vlak, 1, mode="edge")
        vlak = (4 * vlak + p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]) / 8
    return vlak


def loop(waarde, nul, een):
    t = np.clip((waarde - nul) / (een - nul), 0, 1)
    return t * t * (3 - 2 * t)


def main():
    warnings.filterwarnings("ignore", category=RuntimeWarning)
    mx, my = rijksdriehoek(LAT, LNG)
    kaart = haal_kaart(mx, my)
    xs, zs = np.arange(X0, X1 + 1, STAP), np.arange(Z0, Z1 + 1, STAP)
    verschil = np.array([[meet(kaart, mx, my, *naast_tuin(x, z)) for x in xs] for z in zs]) - PLEIN_NAP
    verschil[verschil < -2.6] = np.nan
    x, z = np.meshgrid(xs, zs)
    # Het station, de oude stad en het busplein blijven op nul; naar buiten toe loopt alles terug naar nul.
    grens = 12 + 25 * loop(z, 50, 80)
    deel = loop(x, grens, grens - 25) * loop(x, X0, X0 + 60) * loop(z, Z0 + 40, Z0 + 110) * loop(z, Z1, Z1 - 60)
    hoogte = np.rint(glad(vul(verschil)) * deel * 100).astype(int)
    hoogte[np.isin(z, DREMPEL_Z) & np.isin(x, DREMPEL_X)] = 0
    rijen = ",\n    ".join(json.dumps(rij.tolist(), separators=(",", ":")) for rij in hoogte + 0)
    UIT.write_text(
        f'{{\n  "lat": {LAT},\n  "lng": {LNG},\n  "x": {X0},\n  "z": {Z0},\n  "stap": {STAP},\n  "cm": [\n    {rijen}\n  ]\n}}\n'
    )


if __name__ == "__main__":
    main()
