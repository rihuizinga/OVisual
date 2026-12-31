# Kaart van Delft en de weg wijzen

Tik op het ronde kaartje, of op de speld en "Kies een plek op de kaart". De kaart toont alleen Delft, met waar je staat en waar je heen kijkt.

- **Zoeken** (`features/vliegen/zoekPunten.ts`) gaat op naam, soort en straat: "Gamma", "brievenbus", "Leeuwenstein 35". Wat even goed past,
  staat op afstand, het dichtstbijzijnde eerst. Met "Zoek" vraag je ook adressen aan het Kadaster.
- **Op de kaart** staan bekende plekken. Tik op "TU Library" voor de hoofdingang of zoek op "bieb".
- **Pakketpunt** zet de pakketpunten op de kaart en verbergt ze bij een tweede tik. Zoek op een vervoerder om één punt te kiezen.
- **"Wijs de weg"** brengt je terug naar waar je stond (`lib/3d/wereld/wegwijs/`). Pijlen op straat, een speld boven je doel, de lijn op het
  ronde kaartje en een aanwijzing eronder. Het werkt lopend, op de fiets en in de auto, en gaat door als je een andere straat neemt.
- De route volgt het midden van de straat, over het hele wegennet, ook waar de straat nog niet geladen is. In het station zoekt de gewone
  navigatie eerst de weg naar buiten. In de auto kan de route over een voetpad of langs een paaltje gaan.
- **Een andere stad**: loop je in Rotterdam rond en kies je iets in Delft, dan begin je bij station Delft.

De plekken en het wegennet staan in `services/omgeving/zoekkaart/`, gemaakt met `scripts/omgeving/zoekkaart.py` uit Overture Maps, de BGT en
OpenStreetMap. Bedrijven die alleen in een handelsregister staan, laten we weg: dat is vaak iemands huis.

Pakketpunten (`scripts/omgeving/pakketpunten.py`): DHL komt van DHL zelf, via het openbare adres uit zijn handleiding. De rest komt uit
OpenStreetMap en Overture. De sites van DPD en GLS verbieden overnemen zonder toestemming en UPS laat geen programma's toe, dus die lezen
we niet. In Delft kennen we daarom twee punten van UPS en geen van DPD en GLS; het enige bekende van DPD ligt in Den Hoorn, net voorbij de rand.

Vliegen boven andere plaatsen is op 30 december 2026 weggehaald. Boven Delft vlieg je door in de wereld uit te zoomen.
