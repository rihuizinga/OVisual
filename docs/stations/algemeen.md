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
| Gevels, dak, kolommen en de naam boven de ingang | waar paden naar binnen gaan | hoogte, vorm van het dak, indeling van glas en kolommen |
| Winkels | naam, openingstijden en een punt (NS) | maat, kijkrichting en de laatste meters; schuift hij meer dan zo'n vier meter, dan staat er `geschat` |
| Poortjes, automaten, banken en borden | welke sporen bij een trap horen | dat ze er staan en waar |
| Incheckpalen op stations zonder poortjes | niets | dat ze er staan en waar |
| Perronkappen | de omtrek (PDOK) | hoogte, vorm, lampen en kolommen |
| Banken, borden en klokken op het perron | spoornummers, en waar 5a overgaat in 5b | dat ze er staan en waar |
| Liften | plek (NS) | welke verdiepingen: de vloeren die er boven elkaar liggen. De schacht schuift soms een paar meter |

De vorm van dak en kolommen en de naam op de gevel staan per station in `identiteit.ts`. Zonder naam daar blijft de gevel leeg.
Het golvende dak van Utrecht is gemaakt naar wat algemeen bekend is over het gebouw, niet naar tekeningen of maten.

Een kap die over minstens twee perrons ligt en langer is dan veertig meter, zoals in Amsterdam en Rotterdam, is het dak van een hele hal
(`perron/hallendak.ts`). De omtrek komt van de kaart. De hoogte, de bogen, het glas en de plek van de kolommen zijn een schatting; het
echte aantal bogen in Amsterdam is niet nagemeten. Verder dan zes meter naast de perrons houden we op: daar begint een ander gebouw, zoals
de hal van Rotterdam. In Den Haag ligt de grote kap vóór de perrons, boven de hal; die tekenen we nog niet.

Ligt er bij een lift maar op één verdieping vloer, dan leggen we op de andere een bordes van hoogstens achttien meter naar de
dichtstbijzijnde vloer (`lift/bordes.ts`). Dat is een schatting; de namen van die vloeren beginnen met `gang:bordes`. Naast een hal boven
het spoor doen we dat niet. Een lift die dan nog nergens past, staat er niet. Een brug of trap waarvan de kaart het vervolg niet kent, laten we weg.

Een winkel die niet binnen acht meter van zijn echte plek in de hal past, laten we weg. `gemist.winkels` noemt ze; in Utrecht zijn dat
vooral kiosken op de perrons en zaken in de gang naar de stad.

Kent de kaart onder een lift van een loopbrug helemaal niets, en ligt die plek naast de sporen, dan komt de lift op straat uit. Dat is een
schatting, zoals bij de twee buitenste liften van Delft Campus. De straat zelf legt de wereld: zonder de wereld loopt het bordes daar dood.

## Geschatte trappen

Heeft een perron geen bekende trap, maar gaat er wel een brug of tunnel overheen of onderdoor, dan komt daar één trap.
De plekken bij zo'n trap hebben `geschat: true`. Ze zijn er alleen om rond te lopen. Reisadvies en instaphulp gebruiken ze nooit:
die lezen de kaart zelf en niet deze wereld.

De trap loopt mee met een krom perron en is op een smal perron 1,40 of 1,80 breed in plaats van 2,40.

## Herstelde trappen

De verdieping van zes meter is een schatting. Op de kaart is een trap daar soms te kort voor, zoals alle trappen van Den Haag HS. Heeft een
perron geen enkele trap die klopt, dan laten we zo'n trap verder doorlopen over het perron (`bron/trapherstel.ts`). Waar hij begint en welke
kant hij op gaat komt uit de bron; de lengte is een schatting, dus ook daar staat `geschat: true`. Een schuin pad dat op de kaart halverwege
twee verdiepingen ophoudt, laten we weg.

## Welk spoor bij welk perron hoort

`bron/spoornummers.ts` volgt elk spoor vanaf zijn bordje op de kaart. Een perron krijgt het nummer als dat spoor er minstens 15 meter
binnen 3 meter langs ligt. Afstand tot het bordje alleen is niet genoeg: dan telt ook het spoor ernaast mee.

## Voorhal

Bij Den Haag HS ligt de hal op straathoogte in een gebouw naast de perrons (`voorhal/`). Dat gebouw, met muren en dak, tekent de
omgeving: `vervangt` blijft leeg. Wij tekenen de binnenkant en hangen de naam boven de deuren. `gaten` bevat de vloer van de hal.

| Den Haag HS | Waar het vandaan komt |
| --- | --- |
| Gevel en de drie voordeuren | BGT |
| AH to go en Starbucks: dat ze er zijn, openingstijden | NS |
| Plek van de winkels | NS voor Starbucks; AH to go is verschoven om te passen (`geschat`) |
| Dat er poortjes zijn | NS; aantal en plek zijn een schatting |
| Lift naar de tunnel | kaart en NS |
| Trappen naar de tunnel | dat je daar omlaag gaat staat op de kaart; plek, aantal en vorm zijn een schatting |
| Trapje naar spoor 1, hoogte, kleuren en grootte van de hal | schatting |

Etos, de kiosken op de perrons en winkels zonder plek in de bron ontbreken nog. In de tunnelwand onder de hal zit nog een smalle kier.

## Kopstation

In Den Haag Centraal houden de sporen op en ligt de hal voor de koppen van de perrons (`kophal/`). De grote kap op de kaart is de omtrek
van die hal. Daaronder ligt vloer tot aan de stootblokken en de perrons, en elke perronkop heeft een helling van 12,5 meter.

| Den Haag Centraal | Waar het vandaan komt |
| --- | --- |
| Omtrek van de hal, perrons en waar elk spoor ophoudt | kaart (PDOK) |
| Hoogte van de vloer, gelijk met de straat | schatting |
| Hellingen naar de perrons | schatting: bij ons ligt het perron een meter hoger dan de straat |
| Glazen gebouw van 120 bij 96 meter en 22 meter hoog, geopend in 2016 | [Benthem Crouwel](https://www.benthemcrouwel.com), Dezeen, ArchDaily |
| Dak van 218 ruiten van 8 bij 12 meter met licht in de balken, op acht kolommen met vier takken | dezelfde bronnen |
| Waar de kolommen precies staan, hun dikte en waar ze zich splitsen | schatting: een net raster, opgeschoven waar een spoor of helling ligt |
| Deuren in de lange zijwanden | plek: de voetpaden op de kaart; breedte en vorm: schatting |
| Poorten met spoornummers en vertrektijden aan de voet van de hellingen | schatting |
| Naam op de gevels: plek en vorm | schatting |

Het dak op de kaart en onze ruitmaat geven samen iets meer ruiten dan 218, omdat we langs de rand halve ruiten tellen.

| Hal: winkels en poortjes | Bron of schatting |
| --- | --- |
| Lage hal onder het kantoor aan de stadskant | omtrek: BAG; hoogte, plafond en pui: schatting |
| Brede ingang aan het plein, midden onder de naam | schatting; de kaart tekent alleen paden bij de hoeken |
| Welke winkels er zijn en waar ongeveer | NS; maat, kijkrichting en de laatste meters: schatting |
| Poortjes dwars door de hal, bij de zijdeuren en onderaan de trap van de tramhalte | schatting |
| Grote vertrekborden en kaartautomaten | schatting |
| Banken met groen en prullenbakken achter de poortjes | schatting: geen bron gevonden over het meubilair in de hal |
| Naam en poster op de achterkant en zijkanten van een winkel | schatting |

De opening in het kantoorgebouw, waar je van het plein onder het gebouw door de hal in loopt, staat bij de omgeving (`bijzonder/zh.ts`).

Rond het station liggen echte straten uit de kaart. Langs de gevel aan het plein loopt een voetpad. De rest van dat plein noemt de kaart
"erf": je ziet er bestrating, maar je kunt er nog niet op lopen.

Voor The Döner Company en YO! Sushi is naast de andere winkels geen plek vrij; die laten we weg. Achter in het station ligt op de kaart een
openbare brug met trappen naar de perrons. Of daar poortjes staan weten we niet, dus daar loop je nu zonder poortje naar binnen.

## Hellingen naar de straat

Komt een gang schuin omhoog tot de straat (`helling/`), dan gaat de straat daar open tot drie meter diep, met muren en een hek erlangs.
Dieper ligt er een dak op. Een proef loopt alle hellingen en trappen van twaalf stations na: nergens loop je door dichte bestrating.

Aan de achterkant van Den Haag HS tekent de kaart alleen een looplijn. De helling loopt daar tussen de twee winkelgebouwen uit 2022 door
(BAG, BGT); hoe breed en hoe steil hij is, is een schatting.

## Hellingen naar de straat

Komt een gang schuin omhoog tot de straat (`helling/`), dan gaat de straat daar open tot drie meter diep, met muren en een hek erlangs.
Dieper ligt er een dak op. Een proef loopt alle hellingen en trappen van twaalf stations na: nergens loop je door dichte bestrating.

Aan de achterkant van Den Haag HS tekent de kaart alleen een looplijn. De helling loopt daar tussen de twee winkelgebouwen uit 2022 door
(BAG, BGT); hoe breed en hoe steil hij is, is een schatting.

## Aangevulde perrons

De kaart laat perron weg waar een kiosk, trap of lift staat. Blijft er minder dan twee meter over, dan vullen we het aan tot de breedte
ernaast, hoogstens twintig meter lang en nooit over een spoor of trap. Komt een trap net naast het perron uit, dan ligt daar een bordes.
Dat zijn schattingen; de namen van die vloeren beginnen met `perron:aan` of `perron:bordes`.

## Nog niet te lopen

Kent de kaart geen weg tussen de perrons of geen weg naar buiten, dan geeft `bouwStationswereld` null. `meldReden` hoort waarom.

## Stand per station

Gemeten met de echte navigatie, zie `algemeen.test.ts`. "Zonder trap" geldt tussen de perrons onderling.

| Station | Perrons verbonden | Zonder trap | Geschatte trap | Niet te bereiken |
| --- | --- | --- | --- | --- |
| Utrecht Centraal | alle | ja | geen | |
| Amsterdam Centraal | alle | alleen niet naar `perron:15` (14b en 15b) | geen | |
| Rotterdam Centraal | alle | ja | zeven, op de perrons waar de kaart alleen een lift kent | |
| Den Haag Centraal | alle | ja, ook van en naar de straat, over de halvloer | één verlengde trap | |
| Amersfoort Centraal | alle | ja | geen | |
| 's-Hertogenbosch | alle | ja, ook van en naar de straat, over drie geschatte bordessen | geen | |
| Schiphol | alle | ja, over drie geschatte bordessen; van en naar de ingangen nog niet | geen | |
| Houten | alle | ja | één, waar de kaart alleen een lift kent | |
| Den Haag HS | alle | alleen naar `perron:3` en `perron:4` (spoor 3 tot en met 6) | zes verlengde trappen, twee in de hal en het trapje naar spoor 1 | |
| Delft Campus | alle | ja, tussen de perrons; twee liften gaan van de loopbrug naar de straat | geen | |
| Schiedam Centrum | alle met een spoor | alleen tussen `perron:2` en `perron:3` (spoor 2, 3 en 5) en de straat | één, op `perron:2` (spoor 5) | `perron:1`, een strook zonder spoor |
| Culemborg | alle | alleen `perron:0`, vanaf de straat; `perron:1` heeft in de bron geen lift | één, op `perron:0` (spoor 2) | |

Van de straat naar elk perron is er ook een weg met de trap, voor als een lift stilstaat; dat test `algemeen.test.ts` op elk station.
Kent de kaart bij een perron alleen een lift, dan komt er een geschatte trap (`overDeTrap` in `samenhang.ts`). In Rotterdam staan in de
kaart geen trappen tussen de passage en de perrons. In het echt zijn ze er wel, met roltrappen: plek, breedte en aantal zijn bij ons een
schatting, en er komt er nu één per perron.

Twee stations waar spoor 1 alleen een trap heeft, en waarom daar geen lift bij staat:

- Den Haag HS: NS noemt een lift op ongeveer 4 meter van dat perron. Bij ons gaat hij van de hal naar de tunnel. Of hij in het echt ook op
  het perron stopt, vertelt geen bron die we konden lezen.
- Schiedam Centrum: NS noemt vier liften. Twee ervan liggen ver van elke vloer op onze kaart, vermoedelijk bij de metro; die staan er niet.

## Spoor boven de straat

In Rotterdam noemt de kaart het perron verdieping 0 en de passage -1, terwijl de passage in het echt op straat ligt en het spoor erboven.
`bron/verdiepingen.ts` nummert dat om: passage 0, perron 1, loopbrug 2. Het geldt alleen onder de grote kap; de metro ernaast ligt wel
onder de grond en houdt -1 en -2. Elke trap gaat dezelfde kant op als in het reisadvies, dat zelf niet verandert.

Dit staat in de app nog uit. Eerst moeten de echte hoogte van het spoor, de straten eronderdoor en het spoor buiten het station kloppen.

## Bouwen zonder dat het beeld stilvalt

`werkStationswereld(...)` geeft hetzelfde station als `bouwStationswereld(...)`, maar in ruim duizend kleine hapjes. Roep elk beeld
`next()` aan tot je tijd op is. Bijna elk hapje duurt een paar milliseconden. Eén hap is groter, bij Utrecht en Amsterdam zo'n
150 tot 230 ms op de testcomputer: het maken van de vloeren in `src/lib/3d/navigatie`. In Delft is de fietsenstalling uit
`src/lib/3d/fiets` ook één hap, van ongeveer 80 ms.

## Kiosken op de perrons

NS noemt in de lijst van winkels ook Kiosken op een perron, met de sporen erbij ("Spoor 3/4") en meestal een plek. Die zetten we als los
huisje midden op dat perron (`algemeen/perron/kiosk.ts`); het huisje zelf en wat je er koopt maakt `winkel/station`.

- Uit de bron: dat hij er is, bij welke sporen, hoe ver langs het perron, en de openingstijden.
- Geschat: dat hij precies op de middenlijn staat, de kant waar het luik zit en de maat (2,8 bij 3,6 meter). Hij schuift hooguit 25 meter
  op om vrij te staan van trappen, liften en kolommen.
- Aan elke kant blijft 2,4 meter vrij, dus ook de geleidelijn, en voor het luik 4 meter voor de rij met daarna nog 1,5 meter. Past dat
  nergens, dan komt er geen kiosk: een smalle doorgang is erger. Ook niet als de kaart de sporen anders op de perrons verdeelt dan NS.
  Nu ontbreken er daardoor drie: spoor 3/4 en 5/7 in Utrecht en spoor 2 in Amsterdam.
- In Rotterdam geeft NS voor spoor 6/7 de plek van 3/4. Daar houden we dezelfde afstand langs het perron aan, met `geschat: true`.
- Zonder plek in de lijst, zoals in 's-Hertogenbosch en bij spoor 20/21 in Utrecht, laten we hem weg.
