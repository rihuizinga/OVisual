# Databronnen: wat we gemeten hebben

## Bevindingen datatest (25 december 2026, één meting laat op de avond)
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
