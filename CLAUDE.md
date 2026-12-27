# OVisual

Nederlandstalige app om OV-reizen te plannen, met live posities van de treinen in de reis
en verwachte drukte. Ontworpen voor mobiel, zonder accounts.
Vite + React + TypeScript, met een kleine Hono-server.

## Commando's
- `npm run dev`: app (poort 5173) en server (poort 3001)
- `npm run check`: types, lint en alle tests. Bij elke commit draaien types, lint en de lichte tests die bij de wijziging horen
- Proeven langer dan 5 seconden staan in `scripts/proeven/zwaar.json`: die draait GitHub, en de haak alleen als je de proef zelf wijzigt. Draai
  de zware proeven van je eigen onderdeel met de hand als je dat onderdeel verandert. Verplaats je er een, pas dan de lijst aan
- Naar `main` gaat alleen wat GitHub volledig heeft gecontroleerd: push eerst naar `controle/<naam>` of `bouw/<naam>` (`controle.yml`)
- `npm run build`: productieversie in `dist/`
- In een cloudsessie van Claude: start de server met `NODE_USE_ENV_PROXY=1 NS_API_KEY=proxy-injected`

## Waar komt wat
- `src/app/`: schermindeling en routes; verbindt de features
- `src/features/<naam>/`: één functie, met scherm, hook, logica, tests en CSS
- `src/services/ov/`: enige toegang tot OV-data (`types.ts`, `ovService.ts`, `mock/`, `api/`)
- `src/components/`: gedeelde onderdelen
- `src/lib/`: algemene hulpfuncties. Klemmen, mengen, draaien en vast toeval staan in `src/lib/rekenen/`; schrijf ze niet opnieuw
- `src/lib/3d/`: gedeelde 3D-bouwstenen, zoals `wereld/`, `station/`, `trein/`, `navigatie/`, `personage/`, `winkel/`, `fiets/`,
  `omgeving/`, `materiaal/` (vloeren) en `geluid/`. Afspraken, eigenaren en gedeelde types: `docs/wereld.md`
- `src/lib/gesprek/` en `src/gesprekken/`: regels en teksten van de gesprekken
- `src/proef/` en `proef.html`: proefbank om één onderdeel te bekijken; komt niet in de productieversie
- `e2e/`: proeven die de app in een browser bedienen; wat getest is staat in `docs/testplan.md`
- `scripts/kamer/`: de huiskamer, een besloten werkplaats. Mag nooit in de openbare app terechtkomen
- `src/services/`: externe data voor de app; `ov/` via onze server, `plaats/` rechtstreeks van het Kadaster
- `src/styles/`: kleuren, ruimtes en basisstijl
- `server/`: haalt externe data op (`ns/`, `pdok/`, `osm/`), bewaart die kort en houdt sleutels geheim.
  Mag types en pure functies uit `src/services/ov/types.ts` en `src/lib/` gebruiken

## Bus, tram en metro

`server/planReis.ts` kiest de bron: NS voor treinreizen tussen stations, Transitous (`server/transitous/`) voor al het andere.
Tussen stations binnen 40 km vragen we beide en laten we weg wat omslachtiger is.
- Een halte heeft als id haar plek (`halte_52.0935_5.1180`), want elke bron nummert haltes anders. Stations houden hun NS-code.
- `server/haltes/haltes.json` komt uit de landelijke dienstregeling. Vernieuwen (een paar keer per jaar):
  download `https://gtfs.ovapi.nl/nl/gtfs-nl.zip` en draai `npm run haltes -- pad/naar/gtfs-nl.zip`.
- Voorwaarden van Transitous: open source, niet commercieel, een `User-Agent` met contactadres, een zichtbare link naar
  `https://transitous.org/sources/` en boven 720 reizen per dag eerst overleggen (`TRANSITOUS_MAX_PER_DAG`, standaard 700).
- Hun rolstoelprofiel geeft in Nederland geen reizen; bij "zonder trappen" zegt de app dat eerlijk.

## Meerijden

`src/features/meerijden`: rijd in 3D mee met je eigen trein.
- `server/ns/ritlijn.ts` maakt de rijlijn: kortste weg over de spoorkaart van NS, bij stops over het echte perronspoor.
- `src/lib/3d/rit/` heeft de rekenkant, ook voor de wereld: baan, dienstregeling, metingen en perronkant.
- `rit/ritmodel.ts` (puur, getest) bepaalt plek en snelheid. Gemeten posities zijn op zo'n 200 tot 500 meter nauwkeurig: we
  sturen rustig bij, nooit achteruit. Zonder recente meting volgt de trein de dienstregeling, en dat staat er dan bij.
- `verte.ts` schuift het middelpunt van de wereld mee; `landschap.ts` bouwt en ruimt blokken spoor van 300 meter.
- De trein is `bouwTreinwereld` uit `src/lib/3d/trein/`, dezelfde als op het station; hij buigt op de grafische kaart mee met het spoor.

## Borden

Borden lijken op de echte borden op Nederlandse stations:
- Spoor: wit vierkant, blauwe hoek, "spoor" en het nummer (`src/components/Spoorbord.tsx`, in 3D `src/lib/3d/borden/`).
- Vertrekbord op het perron: blauw met donker scherm en klok, alleen met de eigen trein.
- Bus, tram en metro: lijnnummer in een gekleurd vlak, richting met "via" eronder, en rechts de
  wachttijd in minuten; een kloktijd als er geen actuele informatie is.

De looproute in 3D noemt elk spoor maar één keer: het beginspoor bij het begin, het eindspoor bij het eind.
Cijfers in beeld zijn altijd sporen; stappen krijgen woorden, geen nummers. Roze is perronhoogte, blauw is een andere verdieping. De pijlen lopen altijd van begin naar eind.

## Kamerfoto
`node scripts/kamer/index.ts kamer.svg` tekent hoe opgeruimd de code is: elke map is
een laatje, te lange functies en regels liggen op de vloer. De gebruiker wil deze foto
als afbeelding bij elke afgeronde stap.

## Structuurregels
- `index.html` en `main.tsx` bevatten geen logica, styling of data.
- Eén bestand, één verantwoordelijkheid, max. 300 regels. Splits een bestand dat
  te groot wordt; verhoog de limiet niet en zet de regel niet uit.
- Functies max. 60 regels, regels max. 140 tekens. ESLint bewaakt dit.
- Nieuwe functie = nieuwe map in `src/features/`, met een `index.ts` als enige ingang.
- Een feature is een platte map: importeer erbinnen met `./` en gedeelde code met `@/`.
- Features importeren niet uit elkaar. Gedeelde code gaat naar `components/`, `lib/` of `services/`.
- Schermen tonen; berekeningen staan in pure functies met een test.
- Geen inline CSS of base64-afbeeldingen. Gebruik CSS-modules en `src/styles/variabelen.css`.
- Zoek eerst of iets al bestaat voordat je het maakt.

## Data
- Sleutels staan alleen in `.env` en worden alleen in `server/` gelezen. Nooit `VITE_` ervoor.
- Noem drukte "verwacht", tenzij de bron echt live meet. Toon "onbekend" als data ontbreekt.
- Toon bij live posities de tijd van de laatste update.

### Bevindingen datatest (25 december 2026, één meting laat op de avond)
- OVapi `vehiclePositions.pb`: bus en tram live, met "onderweg" of "bij halte".
  Rotterdamse metro (`M006` t/m `M010`) grotendeels met positie.
- Amsterdamse metro (GVB 50 t/m 54): wel ritten en status, maar geen posities.
  Toon die op basis van haltes, niet als exacte plek.
- Geen drukte in deze feed.
- OVapi geeft snel fout 429. Haal data alleen via `server/` op, met cache en
  wachttijd na een 429; nooit vanaf elk apparaat.
- Dienstregeling (`gtfs-nl.zip`) gaf steeds 429; `overpass-api.de` verbreekt de verbinding.

PDOK (geen sleutel): BGT voor sporen, perrons (`kunstwerkdeel_vlak`, type
`perron`) en trappen, BRT voor de kaartachtergrond. Bronvermelding verplicht.

OpenStreetMap: spoornummers in `server/osm/spoornummers.json`, uit Overture Maps
(`theme=base/type=infrastructure`, klasse `stop_position`, tag `local_ref` of `ref`).
Om te verversen: filter een nieuwe uitgave op Nederland. Bronvermelding verplicht (ODbL).

3D (`src/lib/3d`, scherm in `src/features/station3d`): gebouwen uit de Kadaster 3D Basisvoorziening, daken
en grond uit de luchtfoto (WMS, max. 2048 pixels per verzoek). Treinen ontstaan uit
de zijaanzichten van NS (`vt.ns-mlab.nl`), die de server doorgeeft; ze staan bewust
niet in de repo.

Eén filmische stijl in 3D: warm laag licht, echte daken uit de luchtfoto en wit alleen als het sneeuwt.
- Van bovenaf (Route, Station) maakt `filmischeSfeer` het altijd licht genoeg; op de grond zie je het echte licht van nu.
- Gevelkleuren zijn meestal een schatting uit bouwjaar, maat en vorm (`omgeving/pand/uiterlijk/stijl.ts`); soms weet OpenStreetMap ze. Zie `docs/omgeving.md`.
- Ondergrondse stations (`lagen.ts`) krijgen een eigen hal. Wanden en plafond zijn nagemaakt, perrons en sporen zijn echt.
- Lopen: vegen is de standaard, knoppen zijn een keuze (WCAG 2.5.7).
- `PLAN.md` houdt bij wat de eigenaar wil en wat klaar is.

Weer: Open-Meteo via `/api/weer`, tien minuten bewaard. Gratis versie heeft een
daglimiet per internetadres en is niet voor commercieel gebruik. Weigert de bron, dan geeft
de server hooguit 3 uur oud weer met de tijd erbij, en anders vraagt de app het zelf, met alleen de plek van het station (`src/lib/weer.ts`).
Lukt dat ook niet, dan is de lucht neutraal bewolkt. Bronvermelding verplicht (CC BY 4.0).

Looproutes (`server/osm`): voetpaden en trappen uit Overture in `looppaden.json.gz`.
`verdiepingen.ts` leidt de verdieping af, `looproute.ts` zoekt de weg. Is een route of
traprichting niet zeker, toon dan niets: nooit een verkeerde richting.

NS (`https://gateway.apiportal.ns.nl/`, header `Ocp-Apim-Subscription-Key`):
- `virtual-train-api/api/vehicle`: positie, snelheid, richting, nauwkeurigheid.
- `reisinformatie-api/api/v3/trips`: station naar station, met via, sporen,
  uitstapzijde en verwachte drukte (`LOW`, `UNKNOWN`, ...). Deur-tot-deur mag
  niet met deze sleutel (`API_KEY_NOT_ALLOWED`).
- `reisinformatie-api/api/v2/departures`: `departureStatus` is `ON_STATION` als de
  trein er staat. `UNKNOWN` betekent niet dat hij er niet staat.
- `virtual-train-api/api/v1/trein/{rit}/{station}?features=zitplaats,drukte,platformitems`:
  lengte, materieeldelen, faciliteiten (o.a. `TOILET`) en `rijrichting`.
  `perronVoorzieningen` geeft perronletters, roltrappen en liften ten opzichte
  van de trein, in pixels (`lengteInPixels` = `lengteInMeters`).
  Gezien in Utrecht en Eindhoven; niet in de steekproef van Amsterdam,
  Rotterdam, Den Haag en Leiden (`debug` meldt dat dan).
- Ritten na middernacht horen bij de vorige dienstdag (`dienstdagMoment`).
- Toilet is bekend per materieeldeel, niet per rijtuig. Drukte per rijtuig was
  leeg tijdens de meting; overdag opnieuw testen.

## Schermen
- Eén ding tegelijk: toon wat nu telt (`nuLogica.ts`), de rest een tik verder.
- Geen legenda, bronnen of technische uitleg in beeld. Die staan achter het vraagteken (`Uitleg`); bronvermelding daar is verplicht.
- WCAG 2.2 AA: `toegankelijk.test.tsx` controleert de regels met axe. Contrast, 320 pixels breed en bediening zonder slepen test je in de browser.
- Kleuren staan in `variabelen.css`, het logo in `Logo.tsx` en `public/`.

## Werkwijze
- Bouw één feature per keer en laat `npm run check` slagen voor je verdergaat.
- Servercode draait direct in Node: importeer lokale bestanden met `.ts`-extensie.

Geleerd in sprint 1:
- Test lopen altijd met de echte navigatie over de hele route, van elke plek naar elke plek. Een route die bestaat, is nog niet gelopen.
- Maakt een wijziging een veld van een gedeeld type verplicht, pas dan alle gebruikers aan of maak het eerst optioneel.
- Controleer bij het samenvoegen van meer takken eerst de types van het geheel; losse takken kunnen elk goed zijn en samen niet.
- Beoordeel beelden op ooghoogte (1,70 m) en vraag de camerahoogte op; een kijkbank kan ongemerkt hoger staan.
- Een test leest de klok één keer en kiest zelf een vrije poort. Hangt de uitkomst van de dag of het uur af, zet dan de klok vast.
- Alles wat een keurmeester blokkerend vindt, krijgt een eigen test voordat het klaar heet.

## Online
- Website: GitHub Pages; `.github/workflows/pages.yml` zet elke push naar `main` online als
  `controle.yml` slaagt: types, lint, bouwen en alle tests in vier delen naast elkaar. Is precies deze commit al groen op een andere tak, dan slaat hij dat over. De GitHub-variabele `SERVER_ADRES`
  is het openbare adres van de server en komt als `VITE_SERVER` in de website. Dat is geen geheim.
- Zonder internet openen: `scripts/offline/` maakt `sw.js`. Die bewaart alleen eigen bestanden, nooit reistijden, en vraagt de pagina altijd
  eerst aan internet. Uitzetten: zet de GitHub-variabele `OFFLINE` op `nee` en draai de workflow opnieuw; `sw.js` ruimt zichzelf dan op.
  Verander nooit het adres van `sw.js`.
- Server: Render, ingesteld in `render.yaml`. `NS_API_KEY` staat alleen in het dashboard van Render.
- Treintekeningen zijn van NS en staan online aan, op verzoek van de eigenaar van de app. Toestemming van NS is niet
  gevonden; met `TREINBEELDEN=nee` in `render.yaml` gaan ze uit.
- `server/toegang.ts` laat alleen onze eigen site toe en remt af; `server/ns/dagbudget.ts` begrenst het aantal
  NS-verzoeken per dag (`NS_MAX_PER_DAG`, standaard 5000).

## Stand van zaken
Klaar: zoeken, reisadvies (treinen), reisdetails met live status, instaphulp,
live volgen op de kaart, plattegrond, station en trein in 3D, looproute bij een overstap, eigen plek met kijkrichting.
In aanbouw: één doorlopende wereld (`docs/wereld.md`), nu te proberen op station Delft.

Nog te doen:
- Bus, tram en metro live volgen op de kaart (OVapi, zie hierboven) en haltes in 3D.
- Looproutes op stations waar de paden niet compleet zijn, zoals Rotterdam, Leiden
  en Breda. Controleer ook de routes in Amersfoort en Zwolle ter plaatse.
- Liften op de plattegrond.
- Drukte per rijtuig: overdag testen of NS die levert.
- Vertrektijden en favorieten.

## Wensen per feature
Beloof in de app niets wat de databron niet levert; toon schattingen als "ongeveer".

**Reisadvies**: houdt rekening met via-halte, gekozen vervoermiddelen, "zonder
trappen" en "extra overstaptijd" uit `Zoekvraag`. Kan de bron een optie niet
toepassen, meld dat dan bij het advies.

**Livekaart**: alleen de treinen uit de eigen reis (besluit gebruiker: andere
voertuigen zijn niet relevant). Geldt voor alle schermen, ook 3D.

**Aansluitingen** (in reisdetails, zelfde positiedata als de livekaart)
- Waar is het aansluitende voertuig: onderweg, bijna op het station, op het
  station of vertrokken. Met spoor en tijd van de laatste update.
- Hoeveel overstaptijd er nu over is, en of de aansluiting krap wordt.
- "Op het station" alleen tonen als de bron dat meldt of de positie recent is.

**Instaphulp**
- Ligging van sporen en perrons, en waar de trein ongeveer stopt.
- Ligging van tram-, bus- en metrohaltes bij het station, met per perron de lijn
  en richting, en de looproute ernaartoe.
- Reiziger tikt het eigen rijtuig aan; de app geeft de kortste looproute.
- Trappen, roltrappen en liften, met "omhoog" of "omlaag" als de verdieping bekend is.
- Voorkeur "zonder trappen".
- Toiletten in de trein, per rijtuig.

**Kaart (gedeeld)**: kijkrichting als kegel in `src/lib/kompas/` en
`src/components/kaart/`. Breder bij onzekerheid, weg zonder betrouwbare meting.
Locatie en richting blijven op het apparaat.

## Werken met meer agents
- Een nieuwe agent die bouwt of test krijgt meteen een eigen cloudcomputer. Op de
  gezamenlijke computer draaien alleen samenvoegen, uitbrengen en licht werk.
- Is een computer tien minuten te vol (drukte boven anderhalf keer het aantal kernen,
  minder dan 2,5 GB geheugen of 5 GB schijf vrij), dan verhuist de zwaarste agent zonder
  dat de eigenaar het vraagt. Eerst het werk pushen en overdragen, dan pas stoppen.
- Sluit je eigen browsers en testservers na elke test. Is een agent klaar en staat het
  werk op main, dan gaat die computer dicht.
