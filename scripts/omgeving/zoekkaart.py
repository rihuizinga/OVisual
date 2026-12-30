"""Maakt de plekken waar je in Delft naar kunt zoeken, en het wegennet om er de weg heen te wijzen.

Eerst twee keer `leesOverture.py`, met de grenzen van Delft in `W,O,Z,N` (4.32, 4.41, 51.965, 52.033):
  python leesOverture.py theme=places/type=place plek.parquet id,names,basic_category,taxonomy,confidence,addresses,geometry,sources,operating_status
  python leesOverture.py theme=transportation/type=segment weg.parquet id,names,subtype,class,connectors,geometry,level_rules
Haal de pakketpunten op zoals in `pakketpunten.py` staat, in een eigen map.
Dan: python scripts/omgeving/zoekkaart.py plek.parquet weg.parquet pakketten/
"""
import collections, datetime, glob, json, math, re, struct, sys
import pyarrow.parquet as pq
from pakketpunten import lees_pakketpunten

SOORT = {
    'supermarkt': 'grocery_store supermarket convenience_store',
    'winkel': '''food_and_beverage_store fashion_and_apparel_store hardware_home_and_garden_store shopping flowers_and_gifts_store
        sporting_goods_store books_music_and_video_store electronics_store specialty_store second_hand_store arts_crafts_and_hobby_store
        personal_care_and_beauty_store toys_and_games_store shopping_mall department_store animal_and_pet_store''',
    'eten': 'restaurant casual_eatery cafe coffee_shop bar fast_food_restaurant non_alcoholic_beverage_venue food_service',
    'apotheek': 'pharmacy_and_drug_store',
    'zorg': 'hospital primary_care_or_general_clinic dental_clinic',
    'geld': 'bank_or_credit_union atm',
    'hotel': 'hotel bed_and_breakfast lodging',
    'uitje': '''museum theatre_venue movie_theater art_gallery library park playground public_plaza monument historic_site
        cultural_center community_center music_venue event_venue christian_place_of_worship''',
    'sport': 'gym sport_or_fitness_facility sport_or_recreation_club sport_field sport_court fitness_studio',
    'school': 'college_university elementary_school high_school campus_building preschool',
    'auto': 'gas_station parking ev_charging_station auto_dealer automotive_service',
    'overheid': 'government_office train_station',
}
BIJ = {categorie: soort for soort, lijst in SOORT.items() for categorie in lijst.split()}
PAKKET = re.compile(r'\b(dhl|postnl|post nl|dpd|ups|gls|vinted go)\b', re.I)
MERK = {'dhl': 'DHL', 'postnl': 'PostNL', 'post nl': 'PostNL', 'dpd': 'DPD', 'ups': 'UPS', 'gls': 'GLS', 'vinted go': 'Vinted Go'}
ZEKER = 0.75
GROEP_M = 25
# Bronnen zetten hetzelfde pakketpunt soms op de deur en soms midden in het gebouw.
ZELFDE_PAKKET_M = 100
STATION = (52.0067, 4.3565)
KAARTEN = 'src/services/omgeving/kaarten/DT*.json'
UIT = 'src/services/omgeving/zoekkaart/'
VANDAAG = datetime.date.today().isoformat()


def meters(a, b):
    return math.hypot((a[0] - b[0]) * 111200, (a[1] - b[1]) * 111320 * math.cos(math.radians(52)))


def punt(wkb):
    lng, lat = struct.unpack('<dd', wkb[5:21])
    return round(lat, 6), round(lng, 6)


def lijn(wkb):
    aantal = struct.unpack('<I', wkb[5:9])[0]
    getallen = struct.unpack(f'<{aantal * 2}d', wkb[9:9 + aantal * 16])
    return [(getallen[i + 1], getallen[i]) for i in range(0, len(getallen), 2)]


def lees_vakken():
    """De vakken van de gemeente uit `stadsdelen.ts`, zodat die maar op een plek staan."""
    tekst = open('src/services/omgeving/stadsdelen.ts').read()
    x, z = ([int(g) for g in re.search(rf'RANDEN_{as_} = \[(.+?)\]', tekst)[1].split(',')] for as_ in 'XZ')
    rijen = re.findall(r"'(\d+)'", re.search(r'RIJEN = \[(.+?)\]', tekst)[1])
    los = [[int(g) for g in vak] for vak in re.findall(r'\[(-?\d+), (-?\d+), (-?\d+), (-?\d+)\]', tekst)]
    return los + [[x[int(k)], z[r], x[int(k) + 1], z[r + 1]] for r, kolommen in enumerate(rijen) for k in kolommen]


def in_delft(plek, vakken=lees_vakken()):
    """Ligt dit in het stuk stad waar je kunt lopen, een eindje van de rand?"""
    x, z = (plek[1] - STATION[1]) * 111320 * math.cos(math.radians(STATION[0])), (STATION[0] - plek[0]) * 111320
    return all(any(a <= x + dx <= c and b <= z + dz <= d for a, b, c, d in vakken) for dx, dz in ((-40, 0), (40, 0), (0, -40), (0, 40)))


def pakketnaam(naam):
    """Het merk, en of het een balie of een automaat is. Zo blijft er per plek een duidelijke naam over."""
    if not (raak := PAKKET.search(naam)):
        return None
    merk = MERK[raak[1].lower()]
    if re.search(r'depot|sv ?-|business', naam, re.I):
        return None
    return f'{merk} {"pakketautomaat" if re.search("automaat|locker", naam, re.I) else "pakketpunt"}'


def is_super(rij):
    return re.search('grocery|supermarket', (rij['taxonomy'] or {}).get('primary') or '') is not None


def adres(rij):
    eerste = (rij['addresses'] or [{}])[0]
    vrij = re.sub(r'^(\d+\S*) (.+)$', r'\2 \1', eerste.get('freeform') or '')
    return (vrij.title() if vrij.isupper() else vrij), (eerste.get('locality') or '').lower()


def maak_straatzoeker(bestand):
    """Geeft de naam van de straat het dichtst bij een plek."""
    hoeken = [(punt, rij['names']['primary']) for rij in pq.read_table(bestand).to_pylist()
              if rij['subtype'] == 'road' and (rij['names'] or {}).get('primary') for punt in tussenpunten(lijn(rij['geometry']))]
    vakken = collections.defaultdict(list)
    for punt, naam in hoeken:
        vakken[round(punt[0] * 1000), round(punt[1] * 1000)].append((punt, naam))

    def zoek(plek):
        a, b = round(plek[0] * 1000), round(plek[1] * 1000)
        buurt = [hoek for i in (-1, 0, 1) for j in (-1, 0, 1) for hoek in vakken[a + i, b + j]]
        return min(buurt, key=lambda hoek: meters(hoek[0], plek))[1] if buurt else ''
    return zoek


def tussenpunten(punten):
    for a, b in zip(punten, punten[1:]):
        aantal = max(1, int(meters(a, b) // 8))
        for i in range(aantal + 1):
            yield a[0] + (b[0] - a[0]) * i / aantal, a[1] + (b[1] - a[1]) * i / aantal


def groepjes(plekken):
    """Containers staan vaak met een paar naast elkaar; een plek is genoeg."""
    uit = []
    for plek in sorted(plekken):
        if all(meters(plek, ander) > GROEP_M for ander in uit):
            uit.append(plek)
    return uit


def maak_plekken(bestand, wegen, pakketten):
    uit, straat_bij = [], maak_straatzoeker(wegen)
    for naam, waar, *plek in lees_pakketpunten(pakketten):
        kaal = re.sub(r'\W', '', naam.lower())
        if in_delft(plek) and not any(kaal == u[5] and meters(plek, u[3]) < ZELFDE_PAKKET_M for u in uit):
            uit.append(('pakket', naam, waar or straat_bij(plek), tuple(plek), 0, kaal))
    for rij in sorted(pq.read_table(bestand).to_pylist(), key=lambda rij: (-rij['confidence'], rij['id'])):
        naam, (straat, plaats) = rij['names']['primary'].strip(), adres(rij)
        if plaats != 'delft' or 'clos' in (rij['operating_status'] or ''):
            continue
        pakket = pakketnaam(naam)
        if pakket and pakket.startswith('DHL'):
            continue
        soort = 'pakket' if pakket else 'supermarkt' if is_super(rij) else BIJ.get(rij['basic_category'])
        bronnen = {bron['dataset'] for bron in rij['sources']} - {'Overture'}
        # Alleen uit een bedrijvenregister: dat is vaak iemands huis, en geen deur waar je naar binnen kunt.
        if not soort or rij['confidence'] < (0.5 if pakket else ZEKER) or bronnen == {'BrightQuery'} and not pakket:
            continue
        if not pakket and (naam.lower().endswith(' delft') and naam.isupper() or PAKKET.search(naam)):
            continue
        naam, plek = pakket or naam, punt(rij['geometry'])
        kaal = re.sub(r'\W|delft', '', naam.lower())
        if any(kaal == k and meters(plek, p) < (ZELFDE_PAKKET_M if pakket else 60) for k, p in ((u[5], u[3]) for u in uit)):
            continue
        uit.append((soort, naam, straat, plek, 0, kaal))
    rijen = [[soort, naam, straat, *plek] for soort, naam, straat, plek, *_ in uit]
    for ding in ('brievenbus', 'container'):
        plekken = {tuple(plek) for kaart in glob.glob(KAARTEN) for plek in json.load(open(kaart)).get('spullen', {}).get(ding, [])}
        rijen += [[ding, '', straat_bij(plek), *plek] for plek in groepjes(plekken)]
    print(collections.Counter(rij[0] for rij in rijen))
    return rijen


def dunner(punten, mag=1):
    """Laat punten weg die bijna op de lijn liggen."""
    if len(punten) < 3:
        return punten
    a, b = punten[0], punten[-1]
    schaal = 111320 * math.cos(math.radians(52))
    bx, bz = (b[1] - a[1]) * schaal, (b[0] - a[0]) * 111200
    lang = math.hypot(bx, bz)

    def naast(p):
        px, pz = (p[1] - a[1]) * schaal, (p[0] - a[0]) * 111200
        langs = max(0, min(1, (px * bx + pz * bz) / lang ** 2)) if lang else 0
        return math.hypot(px - bx * langs, pz - bz * langs)
    verste = max(range(1, len(punten) - 1), key=lambda i: naast(punten[i]))
    if naast(punten[verste]) < mag:
        return [a, b]
    return dunner(punten[:verste + 1], mag)[:-1] + dunner(punten[verste:], mag)


def knip(punten, plekken):
    """Knipt een weg bij elke kruising."""
    langs = [0]
    for a, b in zip(punten, punten[1:]):
        langs.append(langs[-1] + meters(a, b))
    stukken, nu, i = [], [punten[0]], 1
    for deel in plekken:
        tot = deel * langs[-1]
        while i < len(punten) and langs[i] < tot - 0.01:
            nu.append(punten[i]); i += 1
        if i >= len(punten):
            break
        a, b, stuk = punten[i - 1], punten[i], langs[i] - langs[i - 1]
        t = min(1, (tot - langs[i - 1]) / stuk) if stuk else 0
        plek = (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
        stukken.append(nu + [plek]); nu = [plek]
    return stukken


def maak_wegen(bestand):
    lijnen = []
    for rij in sorted(pq.read_table(bestand).to_pylist(), key=lambda rij: rij['id']):
        if rij['subtype'] != 'road' or rij['class'] in ('motorway', 'trunk', 'bridleway', 'unknown'):
            continue
        plekken = sorted({knoop['at'] for knoop in rij['connectors'] or []} | {0, 1})[1:]
        for stuk in knip(lijn(rij['geometry']), plekken):
            geheel = [(round(lat * 1e5), round(lng * 1e5)) for lat, lng in dunner(stuk)]
            if len(set(geheel)) < 2:
                continue
            los = [1 if rij['class'] == 'steps' else 0, *geheel[0]]
            for (a, b), (c, d) in zip(geheel, geheel[1:]):
                los += [c - a, d - b]
            lijnen.append(los)
    print(len(lijnen), 'stukken weg')
    return lijnen


def schrijf(naam, inhoud):
    with open(UIT + naam, 'w') as uit:
        uit.write('{' + ','.join(f'{json.dumps(k)}:' + (
            '[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in v) + '\n]' if isinstance(v, list)
            else json.dumps(v, ensure_ascii=False)) for k, v in inhoud.items()) + '}\n')


schrijf('DT-plekken.json', {
    'bron': 'Plekken: Overture Maps, CDLA-Permissive 2.0 en Apache 2.0. Pakketpunten: ook DHL eCommerce en © OpenStreetMap-bijdragers (ODbL). Containers: BGT, Kadaster via PDOK, CC BY 4.0. '
            'Brievenbussen: © OpenStreetMap-bijdragers (ODbL) en Mapillary, CC BY-SA 4.0.',
    'opgehaald': VANDAAG, 'plekken': maak_plekken(*sys.argv[1:4]),
})
schrijf('DT-wegen.json', {'bron': '© OpenStreetMap-bijdragers (ODbL), via Overture Maps', 'opgehaald': VANDAAG, 'wegen': maak_wegen(sys.argv[2])})
