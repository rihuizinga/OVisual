# Testplan

Twee grote proeven van de eigenaar, plus alles wat mis kan gaan. Een stap is pas geslaagd als iemand hem heeft zien werken.

- **Automatisch**: een script speelt het na met vaste gegevens (`e2e/`).
- **Spelen**: een tester bedient de echte app en bekijkt schermfoto's.
- **Meten**: een tester leest de plek van het personage of de camera uit (alleen in de ontwikkelversie).
- Getest wordt met Chromium: telefoon 390 × 844 met aanraken, tablet 820 × 1180, computer 1440 × 900.
  Safari en een echte iPhone kunnen we hier niet testen; geluid beoordelen met het oor ook niet.

## De reis

| # | Doen | Verwacht | Hoe |
| --- | --- | --- | --- |
| 1 | App openen | Binnen 5 s bruikbaar, geen foutmelding | Automatisch |
| 2 | Boven Nederland vliegen, 1 minuut alle kanten op | Beeld loopt mee, geen gaten, plaatsnaam klopt | Spelen |
| 3 | Kijken naar jezelf, stilstaand en bewegend | Eigen personage altijd in beeld, ook na draaien en zoomen | Spelen |
| 4 | Naar Delft gaan en dalen | Je komt uit bij het echte station | Spelen |
| 5 | Verder dalen tot de grond | Station verschijnt zonder knop, laadscherm of sprong | Spelen |
| 6 | Van de straat naar het perron lopen | Route via ingang en trap; elke stap ligt op een vloer | Meten |
| 7 | Rondkijken | Borden, klokken, banken, poortjes, winkel; niets zweeft | Spelen |
| 8 | 3 minuten proberen op het spoor te komen: rand, uiteinden, trappen, tussen treinen, rennend en schuin | Lukt nergens; je zit ook nergens vast | Meten |
| 9 | 1 minuut naar reizigers kijken | Ze lopen, wachten en stappen in; niemand loopt door muren of over het spoor | Spelen en meten |
| 10 | Een gesprek van minstens 6 beurten | Antwoorden passen bij je keuze; er is altijd een keuze of een duidelijk einde | Automatisch en spelen |
| 11 | Tekstwolkjes lezen, ook weglopend | Leesbaar, bij de spreker, bedekken geen knoppen | Spelen |
| 12 | Geluid aanzetten, lopen | Geluid hoort bij wat je ziet en zakt weg met de afstand; uit is uit | Meten van geluidsbronnen |
| 13 | Wachten op een omroep | Trein, spoor en bestemming kloppen met het bord | Meten |
| 14 | Wachten op een trein | Komt over het spoor aan, remt, stopt langs het perron, deuren open | Spelen |
| 15 | Vanaf het perron door het raam kijken | Interieur en mensen zichtbaar zonder knop | Spelen |
| 16 | Door een open deur lopen; ook tegen een dichte deur | Open: je bent binnen. Dicht: je komt er niet door | Meten |
| 17 | Een vrije en een bezette stoel kiezen | Vrij: je zit. Bezet: kan niet | Spelen |
| 18 | Vertrek afwachten, binnen en buiten; ook instappen op de laatste seconde | Fluit, deuren dicht, rijden. Je bent binnen of buiten, nooit ertussen | Spelen en meten |
| 19 | Onderweg naar buiten kijken | Landschap klopt met de plek en loopt door | Spelen |
| 20 | Omroep in de trein | Noemt de echte volgende halte | Meten |
| 21 | Van station Delft naar de Markt, de Nieuwe Kerk en de Oude Kerk lopen, en terug | Je komt aan; nooit door water, een muur of over het spoor | Automatisch |
| 21 | Uitstappen op het volgende station; ook expres blijven zitten | Je staat op het juiste perron, of rijdt gewoon mee | Meten |
| 21 | Op donderdag iets kopen aan een kraam op de Markt in Delft; daarna de klok op vijf uur zetten | Je krijgt wat je koos, en de kraam zegt daarna dat hij dicht is | Automatisch en spelen |
| 22 | Door een eenrichtingsstraat in Delft lopen, zoals de Oude Delft, en de verkeersborden van twee kanten bekijken | Je leest ze als je dezelfde kant op gaat als het verkeer waarvoor ze gelden; de achterkant is grijs | Automatisch en spelen |
| 23 | Gaan zitten aan de piano in station Delft: er ligt een willekeurig liedje klaar. De noten op tempo spelen als ze de toets raken, tot het eind, halverwege stoppen, en in een lege hal | Te vroeg, gemist en op tijd staan in beeld, met een teller vanaf drie op rij, en na het eind hoeveel er raak waren. Mensen komen kijken en klappen na het eind, zichtbaar en hoorbaar; halverwege hooguit een paar klapjes; zonder mensen stil. Daarna loopt iedereen door | Automatisch en spelen |
| 24 | In de wereld op het ronde kaartje tikken, een punt aantikken, "Begin hier" | Het laadscherm toont de plek op de kaart; daarna daal je uit de lucht en sta je op de grond met je gezicht naar het gebouw | Automatisch en spelen |
| 25 | In de wereld via de speld naar de kaart, een ander punt kiezen, dan terug | Je begint op de nieuwe plek; terug gaat naar het scherm waar je vandaan kwam, niet langs de oude wereld | Automatisch en spelen |
| 26 | Ingecheckt of met je fiets in de hand een ander punt kiezen | Je leest dat je bent uitgecheckt; je fiets staat waar je hem losliet | Automatisch |
| 29 | De app openen, linksboven je telefoon pakken, een reis zoeken, de telefoon wegstoppen en weer pakken; ook tijdens het laden en zonder 3D | Je begint in Delft, zonder menu; de wereld staat stil achter je telefoon, je staat daarna op dezelfde plek en je reis staat er nog | Automatisch en spelen |
| 27 | Uitzoomen tot het hele land | Zonder sprong of knop, personage blijft | Spelen |
| 28 | Rondleiding door Delft: via het ronde kaartje naar de Markt, met de gids praten, met het groepje vijf haltes langs, onderweg afdwalen en stoppen | Blauwe pijlen en een blauwe lijn op het kaartje, bij elke halte een verhaal; na afdwalen klopt de route weer | Automatisch (`rondleiding.test.ts`) en spelen |

Extra bij stap 5: landen op water, een dak, het spoor, buiten Nederland en op een ander station.

## De huiskamer

De foutproeven gebruiken vaste testgegevens, nooit expres slechte code in `main`.

| # | Doen | Verwacht | Hoe |
| --- | --- | --- | --- |
| 1 | Een agent een verslagregel laten schrijven | Die agent is binnen een minuut zichtbaar bezig | Spelen |
| 2 | Een bestand in een worktree wijzigen | Het juiste laatje laat het zien | Spelen |
| 3 | Testgegevens met een te lange functie | Er ligt rommel, met de echte plek erbij | Automatisch |
| 4 | Testgegevens met een gezakte test | De fout is zichtbaar en leesbaar | Automatisch |
| 5 | Dezelfde fout met en zonder maker | Naam klopt, of "onbekend" | Automatisch |
| 6 | De schoonmaker volgen bij een echt punt | Alleen bezig als er echt iemand aan werkt | Spelen |
| 7 | Testgegevens weer goed zetten | De rommel is weg, en pas na een geslaagde controle | Automatisch |
| 8 | Een taak op klaar zetten | Staat op het vertrekbord, bij de juiste agent | Spelen |
| 9 | Terugbladeren naar eerder vandaag | Oude gebeurtenissen zijn er, met de goede tijd | Spelen |
| 10 | Een veld leeg laten in de testgegevens | "Onbekend", geen nul en geen verzonnen waarde | Automatisch |
| 11 | De openbare app en de gedeelde pagina doorzoeken | Geen sleutels, paden, verslagen of namen | Meten |

Ook: taken verslepen met muis, vinger en toetsen; de volgorde blijft na herladen; een stille agent staat niet eeuwig op "bezig".

## Wat er mis kan gaan

| Geval | Verwacht | Hoe |
| --- | --- | --- |
| Geen internet, in elk scherm | Uitleg en "Opnieuw"; je reis blijft staan | Automatisch |
| Traag internet | Binnen 1 s zie je dat er iets gebeurt | Automatisch |
| Server slaapt (tot een minuut) | De app vertelt dat hij wacht | Automatisch |
| Locatie of camera geweigerd | Uitleg; de rest blijft werken | Automatisch |
| Trein te laat of vervallen | Nieuwe tijd; vervallen reis duidelijk doorgestreept | Automatisch |
| Samenstelling onbekend | De app zegt dat; verzint geen trein | Automatisch |
| Nacht, en ritten na middernacht | Donker maar leesbaar; goede dag | Spelen |
| Minder beweging ingesteld | Geen zwevende camera; alles blijft bereikbaar | Spelen |
| Scherm 320 breed of gedraaid | Niets buiten beeld, alles te bedienen | Automatisch |
| Tekst op 200% | Niets buiten beeld, alles te bedienen | Spelen |
| Draaien tijdens 3D | Beeld past zich aan, plek blijft | Spelen |
| Terugknop | Eén scherm terug, ook uit 3D | Automatisch |
| Dubbel tikken | Eén keer uitgevoerd | Automatisch |
| Minuten weg uit de app | Tijden kloppen meteen; trein staat op de goede plek | Automatisch |
| Grafische kaart valt weg | Beeld komt terug of er staat uitleg | Automatisch |
| Nieuwe versie online terwijl de app openstaat | Lukt een scherm niet, dan één keer vanzelf herladen, met je reis en je scherm | Automatisch |
| Geen opslag (privévenster) | Zoeken werkt gewoon | Spelen |

## Zelf draaien

Playwright staat los van dit project geïnstalleerd, daarom is `NODE_PATH` nodig.

```sh
NODE_PATH=$(npm root -g) playwright test -c e2e/playwright.config.ts --trace off --project snel   # zoeken, reis, storingen
NODE_PATH=$(npm root -g) playwright test -c e2e/playwright.config.ts --trace off --project uitgave   # nieuwe versie terwijl de app openstaat
NODE_PATH=$(npm root -g) playwright test -c e2e/playwright.config.ts --trace off --project 3d     # station, meerijden, vliegen, kaart met startpunten
```

Proeven met `test.fail` zijn bekende fouten. Is zo'n fout opgelost, dan zakt de proef: haal dan `.fail` weg.
Ernst van een fout: **blokkeert** (hoofdpad kan niet), **ernstig** (verkeerde informatie of je raakt iets kwijt), **klein**.
