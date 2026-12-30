# Kaart van Delft en de weg wijzen

Tik op het ronde kaartje, of op de speld en "Kies een plek op de kaart". De kaart toont alleen Delft, met waar je staat en waar je heen kijkt.

- **Zoeken** (`features/vliegen/zoekPunten.ts`) gaat op naam, soort en straat: "Gamma", "brievenbus", "Leeuwenstein 35". Wat even goed past,
  staat op afstand, het dichtstbijzijnde eerst. Met "Zoek" vraag je ook adressen aan het Kadaster.
- **Op de kaart** staan bekende plekken en alle pakketpunten die we kennen. Winkels, brievenbussen en containers vind je met zoeken.
- **"Wijs de weg"** brengt je terug naar waar je stond (`lib/3d/wereld/wegwijs/`). Pijlen op straat, een speld boven je doel, de lijn op het
  ronde kaartje en een aanwijzing eronder. Het werkt lopend, op de fiets en in de auto, en gaat door als je een andere straat neemt.
- De route volgt het midden van de straat, over het hele wegennet, ook waar de straat nog niet geladen is. In het station zoekt de gewone
  navigatie eerst de weg naar buiten. In de auto kan de route over een voetpad of langs een paaltje gaan.
- **Een andere stad**: loop je in Rotterdam rond en kies je iets in Delft, dan begin je bij station Delft.

De plekken en het wegennet staan in `services/omgeving/zoekkaart/`, gemaakt met `scripts/omgeving/zoekkaart.py` uit Overture Maps, de BGT en
OpenStreetMap. Bedrijven die alleen in een handelsregister staan, laten we weg: dat is vaak iemands huis.
Pakketpunten: van PostNL en Vinted Go vrijwel alles, van DHL maar een, van DPD, UPS en GLS geen. Open bronnen hebben die niet.

Vliegen boven andere plaatsen zit niet meer achter deze kaart. De code (`features/vliegen/Vlucht.tsx` en wat erbij hoort) staat er nog.
