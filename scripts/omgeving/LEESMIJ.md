# Hulpjes voor de omgeving

- `leesOverture.py`: leest uit Overture Maps alleen gebouwen in Nederland met een kleur of materiaal. Nodig: `requests`, `pyarrow`.
  `python leesOverture.py theme=buildings/type=building panden.parquet geometry,facade_color,facade_material,roof_color,roof_material facade_color,facade_material,roof_color,roof_material`
- `pandkleuren.py stations.json panden.parquet server/osm/pandkleuren.json.gz`: houdt over wat binnen 700 meter van een station ligt.
- `vasteKaart.ts`: maakt het straatbestand dat met de website meekomt, zie `docs/omgeving.md`.
- `noordKaart.ts`: maakt `DT-noord.json`, de straten bij tramhalte Noordeinde (BGT). Daarna `verrePaden.py` erop voor de looppaden.
- De `.txt`-bestanden zijn losse gereedschappen, geen code van de app. Haal `.txt` eraf in een kladmap om ze te gebruiken.
  - `reeks.cjs`: meerdere schermfoto's van `/proef.html?stuk=omgeving` in één browser, met tijd, tekenopdrachten en driehoeken.
  - `tegel.mjs lat lng uit.glb` haalt een gebouwtegel op; `leesTegel.mjs uit.glb lat lng straal minOpp` noemt de BAG-nummers erin.
