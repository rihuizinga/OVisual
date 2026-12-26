# Omgeving: waar komt het uiterlijk vandaan?

## Wat echt is en wat niet

De code houdt per gebouw bij waar kleur en materiaal vandaan komen (`herkomst` in `src/lib/3d/omgeving/pand/typen.ts`):

| Herkomst | Betekenis |
| --- | --- |
| `kaart` | Door iemand ingevuld in OpenStreetMap. Soms alleen een kleurnaam; die maken we steenachtig. |
| `luchtfoto` | De tint van het dak uit de luchtfoto. Het soort dak blijft een schatting. |
| `bron` | Met de hand vastgelegd uit een bron die hieronder staat. |
| `geschat` | Afgeleid uit bouwjaar, maat en vorm, of met de hand gekozen zonder dat er al een bron bij staat. |

Voor de meeste gevels geldt `geschat`. Ramen, deuren, goten, schoorstenen en installaties op daken zijn altijd nagemaakt.

## Databronnen

- Vorm, bouwjaar en plek van gebouwen: Kadaster, 3D Basisvoorziening en BAG, via PDOK (CC BY 4.0).
- Tint van daken: luchtfoto van Beeldmateriaal Nederland via PDOK (CC BY 4.0).
- Kleur en materiaal van sommige gebouwen: OpenStreetMap (ODbL), via Overture Maps uitgave 2026-12-16.0.
  Staat in `server/osm/pandkleuren.json.gz`: gebouwen binnen 700 meter van een station. Op veel plekken, zoals Den Haag Centraal
  en Driebergen-Zeist, heeft niemand iets ingevuld.

## Bekende gebouwen in Delft

| Gebouw | Bron | Nog niet nagekeken |
| --- | --- | --- |
| Oude station, 1885 | Bouwjaar, architect en stijl (Posthumus Meyjes, neo-Hollandse renaissance): <https://en.wikipedia.org/wiki/Delft_railway_station> | Kleur van steen, banden en dak |
| Station en stadskantoor, Mecanoo | Glazen panelen met lensmotief en een geperforeerd dak, volgens zoekresultaten over het ontwerp | Tint van het glas |
| Nieuwe Kerk | Hoogte van de toren, 108,75 meter, algemeen bekend | Materiaal per deel van de toren |
| Oude Kerk | Hoogte van de toren, 75 meter, algemeen bekend | Kleur van de steen |
| Molen de Roos | Ronde stenen bovenbouw uit ongeveer 1760: <https://www.wikiwand.com/en/articles/De_Roos>. Stelling op 11,90 meter: <https://www.ruimtelijkeplannen.nl/documents/NL.IMRO.0503.BP0013-2002/tb_NL.IMRO.0503.BP0013-2002_9.pdf> | Kleur van steen en kap |

Alle kleuren in deze tabel staan daarom in de code als `geschat`, tot ze met foto's zijn vergeleken.
Google Street View en Google 3D gebruiken we niet: hun voorwaarden staan niet toe dat je er een 3D-model van maakt.

Vloeren staan in `docs/vloeren.md`.

## Straten

`maakBuitengrond` uit `src/lib/3d/omgeving/straat` legt echte grond in een cirkel van 150 meter rond de wandelaar. Daarbuiten ligt de
luchtfoto. Dit draait nog alleen op de proefpagina (`/proef.html?stuk=omgeving&grond=<adres>`).

```ts
const grond = maakGrond(midden, trapgaten, vraagBeeld);          // wacht tot grond.foto er is, anders missen de straten hun tint
const straat = maakBuitengrond({
  grond, midden, vraagBeeld, begin: [x, z],
  kaart: [...wegdelen, ...terrein],                               // zoals /api/wegdelen en /api/terrein ze geven
  openingen: [...trapgaten, randVanStationsvloer],                // elke vorm mag, in meters rond het midden
});
scene.add(grond.groep, straat.groep);
straat.volg([x, z]);                                              // elk beeld; rekent pas opnieuw na 25 meter
voet.y = straat.hoogteOp(x, z);                                   // stoep 0, rijbaan 8 centimeter lager
straat.opruimen();
```

- Bron: BGT van het Kadaster. `grondsoort.ts` kiest de vloer bij wat de kaart weet; is de bestrating onbekend, dan komt er een gewone tegel.
- De tint per stuk komt uit de luchtfoto, behalve waar die in de schaduw ligt. In de laatste 30 meter van de
  cirkel loopt de vloer over in de foto. Stoepranden en putten staan er alleen tot 60 meter.
- Stoepranden en kademuren staan waar twee buren op een ander peil precies dezelfde zijde delen. Dun grenzen daarom altijd samen uit
  met `vereenvoudig` uit `src/lib/wegen/grenzen.ts`; doe je dat per vlak, dan ontstaan er kieren en verdwijnen de randen.
- De rijbaan ligt 8 centimeter onder de stoep. Die ligt op nul, want daar lopen mensen. De hoogte van de stoeprand en het water zijn geschat.
- Ook de voet van gebouwen en muren doet mee, anders vallen er gaten waar het 3D-gebouw smaller is dan op de kaart.
- Plekken van putten, kolken en bomen zijn echt; de maat van een boomspiegel is een gewone maat. Wegmarkering staat niet in de kaart.

## Vakken

`vakken.ts` knipt elke gebouwtegel in vakken, zodat alleen wordt getekend wat in beeld of in de schaduw valt. Drie vakken van midden tot
rand is de middenweg tussen driehoeken en losse tekenopdrachten. Gemeten op het stationsplein van Delft, 390 bij 844, met schaduw:

| Vakken van midden tot rand | Driehoeken | Tekenopdrachten |
| --- | --- | --- |
| niet geknipt | 798 duizend | 88 |
| 2 | 462 duizend | 221 |
| 3 | 378 duizend | 314 |
| 4 | 352 duizend | 442 |
