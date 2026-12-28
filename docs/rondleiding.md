# Rondleiding door Delft

Een stadsgids bij station Delft loopt met je mee langs vijf haltes en vertelt daar over de geschiedenis van de stad.

## Waar staat wat
- `src/lib/rondleiding/`: haltes (kaartpunten), aanwijzingen en voortgang. Weet niets van 3D, zodat het later ook buiten werkt.
- `src/gesprekken/verhalen/rondleiding/`: de verhalen. Elk verhaal eindigt met de knoop `verder` of `stoppen`; dat stuurt de rondleiding.
- `src/lib/3d/reizigers/gids/`: de gids zelf: staat, loopt mee, verschijnt opnieuw als je die kwijt bent.
- `src/lib/3d/wereld/rondleiding/`: `maakRondleiding.ts` (verloop), `routewijzer.ts` (de weg, ook als je afwijkt) en `pijlen.ts`.
- `src/features/wereld/rondleiding/`: de aanwijzing onder het kaartje. De lijn op het kaartje tekent `kaartje/tekenaar.ts`.

## Afspraken
- Pijlen en lijn zijn blauw met een witte rand. De pijlen glijden vooruit; bij weinig beweging liggen ze stil.
- Een halte is een plek waar je echt kunt staan; `rondleiding.test.ts` loopt elke etappe over de echte kaart.
- De voortgang blijft bewaard zolang de app open is.
- Een nieuwe stad: een bestand naast `delft.ts`, erbij in `ALLE`, en verhalen met `rol: 'gids'`.

## Feiten en bronnen
Alleen wat we konden nazoeken. Een legende of iets onzekers vertelt de gids ook zo. Nagelopen in zoekresultaten op 28 december 2026.

| Halte | Wat | Bron |
|---|---|---|
| Begin | stadsrechten 1246, graaf Willem II | [Wikipedia](https://nl.wikipedia.org/wiki/Delft) |
| Oude Delft | naam van delven; gegraven rond 1100, geen precieze datum | [Lens on Leeuwenhoek](https://lensonleeuwenhoek.net/content/waterways-and-bridges) |
| Prinsenhof | moord op 10 juli 1584, beloning van Filips II | [Canon van Nederland](https://www.canonvannederland.nl/en/willemvanoranje) |
| | terechtgesteld op 14 juli op de Markt | [Wikipedia](https://en.wikipedia.org/wiki/Balthasar_G%C3%A9rard) |
| | gaten in de muur; de trap is van na de moord | [Museum Prinsenhof](https://museumprinsenhofdelft.nl/en/collectie/102097), [DBNL](https://dbnl.org/tekst/sten009monu10_01/sten009monu10_01_0030.php) |
| Oude Kerk | gracht waarschijnlijk verlegd, begin 1325 | [Oude en Nieuwe Kerk](https://www.oudeennieuwekerkdelft.nl/en/old-church/tower/history) |
| | bijna 2 meter scheef, knik in de toren | [DagjeWeg](https://www.dagjeweg.nl/nieuwsredactie/23862/Oude-Kerk-Delft%3A-de-Nederlandse-Toren-van-Pisa) |
| | graf van Vermeer, plek onbekend | [Essential Vermeer](https://www.essentialvermeer.com/delft/delft_today/oude_and_nieuwe.html) |
| Stadhuis | brand in 1618, nieuw in 1620, toren van rond 1300 | [Open Monumentendag](https://www.openmonumentendagdelft.nl/en/monuments/stadhuis) |
| | Donderslag 1654, Fabritius | [Mauritshuis](https://www.mauritshuis.nl/en/our-collection/our-masters/carel-fabritius) |
| Nieuwe Kerk | graf, grafkelder, De Keyser en zoon Pieter | [Oude en Nieuwe Kerk](https://www.oudeennieuwekerkdelft.nl/en/new-church/house-of-orange/tomb-of-william-of-orange/) |
| | Hugo de Groot en de boekenkist, 1621 | [Oude en Nieuwe Kerk](https://oudeennieuwekerkdelft.nl/en/new-church/notable-characters/hugo-de-groot) |
| | de hond: een legende | [De Begraafplaats](https://www.begraafplaats.nl/wp-content/uploads/2019/05/DB-2019_2-Een-hond-voor-jou.pdf) |
