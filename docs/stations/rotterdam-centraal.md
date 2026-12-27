# Rotterdam Centraal van buiten

De code staat in `src/lib/3d/omgeving/bijzonder/rotterdam/`. Alle maten staan in `maten.ts`. Station maakt de hal van binnen en de
onderkant van het dak boven de perrons.

**Spoorhoogte.** In de app liggen het spoor en de straat bij Rotterdam even hoog. In het echt ligt het spoor zo'n 4,4 meter hoger. Het
gebouw past ook zo: geen perron of spoor steekt door een wand (`past.test.ts`), alleen hangt de kap hoger boven de perrons dan in het echt.

## Gemeten
Hoogtekaart van Nederland (AHN, 0,5 meter) via PDOK. Hoogtes staan ten opzichte van NAP; de straat ligt daar op ongeveer -0,2.
- Het dak van de hal bestaat uit platte vlakken; die passen op ongeveer 5 centimeter. De punt ligt op 31,7 meter, de voet links op 10.
- De kap over de sporen: vlakke rand op 16,6 meter en 43 golven van 5,465 meter, met de ribben dwars op het spoor.
- De goten in het dak, de plek en hoogte van de zeven dakkappen, het schuine glazen dak op het plein en de negen haltekappen.

Kaart (BAG): de lijn van de glasgevel aan het plein en aan de westkant. Kaart (BGT): de omtrek van het donkere voetstuk onder de punt en
de muurtjes van de metrotrap. Luchtfoto (PDOK): de goten en het raster in het glazen dak.

## Naar foto's van de eigenaar
De eigenaar maakte foto's op het plein en vanuit de lucht. Die staan niet in de repo; we werkten naar een beschrijving ervan.
- De houten wand rechts van het glas, met dezelfde planken als de luifel, en daarnaast de brede band van staal met de ronde punt.
- Het lichte, rozebruine hout met twee roosters, het donkere spiegelende glas en de deuren met een blauwe balk.
- De letters "CENTRAAL STATION" en de klok van gouden streepjes, die de echte tijd aangeeft. Op de noordkant "Rotterdam Centraal".
- Het blauwzilveren dak, de vlekken zonnepanelen op de kap, de ingang van de metro en het glazen dak met zijn open, hoge kant.

## Uit open bronnen
- Ontwerp van Team CS: Benthem Crouwel, MVSA Meyer en Van Schooten, en West 8.
- Het dak boven de perrons lijkt op een kas; de noordgevel zet die vorm rechtop voort.

## Geschat
- Alle kleuren, en de maat van de stalen platen, ruiten, stijlen, roosters en letters.
- Hoeveel ingangen er zijn en waar ze precies zitten, en hoe groot de klok is.
- De hoogte van de vouw waar hout, plafond en staal samenkomen (26,2 meter), en hoe rond de punt is (straal 1,4 meter).
- Tot waar de linkervoet donker is (2,6 meter). De dakrand erboven is wel gemeten: 10 meter links, bijna 32 bij de punt.
- Waar de zonnepanelen liggen: de vlekken zijn verzonnen, alleen de soort vorm klopt.
- De open doorgang in de westgevel: op de kaart loopt daar een pad, maar hoe het er echt uitziet, weten we niet.
- Waar het teken van NS op de twee zijgevels hangt en hoe groot het is.
- Welke kant van de dakkappen van glas is, en hoe diep de vouwen in de noordgevel zijn.
- Dat het glazen dak op het plein bij de fietsenstalling hoort. Het bordje eraan is op de foto's niet te lezen en blijft dus leeg.
- De trap van de metro is getekend: de treden worden donkerder, maar de grond gaat niet echt omlaag.
- Wat er in glas en staal weerspiegelt: de lucht is die van nu, de huizenrij is verzonnen.
- Wat je achter het glas ziet (vloer, wand, plafond) is getekend en verzonnen, tot de echte hal er is.

## Weggelaten gebouwen
Vier panden van het Kadaster tekenen we niet, omdat ons gebouw er staat: 0599100100004981 (hal), 0599100100007430 (kap),
0599100000677221 (1969, vermoedelijk het metrostation) en 0599100000700024 (1957, onder de zuidrand van de kap).

## Nog te doen
Het werk aan stations buiten Delft ligt stil (besluit van de eigenaar, 27 december 2026). Wat er dan nog open staat:
- Het spoor 4,4 meter omhoog, met de hal eronder en deuren die opengaan. Nu is de hal leeg.
- Over het plein lopen. De straten staan in de app nog uit (`metStraten.ts`), dus je begint aan de westkant en gaat daar door een open
  doorgang naar binnen. Met de straten aan zijn twee perrons aan de noordkant (`perron:1` en `perron:2`) nog niet te bereiken, ook zonder ons
  gebouw. De hindernissen op het plein staan klaar.
- De bestrating: op de luchtfoto is het plein van warme, roze-beige steen, bij ons nog asfalt.
