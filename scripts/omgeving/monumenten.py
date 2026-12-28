"""Leest uit de beschrijvingen van rijksmonumenten in Delft hoe een voorgevel eruitziet: topgevel, pleisterwerk, ramen en winkelpui.

Bron: Rijksmonumentenregister van de Rijksdienst voor het Cultureel Erfgoed (open data), plus adressen uit de BAG via PDOK.
Wat over de achterkant, de zijkant of het interieur gaat, telt niet mee; wat er niet staat, blijft weg.
Gebruik, met `pip install shapely`:
  python3 scripts/omgeving/monumenten.py src/lib/3d/omgeving/bijzonder/binnenstad/voorkant.json \
    src/lib/3d/omgeving/bijzonder/binnenstad/monumenten.json
"""
import json
import re
import sys
import urllib.parse
import urllib.request

from voorkant import haal

DIENST = "https://api.linkeddata.cultureelerfgoed.nl/datasets/rce/cho/services/cho/sparql"
BEGIN = "PREFIX ceo:<https://linkeddata.cultureelerfgoed.nl/def/ceo#> SELECT DISTINCT "
MONUMENT = (
    "?m a ceo:Rijksmonument ; ceo:rijksmonumentnummer ?nr ; ceo:heeftBasisregistratieRelatie ?r . "
    '?r ceo:heeftBAGRelatie ?b . ?b ceo:woonplaatsnaam "Delft" . '
)
# Een beschrijving die bij meer gebouwen hoort, zegt niets over elk gebouw apart.
MEESTE_PANDEN = 2

ELDERS = re.compile(r"achtergevel|achterste|zijgevel|achterzijde|achterhuis|achteraan|achtervleugel|inwendig|interieur|kopgevel|tuinzijde|binnenplaats")
GEEN_HUIS = re.compile(r"\b(kerk|toren|molen|poort|hek|brug|boerderij|fabriek|grafmonument|kapel)\b")
TOPPEN = [
    ("trap", r"trapgevel"), ("klok", r"klokgevel"), ("hals", r"halsgevel"), ("tuit", r"tuitgevel"),
    ("lijst", r"lijstgevel|rechte (?:\w+ )?(?:kroon|goot|dak)?lijst|onder (?:\w+ )?(?:kroon|goot)?lijst|met (?:\w+ )?kroonlijst"),
    ("punt", r"puntgevel"),
]
RAMEN = [
    ("kruis", r"kruis(?:kozijn|venster|raam|ramen)"),
    ("zes", r"empire|zesruits|zes-ruits|6-ruits"),
    ("roeden", r"(?:kleine|oude|oorspronkelijke) (?:\w+ )?(?:roeden|ruit)|(?:negen|twaalf|vijftien|acht)ruits"),
    ("schuif", r"t-(?:schuif)?(?:ramen|vensters)|t-schuiframen"),
]
AANTAL = {"twee": 2, "drie": 3, "vier": 4, "vijf": 5, "zes": 6, "zeven": 7}


def vraag(tekst):
    pakket = urllib.parse.urlencode({"query": BEGIN + tekst}).encode()
    kop = {"Accept": "application/sparql-results+json", "User-Agent": "OVisual"}
    with urllib.request.urlopen(urllib.request.Request(DIENST, pakket, kop), timeout=60) as antwoord:
        return [{naam: cel["value"] for naam, cel in rij.items()} for rij in json.load(antwoord)["results"]["bindings"]]


def eerste(regels, tekst):
    """De vorm die als eerste genoemd wordt: een beschrijving begint bij de voorgevel."""
    gevonden = [(plek.start(), naam) for naam, regel in regels if (plek := re.search(regel, tekst))]
    return min(gevonden)[1] if gevonden else None


def lees(tekst):
    """Kenmerken uit één beschrijving; leeg als het geen huis is."""
    tekst = re.sub(r"\s+", " ", tekst.lower())
    if GEEN_HUIS.search(tekst[:60]) or len(tekst) > 1500:
        return {}
    stukken = [stuk for stuk in re.split(r"[.;,]", tekst) if not ELDERS.search(stuk)]
    voor = ". ".join(stukken)
    uit = {"top": eerste(TOPPEN, voor), "raamvorm": eerste(RAMEN, voor)}
    if any(re.search(r"gepleisterd|gesausd|witgekalkt|bepleisterd", s) and not re.search(r"beneden|onderpui|onderste|ondergedeelte|parterre|\bpui|plint|begane", s)
           for s in stukken):
        uit["muurmateriaal"] = "stuc"
    if re.search(r"winkelpui", voor):
        uit["plint"] = "winkel"
    if assen := re.search(r"(\w+) (?:venster|raam)(?:assen|vakken)|(\w+) traveeën|(\w+) vensters breed", voor):
        uit["ramen"] = AANTAL.get(next(filter(None, assen.groups())))
    return {naam: waarde for naam, waarde in uit.items() if waarde}


def main(voorkant, uit):
    with open(voorkant, encoding="utf8") as bestand:
        bekend = {f"05031{kort:011d}" for groep in json.load(bestand).values() for kort in groep}
    adressen = {}
    for plek in haal("verblijfsobject"):
        eigen = plek["properties"]
        adressen.setdefault((eigen["openbare_ruimte"], str(eigen["huisnummer"])), set()).add(eigen["pandidentificatie"])
    panden = {}
    for rij in vraag("?nr ?straat ?hn ?pand WHERE {" + MONUMENT + "?b ceo:openbareRuimte ?straat ; ceo:huisnummer ?hn "
                     "OPTIONAL { ?b ceo:pandIdentificatie ?pand } }"):
        bij = {rij["pand"]} if "pand" in rij else adressen.get((rij["straat"], rij["hn"]), set())
        panden.setdefault(rij["nr"], set()).update(bij & bekend)
    teksten = {}
    for rij in vraag("?nr ?oms WHERE {" + MONUMENT + "?m ceo:heeftOmschrijving ?o . ?o ceo:omschrijving ?oms }"):
        teksten[rij["nr"]] = max(teksten.get(rij["nr"], ""), rij["oms"], key=len)
    per_pand = {}
    for nr, tekst in sorted(teksten.items()):
        kenmerk = lees(tekst)
        if kenmerk and 0 < len(panden.get(nr, ())) <= MEESTE_PANDEN:
            for pand in panden[nr]:
                per_pand.setdefault(pand, []).append(kenmerk)
    groepen = {}
    for pand, kenmerken in per_pand.items():
        if len(kenmerken) == 1:
            groepen.setdefault(json.dumps(kenmerken[0], sort_keys=True), []).append(int(pand[5:]))
    regels = [f'  {{ "panden": {json.dumps(sorted(p), separators=(",", ":"))}, "kenmerk": {k} }}' for k, p in sorted(groepen.items())]
    with open(uit, "w", encoding="utf8") as bestand:
        bestand.write("[\n" + ",\n".join(regels) + "\n]\n")
    print(f"{len(teksten)} beschrijvingen, {sum(map(len, groepen.values()))} huizen met een gevel uit het register")


if __name__ == "__main__":
    main(*sys.argv[1:])
