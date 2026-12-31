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
| Station en stadskantoor, Mecanoo | Verdeling van glas en lenspanelen: `station/delft/buiten`, naar foto's van de eigenaar. Vorm van het dak: Kadaster | Precieze tint van het glas |
| Nieuwe Kerk en stadhuis | Nagebouwd, zie "De Markt in Delft" hieronder | Kleuren zijn geschat |
| Oude Kerk | Hoogte van de toren, 75 meter, algemeen bekend | Kleur van de steen |
| Molen de Roos | Ronde stenen bovenbouw uit ongeveer 1760: <https://www.wikiwand.com/en/articles/De_Roos>. Stelling op 11,90 meter: <https://www.ruimtelijkeplannen.nl/documents/NL.IMRO.0503.BP0013-2002/tb_NL.IMRO.0503.BP0013-2002_9.pdf> | Kleur van steen en kap |

Alle kleuren in deze tabel staan daarom in de code als `geschat`, tot ze met foto's zijn vergeleken.
Google Street View en Google 3D gebruiken we niet: hun voorwaarden staan niet toe dat je er een 3D-model van maakt.

Vloeren staan in `docs/vloeren.md`.

### Huis van Delft

BAG-pand 0503100000036823, Houttuinen 6. De vorm van het Kadaster is een platte doos, dus die is verborgen; het gebouw staat in
`src/lib/3d/omgeving/bijzonder/huisvandelft/`.

- **Gemeten**: omtrek en plaats (BAG), een stijl om de drie meter en drie openingen van bijna 18 meter aan het plein (de omtrek in
  de BAG volgt de stijlen), en het dak op 20,6 meter (3D Basisvoorziening).
- **Afgelezen van twee foto's van de eigenaar**: de daklijn (`kruinen.ts`). Aan het water drie trapgevels met steeds smallere treden, op de
  zuidkop één, en langs het plein een lage zaagtand. De westkant staat niet op de foto's en is geschat. Zonnepanelen: luchtfoto.
- **Afgesteld op een foto**: het grijsblauw van de tegels. In de zon ligt het beeld dicht bij de gemeten kleuren (midden `#43709b`), in de
  schaduw is het nog iets blauwer.
- **Geschat**: de precieze maat van elke tree, de bovenranden van de grote openingen, de hoogte van de begane grond, de maat van de
  tegels, en welke ramen een middenregel of een loggia hebben. De bleke afdruk achter de grote ramen is verzonnen.
- **Let op**: de landelijke hoogtekaart helpt hier niet; die is gemeten toen alleen de fundering er lag.
- **Gewicht**: bijna 5.000 driehoeken in 3 tekenopdrachten, verder dan 420 meter 150 in 2. Eén tegelbeeld van 512 bij 512; samen ongeveer
  2,5 MB, waarvan 1,4 op de grafische kaart. Verder dan 3 kilometer bestaat het niet.

### Stationsplein

`src/lib/3d/omgeving/bijzonder/stationsplein/` legt het plein voor het Huis van Delft over de gewone straat heen.

- **Gemeten** (BGT): de omtrek van de bestrating, de zeven plantvakken met hun muurtjes, de stalen plaat en de plek van de bomen.
- **Geschat**: de verdeling in velden en hun kleuren (het soort patroon klopt, niet elk veld), de hoogte van de muurtjes (36 cm), en
  welke planten waar staan. In de winter zijn ze vooral bruin, van april tot en met september groen met gele bloemen.
- Je loopt om de plantvakken heen; ze gaan als hindernis mee met de bankjes en lantaarns.
- Drie tekenopdrachten: planten op het plein, planten in de tuin, en al het andere (plein, kades, bruggen en de tuin van het oude station samen).

**Kades en bruggen**, in dezelfde map:

- **Gemeten**: de treden van de twee zitkades (BGT), hun diepte van 1,57 meter in negen treden en de bolling van een halve meter in de
  brug (AHN), en de breedte van de houten stroken en het rode asfalt (luchtfoto).
- **Geschat**: het hek, de vorm van de ligstoelen en de leuning bij de trap.
- **Hoogtes**: het water ligt hier 2,25 meter onder de straat en het onderste pad 1,57 meter, allebei gemeten (AHN).
  Op de brug loop je over de bolling heen.
- **De Bolk**: vermoedelijk het hoekpand Buitenwatersloot 3; in de adressenregistratie heeft het een bijeenkomstfunctie. We
  vonden geen open bron, dus er staat geen naam op de gevel. De lichte kleur is geschat. Het dak is op de luchtfoto grijs, niet rood.

### Oude station (1885)

BAG-pand 0503100000029905, in `src/lib/3d/omgeving/bijzonder/oudstation/`, met de tuin erachter. De vorm van het Kadaster is verborgen.

- **Gemeten**: de omtrek (BAG), goten, nokken en torentje (AHN), de plantvakken, lichtkoepels en zitranden (BGT), en van de luchtfoto
  de luifel, de dakramen, de pergola en de tafels op het terras. De rand van een plantvak steekt 42 centimeter boven het pad uit (AHN).
- **Naar een beschrijving van foto's**: de verdeling van ramen, dakkapellen, banden en topgevel. Hun maten zijn geschat, net als de
  spits van het torentje, de zuiltjes op de topgevel, de hoogte van de pergola, de planten en de meubels.
- **De hoge tuin**: hij ligt 1,1 meter boven de straat (`TUIN_HOOG_M`, gemeten aan de voorkant in het AHN). `tuinbolling` geeft de hoogte
  van de paden en `opgangvloeren` de twee trappen en de helling langs de zuidgevel.
  Volgens de hoogtekaart ligt de tuin zelf ongeveer op pleinhoogte en zakt de straat ernaast weg. Zet dus `STRAATHOOGTE_DEEL` of
  `TUIN_HOOG_M` aan, nooit allebei.
- **Anders dan in het echt**: de naam van het restaurant staat er in eigen
  schrijfletters. Van de dunne boompjes op de kaart staat er één op de vier, want op foto's vallen er maar een paar op.
  Naar binnen kan niet; om de treden bij de ingang loop je heen.
- **Zitten**: op elke houten rand twee plaatsen (`tuinzitjes`), en aan het water zestien (`kadezitjes`). De bank aan
  de noordkant ontbreekt: die kijkt uit op de stoep, ruim een meter lager.
- **Gewicht**: het gebouw is 2.754 driehoeken in één tekenopdracht, 330 kB en zonder afbeeldingen. De tuin zit in de vorm van het plein;
  de planten erin zijn ongeveer 50.000 kleine driehoeken in één opdracht, 270 kB.

### Hotel en kantoor aan het Van Leeuwenhoekpark

`src/lib/3d/omgeving/bijzonder/blokken/`: hotel The Social Hub (BAG-pand 0503100000036715) en het kantoor ernaast (0503100000036329).
Dat het hotel op Van Leeuwenhoekpark 1 zit, staat in het BREEAM-NL-register. De vormen van het Kadaster zijn verborgen.

- **Gemeten**: de omtrek (BAG) en de hoogte van elk bouwdeel (AHN): de voet van het hotel 18 meter, de toren 33, het zuidelijke deel 27.
  Ook de binnenplaats van het hotel en de open zuidkant van het kantoor komen uit de hoogtekaart, op ongeveer een meter nauwkeurig.
- **Naar een beschrijving van foto's**: het raster van ramen, de kleuren, het hoge glas beneden en de plek van de naam.
- **Geschat**: de maat van een raam, hoe diep het ligt, en de lampen en meubels achter het glas. De letters zijn een gewoon lettertype.
- **Gewicht**: 152 driehoeken in één tekenopdracht, plus drie naambordjes met één beeld van 512 bij 64 (ongeveer 0,2 MB). De diepte van de
  ramen rekent de grafische kaart per beeldpunt uit.

### Park tussen hotel en kantoor

Paden, gras en bomen komen uit de grondkaart. `stationsplein/park.ts` legt lage betonnen zitranden precies op de smalle stroken om het
groen (gemiddeld 60 tot 70 centimeter breed). Hun hoogte (42 centimeter) en de openingen zijn geschat: op de hoogtekaart is dit nog een
bouwplaats. Drie banken van de kaart liggen op zo'n rand; daar ligt hout met een leuning en de losse bank vervalt. Of er in het echt een
trap of helling is, weten we niet, dus die staat er niet.

### Campus van de TU Delft

Code in `bijzonder/campus/`. Alles staat in meters rond het station en deelt één materiaal (`tekening.ts` tekent ramen, gras, lijnen en
de klok), dus het kost een paar tekenopdrachten en geen beelden, op het logo na.

- **EWI**: omtrek, hoogte (90 m) en de rode en grijze koppen uit OpenStreetMap. Banden, dak, klok en logo naar foto's op Mapillary. De
  laagbouw is de vorm van het Kadaster, afgekapt op 18 meter. Klokken lopen gelijk; het logo hangt aan de oostkant en geeft licht als
  het donker is. De precieze maat van de letters is geschat.
- **Bibliotheek**: dakrand uit de BAG, de kegel uit OpenStreetMap (24 m breed, top op 42 m; zijn plek uit de plattegrond van de architect), de helling van ongeveer 15% uit een
  beschrijving, trap en kleuren naar foto's van de eigenaar. Je kunt de trap en het gras nog niet op (`hindernissen.ts`).
- **SW2** aan de Stieltjesweg: omtrek en hoogte (63 m) uit OpenStreetMap, gevel naar een foto op Mapillary.
- **Sportvelden**: `velden.json` komt uit OpenStreetMap (soort, plek, maat). De lijnen hebben hun gewone maat en krimpen mee op een klein
  veld. Doelen, netten en lichtmasten staan op de gewone plek, niet op een gemeten plek.

### Voor het oude station

`oudstation/voorplein.ts` maakt van vier banken van de kaart lange houten banken, met zes vierkante plantenbakken ertussen en ernaast. Dat
ze er staan komt van een beschrijving van foto's. De plek van de banken is gemeten; de bakken en alle maten zijn geschat.

### Huizen rond het Stationsplein

`bijzonder/stationsbuurt.ts` geeft zeventien panden aan de overkant van het water en aan de tramstraat hun kleur en ramen. Vorm, hoogte en
dak komen van het Kadaster. Kleur, steen en ramen volgen een beschrijving van foto's; welk huis welke tint heeft, is geschat. De trapgevel
van het gele herenhuis staat er los bij (`trapgevel.ts`), want het Kadaster maakt er een dakkapel van. Plek, breedte en hoogte (14,9 meter)
zijn gemeten; de treden, banden en het raam zijn geschat.

## Straten

`maakBuitengrond` uit `src/lib/3d/omgeving/straat` legt echte grond in een cirkel van 150 meter rond de wandelaar. Daarbuiten ligt de
luchtfoto. Dit draait nog alleen op de proefpagina (`/proef.html?stuk=omgeving&grond=<adres>`).

```ts
const grond = maakGrond(midden, trapgaten, vraagBeeld);          // wacht tot grond.foto er is, anders missen de straten hun tint
const straat = maakBuitengrond({
  grond, midden, vraagBeeld, begin: [x, z],
  kaart: [...wegdelen, ...terrein],                               // zoals /api/wegdelen en /api/terrein ze geven
  openingen: [...station.gaten, ...station.vervangt],             // elke vorm mag, ook over elkaar heen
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
- De rijbaan ligt 8 centimeter onder de stoep. Die ligt op nul, want daar lopen mensen. De stoeprand is geschat; het water ligt 1,6 meter
  onder de straat, gemeten met de hoogtekaart (AHN) langs de Oude Delft. Bij het Huis van Delft is dat in het echt 2,25 meter.
- Ligt water ergens duidelijk dieper, dan staat dat in `straat/kaart/waterdiepte.ts`, gemeten met de hoogtekaart. Het peil moet onder een
  brug verspringen: in open water zie je dat als een muurtje. Ligt de grens op de kaart ernaast, dan knippen we het water onder de brug.
- Ook de voet van gebouwen en muren doet mee, anders vallen er gaten waar het 3D-gebouw smaller is dan op de kaart.
- Plekken van putten, kolken en bomen zijn echt; de maat van een boomspiegel is een gewone maat. Wegmarkering staat niet in de kaart.

## De Markt in Delft

`bijzonder/markt` bouwt het stadhuis en de Nieuwe Kerk na; de vormen van het Kadaster gaan daar weg (`weg` in `dt.ts`).

| Wat | Waar het vandaan komt |
| --- | --- |
| Omtrek, stand, pilasters en steunberen | Gemeten in de BAG (<https://service.pdok.nl/kadaster/bag/wfs/v2_0>) |
| Goten, nokken, schoorstenen, middentop, breedte van de torens per hoogte | Gemeten in het AHN, 0,5 meter (<https://service.pdok.nl/rws/ahn/wcs/v1_0>) |
| Waar baksteen, lichte en donkere steen in de kerktoren wisselen (42,5 en 63,5 meter) | Gemeten in de luchtfoto, die schuin genoeg hangt om de zuidkant te zien |
| Hoogte van de kerktoren, 108,75 meter | <https://oudeennieuwekerkdelft.nl/en/new-church/tower/history> (via een zoekmachine gelezen) |
| Bouwtijd 1618-1620, Hendrick de Keyser, beeld van Vrouwe Justitia, rode luiken | <https://en.wikipedia.org/wiki/Delft_City_Hall> (via een zoekmachine gelezen) |
| Standbeeld van Hugo de Groot, met HUGO GROTIUS op de sokkel: brons, Frans Stracké, 1886, sinds 2004 dichter bij de kerk | <https://delft.kunstwacht.nl/kunstwerken/pdf/359-hugo-de-groot> (via een zoekmachine gelezen) |
| Plek van het standbeeld (BGT); ruim vijf meter hoog met een lage trede eromheen (AHN) | Gemeten |
| Luifels en vakken met tafels aan de noordkant | Gemeten in de luchtfoto van PDOK (8 cm) |
| Breedte van elk huis (BAG), hoogte van goot en top aan het plein (AHN) | Gemeten |
| Waar een winkel of horeca zit | Gebruiksdoel in de BAG (`winkelfunctie`, `bijeenkomstfunctie`) |
| Nieuwe Kerk: blinde nis met lichte rand, twee raampjes, portaal met drie bogen, hoekstroken en kleuren; vorm van de sokkel en het opschrift van Hugo | Naar foto's van de eigenaar |
| Draaiorgel De Grote Reese: vorm, kleuren, namen en poppen naar foto's van de eigenaar; al het schilderwerk is zelf getekend | Maten, plek en speeltijden (8 tot 23 uur, ruimer dan echt) bedacht |
| Oude Kerk: nokken, goten, hoektorens en de spits die bijna twee meter naar de gracht helt | Gemeten (BAG en AHN) |
| Oude Kerk: ramen, nissen, galmgaten en klokken; de kapellen zijn vereenvoudigd | Geschat |
| Waag: breedte, goot en luifel | Gemeten (BAG en AHN) |
| Waag: indeling van de voorgevel; het gebouw erachter komt van het Kadaster | Geschat |
| Trap-, klok- of tuitgevel, gevelkleuren, meubels, parasols, plantenbakken, plek en grootte van de kerstboom | Geschat |
| Stadhuis: luiken en glas | Kleur gemeten op een foto van de eigenaar, bij bewolkt weer |
| Stadhuis: overal grijsbeige steen, donkere lijsten en pilasters, grijze toren met zwarte wijzerplaten, klokken achter klankborden | Naar een beschrijving van foto's van de eigenaar; kleuren en maten van deze onderdelen geschat |
| Stadhuis: hoogte van toren, middentop en schoorstenen | Gemeten (AHN); de gouden punten en de smeedijzeren kroontjes erop zijn geschat |
| Tafels bij de Waag, twee rijen fietsen langs het stadhuis | Plek gemeten in de luchtfoto van PDOK; aantal, meubels en parasols geschat |
| Groepjes met rieten stoelen aan de zuidkant, grijze parasols | Geschat, naar een beschrijving van foto's van de eigenaar |
| Wachters en Vrouwe Justitia | Eigen vormen uit `personage/beelden`; houding en maat geschat |
| Stadhuis: luiken naast de onderste helft, stenen kruizen, zware lijsten, middentop, breed en smal galmgat | Naar die foto; maten binnen de gevel geschat |
| Stadhuis: de gouden regel boven de balkondeur | Tekens zonder betekenis, want de tekst kennen we niet |
| Verdeling over sokkel en beeld, houding, beelden op het stadhuis, wapens, schelpen, krullen en maaswerk | Geschat |
| Maat en indeling van ramen, deuren, nissen, balkon en topstuk; alle kleuren | Geschat, naar een beschrijving van foto's van de eigenaar |

- `gevels/huizen.ts` heeft de maten van alle huizen; `dt.ts` geeft de gewone gebouwen dezelfde kleur. Er staan bewust geen zaaknamen.
  Zuidkant: het monumentenregister (RCE) noemt een klokgevel bij Markt 57 en 59, puntgevels bij 39 en een rechte lijst bij 27, 29, 43 en 65;
  nummer 53 heeft een hoog schilddak. Dat 61 donker is met lichte banden en 53 lichtblauw, is afgeleid uit een beschrijving van een foto van
  de eigenaar en de volgorde van de huizen; de andere kleuren zijn geschat.
  De noordrij staat 42 centimeter naar voren, want de goten steken daar uit. Bij drie huizen is de goot bewust hoger gezet dan gemeten,
  zodat de top geen ramen afdekt.
- Van november tot en met maart staan er minder tafels. De parasols staan het hele jaar open en klappen dicht als het regent. De kerstboom
  staat er van 6 december tot en met 6 januari.
- Terrassen bestaan alleen binnen 130 meter, fietsen binnen 90 en duiven binnen 50. Duiven vliegen op als je dichtbij komt, en
  zijn er 's nachts niet. Dat er fietsen tegen de lantaarns staan is geschat; de plek van die lantaarns komt uit de BGT.
- `hindernissen.ts` geeft de navigatie waar je omheen loopt: trap, portaal, standbeeld, draaiorgel, terrassen, fietsen en kerstboom.
- Van ver staat er een eenvoudige vorm. Binnen 230 meter ontstaat de fijne, in stukjes van ongeveer 3 ms per beeld (een telefoon doet er langer over); voorbij 290 meter gaat hij weg.
- Eén vorm heeft lagen (`vorm/lagen.ts`): kleine details zie je alleen van dichtbij, en van een afstand staat er iets eenvoudigs voor in de
  plaats. De schaduw komt altijd van de eenvoudige vorm. Wat buiten beeld ligt, wordt niet getekend.
- Van de stoelen (13 meter) en fietsen (7 meter) is alleen wat vlak bij je staat fijn (`vorm/veel.ts`). Doel: hooguit 60.000 driehoeken extra
  per beeld, met de schaduw meegeteld.
- Hugo de Groot heeft drie maten. De fijnste ontstaat pas binnen 6 meter en gaat na 9 meter weer weg (`kerk/hugoDichtbij.ts`).
- `zitplekken.ts`: op de brede plaat rond Hugo de Groot kun je op twaalf plekken zitten.
- Kleine details vloeien in ruim een halve seconde in en uit (`maakOvergang` in `vorm/lagen.ts`), zodat je niets ziet verspringen.
- `kramen/`: de weekmarkt, op donderdag. Dat de markt dan op de Markt staat is bekend; de uren (9 tot 17), de rijen, de soorten kramen en
  de kleuren zijn geschat. Of het marktdag is, beslist de wereld als je hem opent.
  Na vijven verdwijnen de waren vanzelf, ook als je er al bent; de lege kramen blijven staan, want daar loop je omheen. Het fruit, de kaas,
  het brood, de kleding en de strepen van het zeil zijn getekend in het materiaal (`tekenWaren.ts`), zonder losse stukken. Op de borden
  staat wat er te koop is, nooit een naam.
- Kopen op de markt: `kramen/aanbod.ts` zegt wat er in elk vak ligt en wat dat kost; op het kaartje (`tekenPrijs.ts`) staat dezelfde prijs als
  op de knop. Alle prijzen zijn verzonnen. `kramen/kopen.ts` zet bij de kramen vlak bij jou een kassa van Winkel neer (`winkel/kraam/`),
  alleen op een marktdag; na vijven zegt een kraam dat hij dicht is. Kleding kun je nog niet kopen.
  `kramen/aanreiken.ts` onthoudt welke verkoper jou iets aangeeft. De camera blijft buiten de kramen.
- Marktkooplui horen bij het personeel van Reizigers (`reizigers/markt/kooplui.ts`): hooguit acht, twee per soort waar, bij de
  dichtstbijzijnde kramen die je van voren ziet (`kiesPlek` in `kramen/verkoopplekken.ts`). Hun bewegingen komen uit `kraamwerk.ts` van Personage.
- Geluid (`wereld/klank/markt.ts`): klokken, orgel, vijf plekken met stemmen en servies, en duiven die koeren en opvliegen. Hoe druk een
  terras klinkt is geschat per uur; bij regen en in de nacht is het stil.
- `bastiaansplein/`: de 3D-straattekening en de kerstboom, naar foto's. De tekening is opnieuw getekend zoals je hem vanaf `KIJKPLEK` ziet
  en daarna over de grond uitgerekt (`perspectief.ts`); van opzij is hij dus vervormd, net als in het echt. De plek op het plein is geschat.
- `omgeving/kerst/` (1 december tot en met 6 januari): linten met een gouden bol boven grachten en winkelstraten, en lichtjes in de bomen.
  `plekken.json` is berekend uit gevels, grachten en straten van OpenStreetMap (ODbL); welke straten meedoen is geschat naar foto's.
- `beestenmarkt/`: de Beestenmarkt vol terrassen, het hele jaar. De vakken met tafels, de bomen en de namen komen uit OpenStreetMap
  (ODbL, 30 december 2026). Geschat: de paden ertussen, de meubels, de parasols en de naamborden. Op bijna elke stoel kun je zitten.
- `infoborden/`: tien bordjes bij bekende plekken in Delft, die je kunt lezen. Een nieuw bord is één regel in `lijst.ts`. Bordjes en plekken
  zijn bedacht, op vrije stoep volgens de BGT; de feiten zijn nagezocht. De proef leest elk bord vanaf een plek waar niets in de weg staat.
  Lees je een bord, dan gaat de camera ernaartoe (`wereld/gebruik/bordlezer.ts`); van dichtbij staat de tekst echt op het paneel.
- `blauwhart/`: Het Blauwe Hart (Marcel Smink, 1998) op de ronde plek aan de Oude Langendijk. Plek uit de BGT; vorm, maat (2,5 meter) en kleur
  geschat van foto's op Mapillary. 's Avonds gloeit het glas van binnenuit.
- `orgel/` is er binnen 150 meter. Muziek en poppen lezen allebei `orgelNu`, dus ze lopen gelijk. Het front is één eigen tekening van 1024 bij 512.
- Al het andere deelt één materiaal zonder plaatjes. Muren en daken gebruiken dezelfde tekening als de huizen eromheen (`teken.ts`).
- De klokken wijzen de Nederlandse tijd aan; de wijzers tekent de grafische kaart.
- De markt op een andere dag zien: zet in een browserproef de klok vast vóór het laden, met
  `page.clock.install({ time: new Date('2026-12-31T11:00:00Z') })`, een donderdag om 12 uur, en open dan de wereld van Delft.
- Bekijken: `/proef.html?stuk=markt` (zonder internet). Een test kijkt van alle kanten of er geen vlak binnenstebuiten staat.

## De Domtoren

Het Kadaster heeft hem als dichte doos. `bijzonder/ut.ts` bouwt hem na: plek, stand en breedte komen uit de omtrek in de BAG
(<https://service.pdok.nl/kadaster/bag/wfs/v2_0>), hoogten van de delen en kleuren zijn geschat. Drie huizen ertegenaan kregen van de
bron deels de hoogte van de toren; `hoogstens` zet ze terug.

Zo staan ook de Onze-Lieve-Vrouwetoren in Amersfoort en de Martinitoren in Groningen in `bijzonder/torens.ts`: de totale hoogte
is bekend, de verdeling in delen en de kleuren zijn geschat. Torens die in de BAG vastzitten aan hun kerk, zoals de Westertoren, zijn
nog niet nagebouwd: zonder de kerk zelf weg te halen kan de vorm van het Kadaster er niet uit.

## Daken als één geheel

Van bovenaf leken daken gescheurd. Gemeten in Utrecht en Delft, op 64 tegels: geen enkel gebouw heeft een gat in zijn dak, niet in de
bron en niet na onze bewerking. Het lag aan de kleur per vlakje. Nu geldt: tot 17 graden is een dak plat (`PLAT_VANAF`), en `rustigDak`
geeft een plat stukje op een huis met kap dakleer en een schuin randje op een plat gebouw geen pannen. Platte daken zijn grijs, want in de
volle zon worden ze anders wit. Vreemd gevouwen kappen komen uit de bron zelf; die laten we staan.

## Meteen op het station

De server moet na een herstart alles eerst zelf ophalen, en dat duurt lang. Daarom komen Delft en de stations waar je vandaar met de trein komt
(Delft Campus, Den Haag HS en Centraal, Schiedam Centrum en Rotterdam Centraal) met de website mee, elk als eigen bestand dat pas geladen wordt
als je erheen gaat: `src/services/omgeving/kaarten/<code>.json`, 96 tot 240 kB ingepakt, met de plattegrond, straten, water, groen, alles wat op straat staat (tot
420 meter van het station) en de namen van de zaken. `vasteKaart.ts` leest het; lukt dat niet, dan komt alles gewoon van de server.
- Openingstijden zitten er niet in, want die veranderen. De server krijgt 0,8 seconde om ze te geven; daarna gaat de wereld open met
  gewone tijden, en dat staat er dan bij.
- Vernieuwen, of een station toevoegen: `node scripts/omgeving/vasteKaart.ts DT`. Doe dit een paar keer per jaar; de datum staat erin.
- Het centrum, met de Markt en beide kerken, staat apart in `DT-centrum.json` (128 kB ingepakt). Het komt pas als de wereld al open is.
  Er staat alleen in wat `DT.json` niet heeft. Vernieuw ze daarom altijd samen: eerst `vasteKaart.ts DT`, dan
  `node scripts/omgeving/verreKaart.ts`.
- Gebouwen passen hier niet in: de tegels rond het station zijn samen ruim 9 MB. Die komen rechtstreeks van het Kadaster.
- De straat wacht niet op de luchtfoto. Eerst ligt hij er in gewone kleuren, daarna neemt hij de tint van de foto over.

## Nacht

Onder elke lantaarn ligt een lichtplek (`spullen/lichtplas.ts`) die de grond in zijn eigen kleur laat oplichten: één tekenopdracht voor
alle lantaarns samen. Staan lantaarns dicht bij elkaar, dan verdelen ze hun licht (`licht/deelLicht.ts`), zodat de straat nergens feller wordt
dan onder één lamp; vlak naast een lantaarn telt het licht uit de ramen niet mee. Het zijn geen echte lampen, dus een muur of bank naast de lantaarn licht niet mee op.

`spullen/gevellicht.ts` laat 's avonds zacht licht uit de ramen op straat vallen, langs elke gevel die aan straat grenst. Hoe fel dat per
huis is, is geschat. Het wordt pas gemaakt als het donker is: twee tekenopdrachten en 28.000 driehoeken in Delft met het centrum.

## Ramen die passen

De ramen liggen als raster op de gevel. `pand/muur/dichteVakken.ts` rekent per raam uit of het met wat muur eromheen helemaal past.
Past het niet, bijvoorbeeld onder een schuine dakrand, dan komt er geen raam. Dat gebeurt tot 750 meter van het station,
zo ver als je kunt lopen, dus ook op de Markt van Delft. `voegMuren.ts` maakt eerst één muur van de stukjes waarin de
bron een gevel knipt. Tot 300 meter kostte dit ongeveer 5% extra driehoeken en 19% extra rekentijd op de achtergrond. De stap naar 750 meter kost rond de Markt nog eens 14% driehoeken en 21% tijd (41 tegels, beste van drie keer).
In beeld blijft het onder de 200.000: Markt 141.000, stationsplein 144.000, oude gracht 173.000.
De maten van de ramen staan op één plek, in `raammaat.ts`, voor het rekenwerk en het beeld samen.

## Vakken

`vakken.ts` knipt elke gebouwtegel in vakken van ongeveer 1000 driehoeken, zodat alleen wordt getekend wat in beeld valt.
`schaduwbereik.ts` kiest per beeld wat er nodig is:
- Een vak doet alleen mee aan de schaduw als die kan vallen op de straat die je ziet, gezien de zonhoogte.
- Los dakwerk (schoorstenen, installaties) geeft vanaf de straat geen schaduw en is na 220 meter weg. Vanuit de lucht blijft het staan.
- Op straat telt alleen schaduw die door je beeld loopt, met aan elke kant 20 graden extra, want je draait sneller dan de schaduw.
  Een huis achter je doet dus alleen mee als zijn schaduw naar voren valt.

Straatmeubilair en leuningen geven tot 35 meter schaduw, in hun eenvoudige vorm (`spullen/licht/dichtbijSchaduw.ts`). Planten in de
perken zijn tot ongeveer 25 meter fijn. Het fotoblad onder de straat bestaat uit zo groot mogelijke rechthoeken.

Gemeten in de wandelwereld op 390 bij 844, alles meegeteld, met mensen, station en schaduw (`scripts/omgeving/gewicht.cjs.txt`):

| Plek in Delft | Driehoeken eerst | Nu | Opdrachten eerst | Nu |
| --- | --- | --- | --- | --- |
| Markt | 284.000 | 135.000 tot 151.000 | 119 | 98 tot 134 |
| Stationsplein | 505.000 | 146.000 | 187 | 215 |
| Oude gracht, naar het station | 534.000 | 165.000 | 192 | 204 |

"Eerst" is van vlak voor het lichter maken. Een deel van de winst komt van het lichtere stationsgebouw en de lichtere mensen.

Op straat staat bijna alles achter een ander huis. `zicht/` rekent dat uit zonder te tekenen: `dakraster.ts` onthoudt per tegel om de
twee meter hoe hoog het dak is, `horizon.ts` kijkt vanaf jouw plek rond hoe ver de huizen boven de grond uitkomen, en `verberg.ts`
laat weg wat er helemaal achter valt. Niet in een rijdende trein of onder een dak. Bij twijfel blijft iets staan.

Dat rekenwerk loopt in hapjes over ongeveer twintig beelden, vooruit in de richting waarin je loopt. Een antwoord telt tot 1,4 meter rond de
plek waarvoor het is uitgerekend. Ben je verder, draait de camera met een ruk of komt er een tegel bij, dan is er even geen antwoord en
wordt alles getekend: er valt nooit een huis weg, het beeld is dan alleen zwaarder. Bij 8 meter per seconde is dat ongeveer 5% van de
beelden, bij 10 ongeveer 20%, gerekend met 60 beelden per seconde.
Op een computer zonder grafische kaart kost het tijdens rennen meestal 0,1 en in 95% van de beelden hooguit 0,6 milliseconde, met losse
uitschieters rond 1. In één keer was dat 3 tot 5. Op een telefoon is het niet gemeten.

Van bovenaf zie je bijna alles tegelijk. Dan tekenen we een vak en zijn losse dakwerk in één opdracht (`groot` in `vakken.ts`).
Schuin boven de Markt scheelt dat 134 van de 363 opdrachten, met evenveel driehoeken.

Eerder gemeten, om de maat van een vak te kiezen: op 390 bij 844, met station, straat en schaduw, zonder mensen en straatmeubilair (duizenden driehoeken / tekenopdrachten):

| Plek | Hele tegels | 8000 per vak | 5000 (toen gekozen) | 3000 | Waarvan zonder gebouwen |
| --- | --- | --- | --- | --- | --- |
| Stationsplein | 1095 / 153 | 716 / 188 | 686 / 210 | 633 / 245 | 329 / 101 |
| Gracht | 893 / 111 | 528 / 155 | 505 / 168 | 466 / 215 | 101 / 62 |

Die meting stamt van voordat huizen achter huizen werden weggelaten. Sindsdien kosten kleine vakken op straat bijna geen extra opdrachten
(oude gracht: 199 bij 5000 per vak, 218 bij 1000) en schelen ze daar 78.000 driehoeken.
Grovere tegels ophalen helpt ook, maar dan verdwijnen er hele gebouwen in de verte.

## Waar een brug op de straat uitkomt

Op de kaart ligt de kademuur tussen een brug en de straat, een stoeprand hoger dan allebei. `straat/kaart/brughoofd.ts` laat het wegdek
eroverheen lopen, op precies de plek waar de loopvloer dat ook doet (`navigatie/vloeren/brughoofd.ts`). Komt de brug op een stoep uit,
dan ligt daar wel een band. De leuningen (`straat/kaart/leuningen.ts`) volgen voorbij de boog de waterkant tot op de straat, en tussen
twee bogen staat een dichte pijler. Op een brug smaller dan 3,5 meter zetten we geen fietsen. Dat er in het echt geen drempel ligt, is een aanname: de kaart kent geen stoeprandhoogtes.

De kaart van Delft bestaat uit "bij het station" en "verderop". Een gracht die van het ene naar het andere loopt staat verderop als
`elders`: getekend wordt hij maar één keer, maar bruggen en kades zien hem wel. Een "muur" op een brug is in de hoogtekaart maar 8 cm
hoog; dat is dus de stenen rand onder de leuning. Nog open: 34 van de 93 brugdekken in de binnenstad hebben op onze kaart geen wegdeel,
de meeste omdat ze ten oosten of noorden van de kaart liggen.

## Straatspullen

Bomen, lantaarns, bankjes, fietsenrekken, bakken en paaltjes staan op hun echte plek uit de BGT (`/api/buitenspullen`).
De fietsen in de rekken en langs de bruggen zijn los en verzonnen (`spullen/straatfietsen.ts`); je kunt ze meenemen, zie `docs/fietsen.md`.
Brievenbussen en ondergrondse containers (`spullen/buurtbakken.ts`) komen ook uit de BGT, en een paar brievenbussen van Mapillary. Voor
Delft: `NODE_USE_ENV_PROXY=1 node scripts/omgeving/buurtbakken.ts`, na alle kaartscripts. De BGT-soort `container` slaan we over: die
punten liggen vaak boven op elkaar. Welk afval in een container hoort, weten we niet.
Hoe ze eruitzien en hoe ze gedraaid staan weet de kaart niet:
- `plaats.ts` draait een bank of lantaarn naar het water of de rijbaan, en anders van de gevel af.
- Hoogte van een boom is een schatting: kleiner in de bestrating, groter in het gras. Het blad volgt de maand (`seizoen.ts`).
- Het meubilair gebruikt de modellen van het station en is samen één tekenopdracht. Bomen zijn er drie: vol, eenvoudig en plat.

Staat een boom, lantaarn of haltepaal tussen de camera en jou, dan wordt hij daar doorzichtig (`materiaal/doorkijk.ts`). Nieuw smal
materiaal op straat krijgt `metDoorkijk`; de camera hoeft er dan niet voor te verspringen. Gevels (`metDeurkijk`) en de trein
(`voegTreingatToe`) gebruiken dezelfde zichtlijn, elk met een eigen vorm (`materiaal/doorkijkvormen.ts`).

Gebruik: `straat.spullen.zet(plekken)` geeft de obstakels voor de navigatie terug. Roep daarna elk beeld `straat.spullen.ververs(camera)` aan.
Mag later komen dan de straat. Zonder bron is het antwoord leeg en blijft de straat zoals hij is.
Wat met water of muur aan twee kanten de weg zou afsluiten, wordt wel getekend maar houdt je niet tegen.

## Verkeersborden

`straatbeeld/` zet in Delft de echte verkeersborden neer, van het station tot en met de binnenstad en Noordeinde.
- Bron: het Nationaal Dataportaal Wegverkeer (NDW). Rijkswaterstaat geeft dezelfde gegevens uit onder CC0; de eigen licentietekst van
  NDW konden we niet openen. We vermelden de bron dus altijd.
- Bij ruim driehonderd borden in Delft staat in de bron alleen "uitgezonderd", zonder voor wie. Zo'n onderbord laten we weg. OpenStreetMap
  weet in welke straten fietsers en brommers tegen de richting in mogen (`oneway:bicycle=no`); dat kan het later aanvullen.
- `node scripts/omgeving/verkeersborden.ts` maakt `services/omgeving/straatbeeld/DT.json` (9 kB ingepakt). De app vraagt niets live op.
- **Uit de bron**: soort, getal, onderbord en plek. Zo'n 87% staat daar al op de stoep; de rest schuift naar de dichtstbijzijnde stoep,
  hooguit vier meter. Borden binnen 60 cm van elkaar hangen aan één paal. Staat er binnen een meter een lantaarn, dan hangen ze daaraan.
- `bearing` is de rijrichting van wie het bord leest, afgerond op een windstreek. Nagerekend met de rijrichting in het Nationaal
  Wegenbestand: van de 105 eenrichtingsborden langs hun straat klopten er 104. De lijn van de weg maakt de richting precies.
- Bij drie pijlborden (C4) noemt de bron de kant van de pijl. Is er opzij geen straat en rechtdoor wel, dan draait `kijktMetPijl` het bord.
- **Geschat**: maten en hoogte (onderkant op 2,2 meter). Zonecode `ZO` legt NDW niet uit; wij maken er een gewoon zonebord van.
- **Niet geplaatst**: onbekende codes, borden zonder het getal dat erop hoort, borden boven de weg, wat sinds 2021 niet meer gezien is,
  en codes waarvan we het plaatje niet zeker weten (zoals L4, L10 en C22a). Een kenteken op een onderbord slaan we nooit op.
- `beeld/borden.ts` beschrijft elk bord en `beeld/tekens.ts` de tekens. Een code erbij is daar één regel; draai daarna het script.
- Alle palen en borden samen zijn één tekenopdracht, plus één voor de schaduw.

### Stoplichten

- `NODE_USE_ENV_PROXY=1 node scripts/omgeving/stoplichten.ts` zet ze als `lichten` in hetzelfde bestand. Draai het na `verkeersborden.ts`,
  want dat maakt het bestand opnieuw.
- **Uit de bron**: de plek van de paal (BGT). Kijkrichting en soort (auto of voetganger) komen van herkende stoplichten op Mapillary, tot
  15 meter ernaast. Een paal zonder foto laten we weg, want de BGT telt ook palen zonder lamp. Zo blijven er 176 van de 253 over.
- **Geschat**: maten en tijden. `stoplicht/fase.ts` rekent uit welke lamp brandt; kruisende richtingen zijn nooit tegelijk groen.
- Auto's stoppen voor rood (`auto/verkeer/stoplicht.ts`) op straten uit `wegennet/`. Bussen, trams, fietsers en voetgangers letten er
  nog niet op. Fietslichten staan er niet: Mapillary herkent er te weinig.

## Rond station Delft: plein, gevel en kade

De kaart kent de vorm van elk stuk stoep, maar niet hoe het eruitziet. Dat komt van de luchtfoto's van 2022 tot en met 2025:
- `straat/kaart/stationsbuurt.ts` geeft het plein voor de gemeente klinkers in zandgele en rode banen (`baanklinker`). Twee banen samen zijn
  0,52 meter breed (gemeten) en lopen evenwijdig aan de gevel. Tegen de gevel aan de kant van het oude station liggen groenblauwe tegels.
- Een `zone` geeft een deel van een stuk grond een eigen vloer. De vorm moet bol zijn; een test bewaakt dat.
- `spullen/stationsbuurt/` zet neer wat de kaart niet kent: betonnen banken, ronde bakken, een lichtmast en vlaggenmasten. De plekken zijn
  van de foto's afgelezen, op zo'n 30 centimeter. De maten in de hoogte, de kleur van de vlaggen en wat er in de bakken groeit zijn geschat.
- Lantaarns op de westelijke kade staan op de kaart; alleen hun witte gebogen model kiezen wij.
- De kademuur langs het diepe water rond het station is van donkerrode baksteen (`kadesteen`).

Het stationsgebouw bestaat twee keer. In de wandelwereld tekent `station/delft` het, en dan is het gebouw van het Kadaster helemaal
onzichtbaar, ook als je wegvliegt en terugkomt. In alle andere beelden zie je het gebouw van het Kadaster, met `pand/glsl/lensgevel.ts`.
Verander je maten of kleuren van de een, pas dan de ander mee aan.

## De lage westkant van station Delft

In de app is de straat overal even hoog. In het echt ligt alles ten westen van het station lager. Gemeten in de hoogtekaart (AHN,
bij PDOK): het plein voor de ingang van NS ligt op 2,0 meter boven NAP, de trambaan en alles verder naar het westen op 0 tot 0,2 meter.
Het plein voor de gemeente loopt over ongeveer vijftig meter af, van 1,9 naar 0,1 meter.
- `straat/hoogte/straathoogte.ts` geeft de hoogte van de stoep op elke plek. `STRAATHOOGTE_DEEL` staat op 0: alles blijft vlak.
  De zitkades en bruggen bij het Huis van Delft liggen buiten dit gebied: daar verandert niets. De muren van het Huis van Delft, het
  oude station en het kantoor lopen 2,2 meter door onder de straat (`VOET_M`), zodat er dan geen kier komt.
- Zet hem pas op 1 als alles ermee rekent: grond en spullen, looproutes en hindernissen, trams, bruggen en kades, en het station.
- Sluit aan met `maakGolf` (`golf.ts`): `hoogte` voor een punt, `vouw` voor een vlak en `knik` voor een rand. Staat de hoogte uit, dan kost
  dat niets. Grond, stoepranden, spullen, licht, onze bruggen, de luchtfoto en gewone gebouwen rekenen er al mee.
- Een gebouw zakt in zijn geheel, tot het laagste punt van de straat eromheen. Met `opPlein` in `bijzonder/` blijft het staan.
- De foto onder de straat (`ondergrond.ts`) ligt vlak onder de rijbaan en alleen bij gewoon water dieper. `kelders.test.ts` loopt alle
  vloeren onder de grond van station Delft na, met de hoogte uit en aan.
- De meting staat in `delft.json`, om de tien meter. Vernieuwen: `python3 scripts/omgeving/straathoogte.py`.
- Onder gebouwen en water is niets gemeten; daar loopt de hoogte vloeiend door. De oude stad (tot 80 centimeter lager) doet niet mee.

## Voorgevels in het centrum en Hof van Delft

`bijzonder/binnenstad/` weet van ruim 5.000 huizen van voor 1946 iets over de voorgevel. De grens is die van de CBS-wijken Binnenstad en
Hof van Delft.

- **Gemeten**: aan welke kanten straat ligt en welke daarvan de straat van het adres is (BAG, BGT en Nationaal Wegenbestand), en of er
  een winkel of horeca in zit (gebruiksdoel in de BAG).
- **Uit het monumentenregister** (RCE, open data): bij ruim 400 huizen de soort top, pleisterwerk, soort ramen, aantal ramen of
  winkelpui, gelezen uit de beschrijving. Zinnen over de achterkant, zijkant en binnenkant tellen niet mee.
- **Geschat**: al het andere, zoals kleur, plek van de deur en ramen zonder beschrijving.
- Tot 1920 krijgt een huis een stoep, een kroonlijst of een topgevel. Uit 1920 tot 1945 krijgt het een brede witte goot, een luifel en
  ramen met glas in lood; dat is algemeen voor die tijd en op straatfoto's (Mapillary, CC BY-SA) met de wijk vergeleken.
- **Balkons, galerijen en luifels** (`uitstekend.json`, 77 gebouwen) staan er alleen waar een bron ze laat zien. Luifels: vorm uit de
  BGT, hoogte uit het AHN. Balkons: een vlak plateau voor de muur in het AHN. Galerijen onder een dakrand mist het AHN; daarom zijn de 72
  flats met de meeste woningen op de luchtfoto bekeken, en staan de 17 waar het duidelijk te zien was in `scripts/omgeving/flats.json`.
  Hoe een hek eruitziet, en de precieze plek van balkons uit `flats.json`, is geschat. Andere flats missen hun balkon dus nog.
- Vuil, regenpijpen, schaduw in het raamgat en balken boven ramen (`glsl/diepte.ts`) zijn aankleding, niet gemeten.
- Vernieuwen: `scripts/omgeving/straten.ts`, dan `voorkant.py` en als laatste `monumenten.py`. Vraag het wegenbestand altijd in kleine
  blokjes op: in één keer laat het ongemerkt de helft weg.

## Gekartelde gevels

De bron meet een voorgevel boven een winkel soms gekarteld, tot een meter naar achteren, met scheve strookjes dak ertussen. Die staken door
de muur. `pand/muur/recht.ts` legt zo'n gevel in één vlak. Een uitbouw met een muur evenwijdig aan de straat erachter blijft staan.
Een kleine luifel die scheef gemeten is, komt waterpas op zijn laagste punt te liggen.

## Winkels op straat

- `pand/glsl/winkel.ts` tekent op de begane grond een etalage met spullen op twee dieptes, een deur en een houten lijst. Er komt geen
  driehoek bij. Verder dan 35 tot 75 meter gaat het over in één kleur.
- Dat er een winkel zit, komt uit de bron of uit onze schatting. Wat er in de etalage ligt is verzonnen
  (`pand/glsl/waren.ts`: boeken, kleding, brood, planten of aardewerk, per winkel één soort); er staan geen namen op.
- Lamplicht valt op de spullen. Een egale gloed over de hele ruit maakte van elke pui een leeg wit vlak.

## Gebouwen op straathoogte

- Onze straat is overal vlak, de echte niet. `pand/hoogte.ts` zet elk gewoon gebouw daar precies op. De straat bij een gebouw is de
  middelste voet van zijn eigen buren. Begint een gebouw meer dan 3 meter hoger, dan blijft het hoog staan.
- `pand/ligging.ts` schat ook hoe hoog de straat in het echt ligt, maar alleen om de juiste tegels te laden. Een fout daarin verplaatst
  geen enkel gebouw: de groep zakt evenveel als de tegels stijgen.
- De tegelbibliotheek geeft een nieuwe plek alleen door als de hele groep verschuift. Geef zelf `updateMatrixWorld` aan elk stuk dat er
  later bij komt, anders staat het 43 meter te hoog. Zo zweefde heel Delft als de luchtfoto later kwam dan de gebouwen.
- Een aangeklede tegel is ongeveer zes keer zo groot als zijn bron en staat dubbel in het geheugen. `pand/pakIn.ts` geeft elk getal daarom
  niet meer precisie dan je ziet: 40 bytes per hoekpunt. Rond Delft scheelt dat 95 van de 231 MB, gemeten op de proefpagina.
- `loslaten.ts` gooit onze eigen kopie weg zodra de grafische kaart hem heeft. Na uitval van die kaart komen de tegels vanzelf opnieuw.
- Op een telefoon werkt bij het laden één pandrekenaar in plaats van twee, is de foto voor de straatkleuren 1024 pixels, en bereiden de
  straten zich om de beurt voor (`straat/beurt.ts`). Gemeten op een nagebootste telefoon, van twee keer laden: de top gaat van 1670 naar
  1405 MB, en het laden duurt niet langer. Op een echte telefoon is dit niet gemeten.
- Wordt de grens in `kijkbereik.ts` geraakt, dan verdwijnen alle gebouwen in plaats van een paar. Maak je tegels zwaarder, meet dan opnieuw.
- De bron levert elk gebouw twee keer: als echte vorm en als plat vlak op de grond. Dat platte vlak tekenen we niet: het dekte pleinen af
  waar een fietsenstalling onder ligt, zoals bij Rotterdam Centraal.
- Den Haag Centraal heeft in de bron geen stationshal. Die moet van de stationsbouwer komen.
- Op de proefpagina legt `straat=ja` dezelfde straten en bomen neer als de app.
- Stukken muur in hetzelfde vlak die elkaar niet raken, zijn aparte muren met een eigen raamverdeling (`pand/muur/voegMuren.ts`).

## Door een bekend gebouw naar binnen

`ingangen` in `bijzonder/` snijdt een echt gat in de gevel, met een lijst van natuursteen. De plekken
spreken we af met de stationsbouwer. De naad: tot en met de buitenmuur is het omgeving, alles daarbinnen is van de stationsbouwer.
Nu nergens in gebruik: Den Haag HS had zulke gaten, maar is sindsdien nagebouwd (`bijzonder/hollandsspoor`), met open doorgangen op dezelfde
plek. Zie [Den Haag HS](stations/den-haag-hs.md).

## Het centrum voorbij het station

De kaart van een station reikt zo'n 350 meter ver. In Delft loop je verder, naar de Markt en de Oude Kerk.
- `straat/ver/splits.ts` verdeelt de kaart: wat de stationskaart raakt hoort bij het station, de rest ligt verderop.
- `straat/kaart/pleinen.ts` kent de Markt: zandkleurige visgraat, 21 donkere banen, een lichte cirkel en lichte tegels. De plekken komen uit
  de kaart, de kleurverhouding uit de luchtfoto's van 2021 en 2024 (zonder kramen). De lantaarns met drie armen (`pleinlantaarn.ts`)
  staan op de plek van de kaart; hun vorm is nagemaakt naar foto's.
- `straat/bruggen.ts` geeft elke brug over water een gemetselde boog en een ijzeren leuning. Die vorm is geschat, net als de fietsen ertegenaan.
- Het water spiegelt een verzonnen rij gevels (`WATERSPIEGEL` in `vloermateriaal.ts`), niet de echte huizen: dat scheelt een tweede tekening.
- `straat/ver/verderop.ts` bouwt de straten daar pas als je er binnen 240 meter van bent, over de wijde luchtfoto, en ruimt ze
  voorbij 340 meter weer op. Bij het station kost het centrum dus niets.
- `services/omgeving/centrum/` heeft per station de bomen, lantaarns, bankjes en looppaden daar. Maken voor Delft:
  `node scripts/omgeving/verreSpullen.ts DT 1`, en daarna `verrePaden.py` voor de paden (uit OpenStreetMap via Overture, ODbL).
- De rest van de gemeente ligt in 66 stukken van zo'n 700 meter: `DT-wijk-<rij>-<kolom>.json` en drie hoeken. Samen 16 MB op schijf, maar
  een bezoeker haalt alleen op wat dichtbij is. Alleen deze vernieuwen: `wijkKaart.ts wijk- hoek-` (tien minuten).
- Ver van het station horen het raster om wegen te zoeken en de foto bij de wijk zelf: `plaats/stadskaart.ts` en `aarde/buurtfoto.ts`.
  Aan de grens van de gemeente zegt de app dat Delft ophoudt (`bijStadsrand`).
- Gebouwen komen in echte meters, de kaart rekent met een ronde aarde. `kaartschaal` in `spoor/wereld.ts` maakt die gelijk; zonder dat
  staan gevels op 750 meter al anderhalve meter naast de straat.
- `bijzonder/gesloopt.json`: gebouwen die nog in het 3D-model staan maar niet meer in het gebouwenregister. We tekenen ze niet, anders loop
  je er dwars doorheen. Vernieuwen met `scripts/omgeving/gesloopt.py`.
- De rest van het centrum en Hof van Delft ligt in acht stukken: `kaarten/DT-<naam>.json`, 60 tot 215 kB ingepakt, met de vakken in
  `src/services/omgeving/stadsdelen.ts`. `wereld/bouw/aanbouw.ts` haalt een stuk op binnen 220 meter en laat het los na 380 meter; het
  stuk bij tramhalte Noordeinde komt ook als je in de tram stapt. Alles tegelijk bouwen kost bijna 5 seconden rekentijd; een paar
  stukken kosten 0,1 tot 0,2 seconde in beeld (op een computer gemeten) en de rest gebeurt op de achtergrond.
- `breidUit` in `verderop.ts` legt het neer: de oude straat blijft liggen tot de nieuwe klaar is, en ver van het centrum bouwt hij het
  centrum niet mee. Lezen, bouwen, spullen en lampen gebeuren elk in een eigen beeld. Voor het lopen doen `wereld/plaats/aanbouw.ts` en
  `stadskaart.ts` hetzelfde, zodat er altijd vloer onder je ligt. `wereld/spel/wijken.test.ts` loopt drie rondes door de nieuwe buurten.
- Vernieuwen: `NODE_USE_ENV_PROXY=1 node scripts/omgeving/wijkKaart.ts` (twee minuten), na `verreKaart.ts` en `noordKaart.ts`. De
  looppaden van OpenStreetMap zitten alleen in het stuk bij Noordeinde.
