# Grote fietsenstalling in Delft

**Gebouwd**: stalling 1, de uitgang naar de Coenderstraat en de winkel achter glas (`src/lib/3d/station/delft/zaal/`).
Stalling 3 "Antoni", met de ingang in de zuidmuur van die uitgang (`src/lib/3d/station/delft/antoni/`).
Stalling 2 onder de tuin, met een geschatte indeling en een trap bij het oude station (`src/lib/3d/station/delft/tuinstalling/`).
De lage kade met de ingang aan de gracht staat in `src/lib/3d/station/delft/kade/`.

Maten in meters: `v` dwars op het spoor en `u` erlangs, zoals in `src/lib/3d/station/delft/plan.ts`. Hoogte 0 is het Stationsplein.

## Gemeten of uit de BGT

- **Stalling 1** (5.000 plekken), onder het plein. Noordrand `u` 21,8, zuidrand `u` 140, west `v` -19, oost `v` 32; ten zuiden van `u` 92
  loopt hij tot `v` 17. Schuine oostwand van (31, 70) naar (11, 80).
- **Ingang gracht**: onderdoorgang van (36, 71) en (43, 80) aan de kade naar (10, 81) en (10, 88) in de stalling.
- **Lage kade**: fietspad op -3,1 tussen `u` 12 en 85, onder twee busbruggen en een voetbrug door. Aan de waterkant loopt een muur van
  (33,6, -17) via (50,8, 75,7) naar (57,4, 104,3).
- **Uitgang west**: rand (-34,4, 102,6) tot (-32,1, 107,8) op -3,9. Het fietspad loopt in 55 meter omhoog naar (-84, 126).
- **Stalling 2** (2.700), onder de tuin: (-44,5, 36), (-71, 50), (-76, 85,5), (-75, 119), (-42, 105). De negen lichtkoepels en de inham
  in de tuinrand, waar de trap ligt, komen ook uit de BGT.
- Op foto's van Mapillary (2022 en 2024, onder meer 2142704055905907 en 1017048270061482): ronde zuilen, een groene glaswand tussen kade
  en stalling, een rood klinkerpad, een bakstenen muur aan het water en lampjes in het plafond.

## Van foto's

Van foto's van de eigenaar, het [nieuwsbericht van ProRail](https://www.prorail.nl/nieuws/fietsenstalling-bij-station-delft-vernieuwd)
van 3 oktober 2025 en beelden van Omroep Delft en @CanyonWanderer. De foto's staan niet in deze repo.
- De oranje route met verlaagd plafond in dezelfde vorm, verlichte kolommen, een lichte strook met tekens en een smalle streep ernaast.
- Rijnummers: oneven ten noorden van de route, even ten zuiden; laag bij de gracht, 16 en 17 bij de Coenderstraat. 3 tot en met 9 en alle
  even rijen hebben deel a en b, 11 tot en met 17 ook c. Rij 4 en 6 liggen bij de winkel en ontbreken hier.
- Borden met vrije plekken boven en onder, "Alléén in rekken" op de koppen, "14 dagen", en het verbod op fatbikes en brommers.
- Tussen de zaal en de doorgang naar de gracht staat een wand van geribbelde staalplaat, zoals bij een container. Gemeten uit de video
  van @CanyonWanderer: ongeveer 11 meter, op dezelfde schuine lijn als de rand op de kaart. Ze loopt door in de doorgang naar de kade;
  ten westen van `v` 24,5 is het open naar de rekken. Eerder stond hier ten onrechte een glaswand van 23 meter.
- Ronde pui van Fiets & Service (ook in de lijst van NS), en witte ronde zuilen.
- Zebrapad van ongeveer twintig strepen over de hele breedte van de route, van de rekken naar de dubbele glazen deur van
  Fiets & Service, met een donkere mat ervoor. De eerste oranje zuil staat er vlak achter, aan de kant van de gracht.
- Fiets & Service kun je in. De deur, haakwand, reparatiekaart en werkplaats met gaatjesbord zijn naar foto's; de diepte van de
  winkel, de indeling, de twintig fietsen en de plek van de fietspomp zijn geschat. De prijzen op de kaart (`zaal/prijskaart.ts`)
  komen van `ns.nl/reizen/stallen-en-parkeren/fiets-en-service`, gelezen op 28 december 2026. Veranderen ze daar, pas ze dan aan.
- Entree vanuit de hal: een glazen wand over de hele breedte met twee draaideuren achter de poortjes, vast glas met witte
  mededelingen ertussen en dubbele vluchtdeuren opzij. Er staat geen vertrekbord en er staan geen banken voor de poortjes.
- Poortjes bij die entree (`stijl: 'beugel'` in `station/poortjes/rij.ts`): smalle stalen kasten met ronde beugels en gele pijlen.
  De oranjegele borden hebben twee regels tekst (`borden/tekenPoortbord.ts`) en de hekken ernaast zijn van glas. Maten van foto's geschat.
- Achter de toonbank staat een fietsenmaker (`reizigers/balie/fietsenmaker.ts`) met wie je kunt praten; de gesprekken staan in
  `src/gesprekken/verhalen/balies/fietsenmaker*.ts`. De echte openingstijden kennen we niet: we houden gewone winkeltijden aan.
  De maat van de draaideuren is geschat. Met een fiets kun je er niet door. De schuifdeur rechts naast de draaideuren staat op
  geen enkele foto: die is erbij gezet omdat je met een rolstoel anders niet in de stalling komt. Klopt dat niet, pas hem dan aan.
- De helling naar het plein staat op geen enkele foto. Hij komt nu onderaan opzij in de stalling uit, achter het glas.
- Uitgang west: rood asfalt met een voetpad aan de zuidkant, bakstenen muren met reliëf, een tunnel met ribbels en "Stalling 1" erboven.

## Lage kade

Plek van muren, water, dek en trap uit de gemeentekaart (BGT), hoogtes uit de hoogtekaart (AHN), uiterlijk van foto's op Mapillary en de
video van de eigenaar.
- Het pad begint bij `u` -54 op straathoogte, ligt tussen `u` 10 en 82 op ongeveer -3 tot -3,2 en komt bij `u` 148 weer boven. Gemeten tot
  `u` 116: daar ligt het nog op -1,9. In het echt blijft de grond daar zo laag; onze straten zijn vlak, dus wij laten het pad doorlopen
  tot aan de straat.
- `KADEGATEN` snijdt drie stukken uit de straat. Ertussen blijft de gewone straat liggen, met een betonnen onderkant.
- In zo'n gat sta je buiten (`openlucht`), ook al ben je onder straathoogte. Andere fietsers blijven op straat.
- De stalling zelf wordt alleen getekend als je er vanaf de kade in kijkt; van de overkant hangt er een licht doek in de opening.
- Geschat: onderkant van het dek op -0,55, de verdeling van de treden en bordessen, de plek van lantaarns en lampen, en hoe steil de
  doorgang is. Voor een rolstoel geldt de doorgang daarom als geschat.

## Stalling 3, Antoni

Van een plattegrond, een doorsnede en foto's van ontwerpbureau wUrck, gekregen van de eigenaar; niet in deze repo.
- Schaal van de plattegrond: 23,3 beeldpunten per meter. Dat klopt met het gebouw op de gemeentekaart (BAG-pand 0503100000036329),
  met de lengte van de trap in de doorsnede en met de ongeveer 2.400 plekken.
- Dertien treden naar beneden, samen 1,07 meter, met een goot in het midden en leuningen. Vloer op -5,02.
- Negen rijen, van oost naar west, met borden "Rij 1" tot en met "Rij 9" en grote cijfers op de vloer. Loge naast de trap.
- Rekken met een blauwe wig en greep onder de bovenste goot, donkere zuilen met een witte bovenrand, een lichte looploper.
- Geschat: 55 procent bezet, een hoogte van 2,72 meter en de inrichting van de loge.

## Stalling 2

Een plattegrond ontbreekt. Als voorbeeld dienden, alles via de eigenaar en niet in deze repo: vijf ontwerpbeelden, een artikel van Delta
(TU Delft) van 22 mei 2017, een kaartje en een schets van het stationsgebied, een foto van een bezoeker op Google en een beeld uit een video.
- Lichte ronde zuilen, een plafond van houtwolplaten, ronde lichtkoepels, een vloer van grote betonplaten en rode grepen aan de rekken.
- Aan de westkant een schuin betonnen plafond met lichtlijnen, met daaronder een rood vak voor scooters.
- Ingang in de noordmuur van het rode fietspad, met lichtgaatjes in het metselwerk. Aan de kop van het oude station een trap naar beneden.
- Van een foto en de uitleg van de eigenaar: recht voor de ingang staat een glazen huisje van de beheerder, met donkergroen glas en een
  wit rooster eronder. Daarnaast begint een rij rekken; rekken en vloerplaten liggen evenwijdig aan het fietspad.
- Geschat: de elf rijen en hun nummers, 75 procent bezet, de maten en inrichting van het huisje, de vloer op -3,1 en een hoogte van 2,72 meter.
- Het beeld uit de video is volgens de eigenaar waarschijnlijk van deze stalling, te zien aan de vloer; zeker is dat niet.
- De gemeten straathoogte staat uit. Zet je die aan, dan zakt de straat aan de westkant door het vlakke deel van het plafond.

## Geschat

- Vloer van stalling 1 op -4,2, gelijk met de tussenverdieping; de plek en lengte van de rijen, de precieze vorm van de route, waar de
  kolommen staan en hoe diep de winkel is; de hoogte van 3,3 meter.

## Afspraken

- De geschatte helling naar het plein verdwijnt pas als beide fietsroutes en de doorgang naar de hal werken.
- Een bewaarde fiets uit de oude stalling krijgt een vrije plek in de nieuwe.
- De trap van de perrons bij `v` 7 tot 9, `u` 128 tot 139 maken we niet; onbekend is of reizigers hem gebruiken.
- Rekken, fietsen en huren horen bij `src/lib/3d/fiets/stalling`. Verre fietsen zijn lichte vormen; vanaf het plein tekenen we niets.
