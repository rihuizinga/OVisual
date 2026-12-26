# OVisual

Een treinplanner die laat zien waar je heen moet. Geen lijst met tijden, maar steeds het antwoord op
de vraag die je op dat moment hebt: welk spoor, waar instappen, hoe loop ik, wanneer eruit.

**[Open de app](https://rihuizinga.github.io/OVisual/)** – gemaakt voor je telefoon.

<img src="docs/beeld/nu.jpg" width="240" alt="Reisdetails: je trein gaat over 9 minuten, vertrek van spoor 5"> <img src="docs/beeld/vliegen.jpg" width="240" alt="De Domtoren in Utrecht van boven, in 3D">

## Wat kan het

- **Reis plannen** met trein, bus, tram en metro, met tussenstop, zonder trappen en met extra overstaptijd
- **Eén kaart met wat nu telt**, van ruim voor vertrek tot uitstappen ([plan](docs/wanneer-wat.md))
- **Wijzer in het camerabeeld** naar je spoor
- **Station in 3D** met echte sporen, perrons, trappen en gebouwen: loop zelf rond, zie jezelf de overstap
  lopen, tik op een trein en stap in
- **Rondlopen op station Delft** als je eigen personage, en uitzoomen tot je vliegt (in aanbouw)
- **Meerijden** met je eigen trein en **rondvliegen** boven heel Nederland

## Hoe het gemaakt is

Vite, React, TypeScript en three.js, met een kleine Hono-server die de NS-sleutel geheimhoudt.
Per functie één map, met grenzen die ESLint bewaakt: hoogstens 300 regels per bestand en 60 per functie.
De regels staan in [CLAUDE.md](CLAUDE.md).

```sh
npm install
npm run dev      # app op poort 5173, server op 3001; zet NS_API_KEY in .env
npm run check    # types, lint en tests
```

## Toegankelijkheid

Uitgangspunt is WCAG 2.2 AA. axe controleert de belangrijkste schermen in de tests. Alles wat je veegt kan ook met knoppen,
de treinen in 3D staan er ook als lijst, en de app werkt met grote letters op een smal scherm.
Er is nog niet getest met echte gebruikers ([nagespeelde test](docs/gebruikerstest.md)).

## Eerlijk over de grenzen

- Van treinen weet de app het meest. Bussen, trams en metro's kun je plannen, maar nog niet live volgen of in 3D zien.
- Hoeveel mensen er op een perron staan is een schatting. Zij en hun gesprekken zijn verzonnen, de treinen niet.
- Gevels en interieurs zijn nagemaakt. Waar een trein stopt is bij benadering.
- Dit is geen app van NS. Merken en logo's in de 3D-wereld zijn van hun eigenaren en staan er alleen omdat ze daar in het echt ook hangen.

## Licentie

[MIT](LICENSE) voor de code, niet voor de logo's in `src/lib/3d/merken`. Voor de gegevens gelden de voorwaarden van de bronnen.

## Bronnen

NS (reisinformatie), [Transitous](https://transitous.org/sources/) (bus, tram en metro), OVapi (haltes, CC0), Kadaster 3D Basisvoorziening en Locatieserver (CC BY 4.0), Beeldmateriaal.nl (CC BY 4.0),
© OpenStreetMap-bijdragers, Open-Meteo (CC BY 4.0).
