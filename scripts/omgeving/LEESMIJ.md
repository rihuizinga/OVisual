# Hulpjes voor de omgeving

- `leesOverture.py`: leest uit Overture Maps alleen gebouwen in Nederland met een kleur of materiaal. Nodig: `requests`, `pyarrow`.
  `python leesOverture.py theme=buildings/type=building panden.parquet geometry,facade_color,facade_material,roof_color,roof_material facade_color,facade_material,roof_color,roof_material`
- `pandkleuren.py stations.json panden.parquet server/osm/pandkleuren.json.gz`: houdt over wat binnen 700 meter van een station ligt.
- `vasteKaart.ts`: maakt het straatbestand dat met de website meekomt, zie `docs/omgeving.md`.
- `noordKaart.ts`: maakt `DT-noord.json`, de straten bij tramhalte Noordeinde (BGT). Daarna `verrePaden.py` erop voor de looppaden.
- `wijkKaart.ts`: maakt de zeven andere stukken van het centrum en Hof van Delft (`DT-west.json` enzovoort, BGT), en de 66 buitenwijken (`DT-wijk-*.json`).
- `zoekkaart.py`: maakt de plekken waar je naar zoekt en het wegennet voor de routepijlen; `pakketpunten.py` levert de pakketpunten. Zie `docs/zoekkaart.md`.
- `gebouwenlijst.mjs.txt` en `gesloopt.py`: welke gebouwen in het 3D-model niet meer bestaan.
- `straten.ts`, `voorkant.py` en `monumenten.py`: voorgevels in het centrum en Hof van Delft, in die volgorde. Zie `docs/omgeving.md`.
- `uitstekend.py` met `flats.json`: balkons, galerijen en luifels in dezelfde wijken.
- `verkeersborden.ts`: maakt de verkeersborden van Delft (NDW). Draai dit opnieuw als de kaart of de lantaarns veranderen.
- De `.txt`-bestanden zijn losse gereedschappen, geen code van de app. Haal `.txt` eraf in een kladmap om ze te gebruiken.
  - `reeks.cjs`: meerdere schermfoto's van `/proef.html?stuk=omgeving` in één browser, met tijd, tekenopdrachten en driehoeken.
  - `gewicht.cjs [plek ...]`: driehoeken en tekenopdrachten per beeld op 390 bij 844, met schaduw, op `markt`, `stationsplein`, `gracht`, `hof` en `schie`,
    met de tien zwaarste onderdelen. Faalt boven 200.000 per beeld. Start eerst de app en de server; duurt een paar minuten:
    `cp scripts/omgeving/gewicht.cjs.txt /tmp/gewicht.cjs && ADRES=http://localhost:5173/ node /tmp/gewicht.cjs markt`.
    Het heeft een browser en de gebouwen van het Kadaster nodig en draait daarom niet mee in `npm run check`.
  - `tegel.mjs lat lng uit.glb` haalt een gebouwtegel op; `leesTegel.mjs uit.glb lat lng straal minOpp` noemt de BAG-nummers erin.
