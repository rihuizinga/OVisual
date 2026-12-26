# Stations uit de kaart

`bouwStationswereld(plattegrond, code, { algemeen: true, voorzieningen })` bouwt elk station waarvan de kaart genoeg weet.
Zonder `algemeen` blijft het antwoord null voor alles behalve Delft. De code staat in `src/lib/3d/station/algemeen/`.

## Wat uit de bron komt en wat een schatting is

| Onderdeel | Bron | Schatting |
| --- | --- | --- |
| Perrons en sporen | plek, vorm en spoornummers (PDOK, OpenStreetMap) | hoogte van het perron |
| Trappen | plek en van welke naar welke verdieping (OpenStreetMap) | breedte, treden, en of het een roltrap is |
| Gangen, bruggen en tunnels | hartlijn en verdieping (OpenStreetMap) | breedte, en 6 meter per verdieping |
| Hal boven de sporen | dat er een is: trappen, paden en minstens vijf winkels bij elkaar | de omtrek |
| Winkels | naam, openingstijden en een punt (NS) | maat, kijkrichting en de laatste meters; schuift hij meer dan zo'n vier meter, dan staat er `geschat` |
| Poortjes, automaten, banken en borden | welke sporen bij een trap horen | dat ze er staan en waar |
| Liften | plek (NS) | welke verdiepingen: de vloeren die er boven elkaar liggen. De schacht schuift soms een paar meter |

Een lift die nergens past, staat er niet. Een brug of trap waarvan de kaart het vervolg niet kent, laten we weg.

Een winkel die niet binnen acht meter van zijn echte plek in de hal past, laten we weg. `gemist.winkels` noemt ze; in Utrecht zijn dat
vooral kiosken op de perrons en zaken in de gang naar de stad.

## Geschatte trappen

Heeft een perron geen bekende trap, maar gaat er wel een brug of tunnel overheen of onderdoor, dan komt daar één trap.
De plekken bij zo'n trap hebben `geschat: true`. Ze zijn er alleen om rond te lopen. Reisadvies en instaphulp gebruiken ze nooit:
die lezen de kaart zelf en niet deze wereld.

## Stand per station

Gemeten met de echte navigatie, zie `algemeen.test.ts`. "Zonder trap" geldt tussen de perrons onderling.

| Station | Perrons verbonden | Zonder trap | Geschatte trap | Niet te bereiken |
| --- | --- | --- | --- | --- |
| Utrecht Centraal | alle | ja | geen | |
| Amsterdam Centraal | op twee na | ja | geen | `perron:10` (14a, 15a) en `perron:15` (14b, 15b): een spoor snijdt het vlak op de kaart in stukken |
| Rotterdam Centraal | alle | ja | geen | |
| Den Haag Centraal | alle | nee, de bron kent één lift | één, op `perron:1` (spoor 1 en 2) | |
| Amersfoort Centraal | alle | ja | geen | |
| 's-Hertogenbosch | alle | nee, drie van de vijf liften passen niet | geen | |
| Schiphol | alle | nee, de liften passen nog niet | geen | |
| Houten | alle | ja | geen | |
| Culemborg | nee | nee | geen: het perron is te smal | beide perrons van elkaar |

## Bouwen zonder dat het beeld stilvalt

`werkStationswereld(...)` geeft hetzelfde station als `bouwStationswereld(...)`, maar in ruim duizend kleine hapjes. Roep elk beeld
`next()` aan tot je tijd op is. Bijna elk hapje duurt een paar milliseconden. Eén hap is groter, bij Utrecht en Amsterdam zo'n
150 tot 230 ms op de testcomputer: het maken van de vloeren in `src/lib/3d/navigatie`. In Delft is de fietsenstalling uit
`src/lib/3d/fiets` ook één hap, van ongeveer 80 ms.
