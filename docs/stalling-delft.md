# Grote fietsenstalling in Delft

**Open**: er is nog niets van gebouwd; dit zijn de maten en het plan. De stalling van nu blijft werken tot de nieuwe af is.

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

## Geschat

- Vloer van stalling 1 op -4,2, gelijk met de tussenverdieping; de indeling van de gangen; stalling 2 op ongeveer -3,1.
- **Stalling 3** (2.400): omtrek en hoogte onbekend. Vermoedelijk onder het gebouw ten zuiden van het westelijke fietspad.

## Afspraken

- De geschatte helling naar het plein verdwijnt pas als beide fietsroutes en de doorgang naar de hal werken.
- Een bewaarde fiets uit de oude stalling krijgt een vrije plek in de nieuwe.
- De trap van de perrons bij `v` 7 tot 9, `u` 128 tot 139 maken we niet; onbekend is of reizigers hem gebruiken.
- Rekken, fietsen en huren horen bij `src/lib/3d/fiets/stalling`. Verre fietsen zijn lichte vormen; vanaf het plein tekenen we niets.
