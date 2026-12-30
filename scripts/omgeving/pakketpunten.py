"""Leest pakketpunten voor `zoekkaart.py` uit een map met twee soorten bestanden:

- `dhl.json`: `https://api-gw.dhlparcel.nl/parcel-shop-locations/NL?city=Delft&limit=100`. Openbaar, zonder sleutel; DHL beschrijft
  dit adres in zijn handleiding (`https://api-gw.dhlparcel.nl/docs/guide/`).
- `*.xml`: OpenStreetMap, in vakjes van `https://api.openstreetmap.org/api/0.6/map?bbox=west,zuid,oost,noord` (hooguit 50.000 punten per keer).

De sites van DPD en GLS verbieden overnemen en UPS laat geen programma's toe. Voor die drie gebruiken we alleen OpenStreetMap.
"""
import glob, json, re
import xml.etree.ElementTree as ET

MERKEN = {
    'postnl': 'PostNL', 'dhl': 'DHL', 'dpd': 'DPD', 'ups': 'UPS', 'gls': 'GLS', 'vinted go': 'Vinted Go', 'budbee': 'Budbee',
    'mondial relay': 'Mondial Relay', 'de buren': 'De Buren', 'smartmile': 'Smartmile', 'izipack': 'iziPack', 'inpost': 'InPost',
}
MERK = re.compile(r'\b(' + '|'.join(MERKEN) + r')\b', re.I)
VELDEN = ('post_office:brand', 'post_office:operator', 'brand', 'operator', 'name')
# DHL noemt voor deze winkel in december 2026 een nieuw adres; op OpenStreetMap staat hij nog op het oude.
VERHUISD = {'How Concept Store': ("Hows Concept Store, Van Oldenbarneveldstraat 30", 52.008514, 4.375393)}


def van_dhl(bestand):
    for punt in json.load(open(bestand)):
        plek, waar = punt['geoLocation'], punt['address']
        automaat = punt['shopType'] == 'packStation'
        winkel = re.sub(r'^(DHL|Pakketautomaat|Pakketpunt|\s|-)+|\s+(B\.V\.\s*)?(Delft)?$', '', punt['name'])
        winkel = 'De Buren' if winkel.startswith('DeBuren') else winkel.title() if winkel.isupper() and len(winkel) > 4 else winkel
        letter = re.fullmatch(r'-?([A-Za-z])', waar['addition'] or '')
        straat = f"{waar['street']} {waar['number']}{letter[1].upper() if letter else ''}"
        yield ['DHL pakketautomaat' if automaat else 'DHL pakketpunt', ', '.join(filter(None, [winkel, straat])),
               round(plek['latitude'], 6), round(plek['longitude'], 6)]


def merken_van(tags, automaat):
    """Een balie zit in een winkel: dan telt alleen wat er over de post staat, niet het merk van de winkel."""
    velden = VELDEN if automaat or tags.get('amenity') in ('post_office', 'post_depot') else VELDEN[:2]
    for veld in velden:
        if gevonden := MERK.findall(tags.get(veld, '')):
            return {MERKEN[merk.lower()] for merk in gevonden}
    return set()


def van_osm(bestanden):
    gezien = set()
    for bestand in bestanden:
        for ding in ET.parse(bestand).getroot().iter('node'):
            tags = {tag.get('k'): tag.get('v') for tag in ding.findall('tag')}
            automaat = tags.get('amenity') == 'parcel_locker'
            if ding.get('id') in gezien or tags.get('access') == 'private':
                continue
            gezien.add(ding.get('id'))
            if not automaat and tags.get('amenity') not in ('post_office', 'post_depot') and 'post_office' not in tags:
                continue
            straat = ' '.join(filter(None, [tags.get('addr:street'), tags.get('addr:housenumber')]))
            naam = '' if automaat else tags.get('name', '')
            plek = (', '.join(filter(None, [naam, straat])), float(ding.get('lat')), float(ding.get('lon')))
            waar, lat, lng = VERHUISD.get(naam, plek)
            # DHL geeft zelf een volledige lijst; wat daar niet in staat, is weg.
            for merk in sorted(merken_van(tags, automaat) - {'DHL'}):
                yield [f'{merk} pakketautomaat' if automaat else f'{merk} pakketpunt', waar, round(lat, 6), round(lng, 6)]


def lees_pakketpunten(map_):
    """Eerst DHL zelf, dan OpenStreetMap; bij dubbele wint de eerste."""
    return [*van_dhl(f'{map_}/dhl.json'), *van_osm(sorted(glob.glob(f'{map_}/*.xml')))]
