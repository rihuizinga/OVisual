# Boottocht vanaf de Koornmarkt

Korte vaart in Delft: de boot vaart zelf, jij kijkt rond, een gids aan boord vertelt en mensen op bruggen roepen naar je
(`src/gesprekken/kort/boot.ts`). Zelf sturen komt later.

## De boot: Hugo de Groot
Naar vier foto's van de eigenaar (28 december 2026). De foto's staan niet in de repo. Maten zijn nog niet
gemeten, alleen de lengte is geschat (zie Aanlegplaats).

Het model staat in `src/lib/3d/boot/model/` en is te bekijken met `/proef.html?stuk=boot`. Geschat: 11,2 bij 2,6 meter, acht rijen van twee
banken, 32 plekken. `ZITPLEKKEN` en `GIDSPLEK` zijn klaar voor de vaart. De vloer ligt 55 centimeter onder het water;
een onzichtbaar deksel (`VOLGORDE`) houdt het water uit de kuip, dus iedereen aan boord wordt vóór dat deksel getekend. De boot is zo
kort en laag gekozen dat hij onder elke brug van het rondje past; langer kan niet door de bocht bij de Boterbrug. Instappen gaat aan bakboord, bij het trapje.

**Buiten**
- Lange, lage, platte romp: donkerblauw, met een wit gangboord. De boeg is stomp en rond, wit met een blauwe rand bovenaan en een
  dikke zwarte stootrand eronder. Achteraan zit ook een stuk zwarte stootrand.
- Voorop staat één keer "HUGO DE GROOT" in blauwe hoofdletters, met een kleinere "DE", gecentreerd rond de punt van de boeg
  (besluit van de eigenaar). Op de zijkant staat een wit registratienummer.
- Voorop een stuurhut met witte stijlen: schuin geknikte ramen rondom en ramen in het dak.
- Daarachter een glazen kap van losse vakken in grijs metaal: een staand raam met ronde hoeken, daarboven een schuin raam, en een
  bijna plat dak. Losse vakken kunnen eraf: tussen stuurhut en kap is een stuk open, en op de kade staan vakken in een rek.
- Achteraan een open deel met een schot van geelbruin hout, een witte beugel met raam en luidsprekers, en een blauwe kast.

**Binnen**
- Banken aan twee kanten van een smal middenpad, kijkend naar voren. Elke bank: witte zitting, oranjebruine houten rugplank, en
  verchroomde beugels die als een omgekeerde U boven de rugleuning uitsteken.
- Middenpad met een zwarte mat; crèmekleurige wanden met een donkerrode houten rand onder de ramen.
- Voorin, in het midden: een groot houten stuurwiel met vijf spaken en messingkleurige naaf op een houten kast, met een donker
  dashboard vol meters. Links daarvan een metalen trapje om in te stappen. Twee zwarte luidsprekers hangen voorin aan het dak.

**Aanlegplaats**
- Koornmarkt in Delft, aan de westkant van de gracht, net ten zuiden van de hoek met de Peperstraat en de Wijnhaven (schermbeeld van
  een luchtfoto, van de eigenaar). Vertrek en
  kiosk: Koornmarkt 113, 2611 ED (Kadaster: 52.01038, 4.35827; dat is het pand, niet de steiger).
- Op die luchtfoto liggen drie rondvaartboten achter elkaar langs de westkade. Met de schaalbalk erbij geschat: elk zo'n 11 tot
  12 meter lang. Noordelijk ervan staat een blauw dak op de kade.
- Ten noorden van de steiger houdt het open water op bij de Oude Langendijk; daarachter gaat het verder. Zoek uit of je daar
  onderdoor kunt varen. Naar het zuiden is de gracht op het beeld open. De vaarroute is dus nog niet gekozen.
- Steiger van donkere houten planken langs de kade, met dikke vierkante palen en een houten bank.
- De namen van de andere boten zijn niet bekend.
- Op het water ligt groen kroos met herfstblad. Langs de gracht staan bomen en geparkeerde auto's.
- Op één foto staat aan de overkant restaurant "de Klikspaan".

## De vaart
Alles staat in `src/lib/3d/boot/vaart/`:
- `rondje.json`: de lijn van 1260 meter, uitgerekend over onze kaart: Koornmarkt naar het noorden, onder de Boterbrug door, Oude Delft
  naar het zuiden, keren in de kom, en over de Koornmarkt terug. Ongeveer 12 minuten. Het is niet de route van de rederij.
- `route.ts`: plek en snelheid op elk moment. `route.test.ts` bewaakt dat de boot onder elke brug past en geen kade raakt.
- `reis.ts` en `verteller.ts`: vertrekken, vertellen en aanleggen. De verhalen staan in `src/gesprekken/kort/rondvaart.ts`.
- `steiger.ts`, `tunnel.ts`, `opvarenden.ts` en `brugmensen.ts`: wat je ziet. `maakRondvaart.ts` voegt alles samen.
- In de wereld: `src/lib/3d/wereld/bouw/rondvaart.ts`. De teksten in beeld: `src/features/wereld/rondvaart/`.
- De trap op de steiger is decor: je stapt vanaf de kade in met de knop. Zo kan het ook met een rolstoel.

## Bronnen van de verhalen
Nagelopen in zoekresultaten op 28 december 2026.

| Wat | Bron |
|---|---|
| Oost-Indisch Huis, Oude Delft 39, 1631 | [Open Monumentendag](https://www.openmonumentendagdelft.nl/en/monuments/voormalig-oost-indisch-huis) |
| VOC: geweld en slavernij | [Stadsarchief Delft, rapport slavernijverleden](https://www.delft.nl/sites/default/files/2023-06/Rapport-slavernijverleden-van-Delft.pdf) |
| Armamentarium, oudste deel 1602, later groter | [HMDB](https://www.hmdb.org/m.asp?m=313782) |
| Van Leeuwenhoek in de Hippolytusbuurt | [Lens on Leeuwenhoek](https://lensonleeuwenhoek.net/content/hippolytusbuurt-1) |
| beestjes in water, 1674 | [TU Delft](https://tudelft.nl/en/antoni-van-leeuwenhoekjaar/antoni-van-leeuwenhoek/the-microorganisms) |
| Delfts blauw, meer dan dertig fabrieken | [Smarthistory](https://smarthistory.org/17th-century-delftware) |
| Porceleyne Fles, 1653 | [Royal Delft](https://museum.royaldelft.com/en/?p=1736) |
| Oranje: Breda bezet, graf in Delft | [Oude en Nieuwe Kerk](https://oudeennieuwekerkdelft.nl/en/new-church/house-of-orange/) |
| Gezicht op Delft, vanaf het zuiden (het Mauritshuis zegt zuidoosten) | [Mauritshuis](https://www.mauritshuis.nl/en/our-collection/artworks/92-view-of-delft) |
| Vermeer: herberg Mechelen, ongeveer 36 schilderijen | [Mauritshuis](https://www.mauritshuis.nl/en/our-collection/our-masters/johannes-vermeer/) |
| Hugo de Groot: 1583, vrije zee, boekenkist 1621 | [Canon](https://www.canonvannederland.nl/en/hugodegroot) |
| Boterbrug: naam van de boterhandel | [VoiceMap](https://voicemap.me/) |

## Route en verhalen
Van de eigenaar: een rondje onder oude boogbruggen door, langs grachtenhuizen uit de 16e en 17e eeuw, terug naar de steiger.

- De echte tocht duurt ongeveer 45 tot 50 minuten, met een gids die live vertelt
  ([Rondvaart Delft](https://www.rondvaartdelft.nl/en), in zoekresultaten van 28 december 2026). Welke grachten hij neemt is niet
  gevonden. Kies een korter rondje dat op onze kaart echt vaarbaar is, en noem het in de app niet de route van de rederij.
- Rondvaart Delft heeft volgens de eigen site vier rondvaartboten.
- Onderwerpen voor de gids: Delfts blauw, het Huis van Oranje, Johannes Vermeer, Antonie van Leeuwenhoek en de VOC.
- Zoek elk feit na en noteer de bron, zoals in `docs/rondleiding.md`. Daar staan Willem van Oranje en Vermeer al deels in; vertel
  op het water iets anders dan de stadsgids te voet.
- De gids vertelt iets op de plek waar je het ziet. Heeft een onderwerp geen plek langs de route, dan komt het tussendoor.

## Wanneer hij vaart
- In de app vaart de boot **het hele jaar, ook in de winter** (besluit van de eigenaar). Datum en uur houden hem nooit aan de kant.
  Test dit met de klok vast op een dag in januari en een in juli.
- In het echt vaart de rederij ongeveer van 1 april tot en met 31 oktober, elk uur van 11 tot 17 of 18 uur, in november beperkt en
  van december tot en met maart niet. Een kaartje kost zo'n 13 tot 14 euro, voor oudere kinderen 6 tot 6,50 euro, en de jongsten
  mogen gratis mee. Dit komt van de eigenaar en is niet nagezocht.
- In de app is de vaart gratis. Noem geen echte prijzen of vaartijden: die veranderen. Achter het vraagteken staat wel dat de echte
  rondvaart 's winters stilligt, zodat niemand er voor niets naartoe reist.
