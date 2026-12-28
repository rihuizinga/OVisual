# Grote fietsenstalling in Delft

**Gebouwd**: stalling 1, de uitgang naar de Coenderstraat en de winkel achter glas (`src/lib/3d/station/delft/zaal/`).
Stalling 3 "Antoni", met de ingang in de zuidmuur van die uitgang (`src/lib/3d/station/delft/antoni/`).
**Open**: de lage kade met de ingang aan de gracht (die kant is nu een lichte, dichte pui) en stalling 2.

Maten in meters: `v` dwars op het spoor en `u` erlangs, zoals in `src/lib/3d/station/delft/plan.ts`. Hoogte 0 is het Stationsplein.

## Gemeten of uit de BGT

- **Stalling 1** (5.000 plekken), onder het plein. Noordrand `u` 21,8, zuidrand `u` 140, west `v` -19, oost `v` 32; ten zuiden van `u` 92
  loopt hij tot `v` 17. Schuine oostwand van (31, 70) naar (11, 80).
- **Ingang gracht**: onderdoorgang van (36, 71) en (43, 80) aan de kade naar (10, 81) en (10, 88) in de stalling.
- **Lage kade**: fietspad op -3,1 tussen `u` 12 en 85, onder twee busbruggen en een voetbrug door. Aan de waterkant loopt een muur van
  (33,6, -17) via (50,8, 75,7) naar (57,4, 104,3).
- **Uitgang west**: rand (-34,4, 102,6) tot (-32,1, 107,8) op -3,9. Het fietspad loopt in 55 meter omhoog naar (-84, 126).
- **Stalling 2** (2.700), onder de tuin: (-44,5, 36), (-71, 50), (-76, 85,5), (-75, 119), (-42, 105).
- Op foto's van Mapillary (2022 en 2024, onder meer 2142704055905907 en 1017048270061482): ronde zuilen, een groene glaswand tussen kade
  en stalling, een rood klinkerpad, een bakstenen muur aan het water en lampjes in het plafond.

## Van foto's

Van foto's van de eigenaar, het [nieuwsbericht van ProRail](https://www.prorail.nl/nieuws/fietsenstalling-bij-station-delft-vernieuwd)
van 3 oktober 2025 en beelden van Omroep Delft en @CanyonWanderer. De foto's staan niet in deze repo.
- De oranje route met verlaagd plafond in dezelfde vorm, verlichte kolommen, een lichte strook met tekens en een smalle streep ernaast.
- Rijnummers: oneven ten noorden van de route, even ten zuiden; laag bij de gracht, 16 en 17 bij de Coenderstraat. 3 tot en met 9 en alle
  even rijen hebben deel a en b, 11 tot en met 17 ook c. Rij 4 en 6 liggen bij de winkel en ontbreken hier.
- Borden met vrije plekken boven en onder, "Alléén in rekken" op de koppen, "14 dagen", en het verbod op fatbikes en brommers.
- Groene glaswand, ronde pui van Fiets & Service (ook in de lijst van NS), en witte ronde zuilen.
- Uitgang west: rood asfalt met een voetpad aan de zuidkant, bakstenen muren met reliëf, een tunnel met ribbels en "Stalling 1" erboven.

## Stalling 3, Antoni

Van een plattegrond, een doorsnede en foto's van ontwerpbureau wUrck, gekregen van de eigenaar; niet in deze repo.
- Schaal van de plattegrond: 23,3 beeldpunten per meter. Dat klopt met het gebouw op de gemeentekaart (BAG-pand 0503100000036329),
  met de lengte van de trap in de doorsnede en met de ongeveer 2.400 plekken.
- Dertien treden naar beneden, samen 1,07 meter, met een goot in het midden en leuningen. Vloer op -5,02.
- Negen rijen, van oost naar west, met borden "Rij 1" tot en met "Rij 9" en grote cijfers op de vloer. Loge naast de trap.
- Rekken met een blauwe wig en greep onder de bovenste goot, donkere zuilen met een witte bovenrand, een lichte looploper.
- Geschat: 55 procent bezet, een hoogte van 2,72 meter en de inrichting van de loge.

## Stalling 2: wat de ontwerpbeelden laten zien

Vijf ontwerpbeelden van de eigenaar (geen foto's, dus uitgevoerd kan het anders zijn); een plattegrond ontbreekt.
- Lichte ronde zuilen, een plafond van houtwolplaten met balken ertussen, ronde lichtkoepels en een vloer van lichte platen.
- Aan één lange kant een schuin betonnen plafond met lichtlijnen, met daaronder een rij in één laag.
- Ingang uit een verdiept rood fietspad met muren van opengewerkt metselwerk. Aan de kop van het oude station een trap naar beneden.

## Geschat

- Vloer van stalling 1 op -4,2, gelijk met de tussenverdieping; de plek en lengte van de rijen, de precieze vorm van de route, waar de
  kolommen staan en hoe diep de winkel is; de hoogte van 3,3 meter; stalling 2 op ongeveer -3,1.

## Afspraken

- De geschatte helling naar het plein verdwijnt pas als beide fietsroutes en de doorgang naar de hal werken.
- Een bewaarde fiets uit de oude stalling krijgt een vrije plek in de nieuwe.
- De trap van de perrons bij `v` 7 tot 9, `u` 128 tot 139 maken we niet; onbekend is of reizigers hem gebruiken.
- Rekken, fietsen en huren horen bij `src/lib/3d/fiets/stalling`. Verre fietsen zijn lichte vormen; vanaf het plein tekenen we niets.
