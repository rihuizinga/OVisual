# De treinrit naspelen als reiziger

Alleen zichtbare knoppen, tikken en vegen; niets versnellen en niets uit het spel uitlezen.

1. `node baas.cjs <uitmap>` houdt één browser open op 127.0.0.1:4777 (Playwright moet te vinden zijn, bijvoorbeeld met `NODE_PATH`).
   Stop hem met `kill <nummer>`; dan sluit ook de browser. Laat hem niet staan: hij houdt een kern bezet.
2. `cat kijk.js opdracht.js | bash doe.sh` voert een opdracht uit. Eén opdracht tegelijk en hooguit 580 seconden. Breekt `doe.sh` af,
   dan loopt de opdracht in de browser gewoon door; wacht daar eerst op.
3. Openen: `await p.goto('https://rihuizinga.github.io/OVisual/')`, daarna `await s.knop(/Stap in de wereld/)`.
4. Handig: `s.knop(naam)`, `s.tik(x, y)`, `s.duim(dx, dy, ms)` (lopen), `s.kijk(dx)` (kijken), `s.kort(naam)` (tekst en foto), `s.fps()`.
5. `python3 blad.py <uitmap> blad.png foto1 foto2` legt foto's naast elkaar.
6. `QA_KAARTEN=<map> npx vitest run src/lib/3d/trein/halte/sporenbekend.test.ts` kijkt of een station zijn eigen sporen kent. Bewaar daarvoor
   `/api/plattegrond?station=RSW` als `RSW-plattegrond.json` in die map. Zonder map slaat de proef zichzelf over.

## Valkuilen

- Zonder grafische kaart haalden we 1,5 tot 2,3 beelden per seconde. De klok loopt echt, maar lopen en rijden gaan per beeld een
  klein stukje. Delft naar Den Haag HS duurde zo 27 minuten. Dat zegt niets over een telefoon.
- Een Intercity komt ongeveer twee minuten voor vertrek in "Loop naar". Kies de bestemming voluit; er kunnen er twee tegelijk staan.
- `s.knop` wacht tot een knop stilstaat. Bij trage beelden geeft dat soms een fout terwijl de tik wel aankwam: kijk naar de foto.
- Een veeg die op een gele knop begint, draait de camera niet. Begin ernaast.
- Zittend: veeg boven in beeld om te kijken. Een veeg rond de helft liet ons opstaan.
- "Uitstappen" staat er alleen vlak bij een open deur. Elders: "Loop naar" en dan "Perron", zolang de trein stilstaat.
