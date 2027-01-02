# Stand van zaken

Eén bladzijde voor elke nieuwe chat. Wie iets uitbrengt, pauzeert of begint, werkt dit bestand in dezelfde ronde bij.
Bijgewerkt: 29 december 2026. Twijfel je, dan wint git: `git fetch` en kijk naar `origin/main` en `origin/bouw/*`.

## Afspraken van de eigenaar
- Antwoord kort, in gewoon Nederlands, zonder vaktaal. Stuur een beeld mee bij wat af is.
- Steden in detail: alleen Delft. Stations buiten Delft staan op pauze, behalve voor veiligheid en vastlopen.
- Je loopt en fietst overal, behalve op het spoor.
- Geen knoppen onderin; acties staan bij het ding zelf.
- Geen Google Maps of Street View. Mapillary mag, alleen als voorbeeld, met bronvermelding achter het vraagteken.
- Foto's van de eigenaar komen niet in deze openbare repository.
- Winkelnamen alleen als een open bron ze bevestigt; prijzen zijn speelgeld.
- Oude schermen (station in 3D, vliegen, meerijden) pas weghalen na akkoord.

## Klaar, moet nog naar main
Snelheidsmeter op de fiets, fietsen tot 50 km/u en autorijden tot 100 km/u.

Ook op 30 december uitgebracht: kerstverlichting in de binnenstad (`omgeving/kerst/`), en op het Bastiaansplein een kerstboom en de 3D-straattekening
(`bijzonder/markt/bastiaansplein/`). Te vragen: in welke straten hangt het echt, en ligt de tekening op de goede plek?
Op 30 december uitgebracht: de trein is dicht ("Binnenkort"), uitjes staan geel op de kaart, een knop onder het kaartje wisselt
tussen lopen, fiets, auto en bezem, drie pijlborden staan goed, en geluid klinkt ook met de iPhone op stil en komt terug na een telefoontje
of een andere app (`geluid/geluidssessie.ts`, `geluid/polsslag.ts`). Nog te kijken op de iPhone: of de bezem prettig stuurt en het geluid blijft.

Verder niets: alles wat af was, is op 28 december uitgebracht, ook de tussenverdieping van Delft zonder mozaïek (glas achter de trappen, warm
licht bij de stalling), met schermen bij de roltrappen die van twee kanten te lezen zijn en zonder bord midden op de vloer. Nog te vragen:
wat er op het zuidelijke blauwe bord staat. Alle agenten staan stil tot de eigenaar "ga verder" zegt.

Uitgebracht, nog te bevestigen op de iPhone van de eigenaar:
- Loopronde van 29 december: rustiger lopen en sturen, soepel naar een aangetikte plek, geen sprong meer op de trap, tussen de
  incheckpaaltjes en de lift in zonder gedoe, dichte draaideuren, een kortere vlucht aan het begin en geen haperingen meer om de paar
  meter. Een nieuw stadsdeel is meteen begaanbaar in plaats van pas als de hele stad is doorgerekend.
- Piano: na een liedje komt vanzelf het volgende, publiek praat niet door je spel heen en loopt weg bij veel fouten, en Für Elise is haalbaar.
- Piano in station Delft: er ligt meteen een willekeurig liedje klaar, en de noten glijden door een hoge, doorzichtige baan. Je speelt ze
  op het echte tempo, met licht en vonken als het raak is. Kijk of de effecten vloeiend lopen en of het tempo onder je vingers klopt.
- Laadscherm met één ring die volloopt, met eronder wat er nu gebeurt. Kijk of de ring bij de laatste stap niet te lang stilstaat.
- Geen muur meer voor de deuren van station Delft en geen vloer over de roltrappen: het kaartgebouw blijft weg, ook als de kleuren laat
  binnenkomen. Vliegen: loslaten is stilhangen en weer vliegen houdt je hoogte. Kijk vooral of de landing na het laden nu soepel is.
- Beginscherm weg: de app opent meteen in de wereld bij station Delft, en de reisplanner zit op de telefoon van je personage, linksboven.
  Kijk vooral of een station intypen op die telefoon prettig gaat. De stadswandeling begin je op de Markt, via de kaart of "Loop naar".
- Rondvaart in Delft met de Hugo de Groot, vanaf de steiger aan de Koornmarkt: `docs/boottocht.md`. Zelf sturen en een stem voor de gids
  zijn er nog niet.
- Minder geheugen tijdens een rit door de stad: de straatrekenaar slaat plekken over die je al voorbij bent, en op een telefoon stopt
  de oude rekenaar voordat een nieuw stuk stad begint. Treinverf heeft op een telefoon een kwart van de beeldpunten.
- Minder geheugen in de wereld: station, stallingen en winkels houden geen tweede kopie van hun vormen
  meer vast, op een telefoon is het tekenvel lichter, en sloot de telefoon de pagina af, dan begint de wereld de volgende keer minder
  scherp. Gemeten in Delft: 50 tot 80 MB minder. Verder te halen: treinen (zo'n 30 MB aan beelden
  per stuk), de route-rekendraad (80 tot 95 MB) en het vel met productetiketten.
- Heel Delft heeft straat, tot aan de grens van de gemeente. Huizen staan nu precies langs de straat en gesloopte huizen zijn weg, dus je
  loopt niet meer door gevels. Kijk vooral of een buitenwijk op tijd laadt als je er met de auto heen rijdt.
- Auto: botsen met deuken en rook, mensen vallen om, de gracht in, snelheidsmeter, harder rijden en witte achteruitrijlichten: `docs/auto.md`.
- Kaart van Delft met waar je bent, zoeken, pakketpunten en pijlen naar je doel: `docs/zoekkaart.md`. Kijk vooral of de pijlen in de auto
  prettig zijn. Te doen: DPD en GLS, daar is toestemming voor nodig.

## Nu bezig, in deze volgorde
1. Haperingen (`bouw/haperingen`, op `bouw/campus`): klaar om te proberen. Alle wachtrijen van de straat delen nu één stukje tijd per beeld
   (`navigatie/werk.ts`), een nieuw stuk stad wordt in hapjes gebouwd (`straat/ver/verderop.ts`), en een oude straat blijft niet meer in het
   geheugen hangen als de luchtfoto niet komt. Nog te kijken op de iPhone: rennen, fietsen, rijden en vliegen, en of de pagina niet herstart.
2. School (gebouwd, nog niet op een echte telefoon bekeken): beide locaties staan op de maten van de plattegronden, met de bouwset, stoffen,
   bomen en fietsen van het station en de stad (`src/lib/3d/school`, `src/features/leven/school`). Boven zijn de verdiepingen alleen te zien.
   De foto's en tekeningen van de eigenaar staan niet in de code. De meubels van de TU-bibliotheek komen nu uit dezelfde set.
   Mijn leven op de telefoon is vernieuwd: bovenaan één opdracht met "Wijs de weg", daaronder je levensdoel als weg en je eigenschappen als
   kaarten. Plekken en uitleg per opdracht staan in `src/lib/leven/wegen.ts`; het spel meet met dezelfde plekken.

## Op pauze, in deze volgorde oppakken
| Wat | Tak | Waar het staat |
|---|---|---|
| Rondleiding door Delft uitbreiden | geen | vijf haltes zijn op 28 december uitgebracht (`docs/rondleiding.md`). Later: Donderslag en Oostpoort als halte, Delfts blauw, een versie voor buiten |
| Treinrit afmaken | `bouw/trein` | Delft naar Den Haag Laan van NOI lukte op 27 december van instappen tot buiten; Den Haag HS nog niet. Te doen: deuren een vaste tijd open (in HS maar 9 s), "Uitstappen" ook als je in het gangpad staat, camera na het uitstappen niet omlaag, en bij een trein die nog moet komen niet "Je bent er" zeggen voor een dichte wand |
| Trein na lang wegblijven | `bouw/trein` | hij slaat nog geen stations over; de knop "Uitleg noodhamer" is onderaan afgesneden; half werk in `docs/halfwerk/treinrit.patch` op die tak |
| Fiets stelen en terugvinden | `bouw/fiets` | na het stelen ben je zelf 14 s niet in beeld; "Mijn fiets" stuurt je vanaf het plein door de poortjes; antwoorden aan de politie nog in de app bekijken |
| Bruggen in Delft | `bouw/omgeving` | 34 dekken staan nog niet op onze kaart; op de brede L-vormige brug bij (89, -543) ligt waarschijnlijk geen loopvloer |
| Grote kaart met meer beginpunten | `bouw/reisapp-kaart` | 382 stations en drie plekken in Delft; nog niet voor main. Vraag de eigenaar of de speldknop weg mag nu het ronde kaartje de kaart opent: in die lijst staan ook "Loop naar" en de liftkeuze |
| Lage kade van de fietsenstalling | `main` | uitgebracht: het verdiepte fietspad langs de gracht onder de twee bruggen door, met de ingang van stalling 1, een trap en hekken. Vragen aan de eigenaar: mag de geschatte helling naar het plein nu weg, en hoe kom je met een rolstoel vanuit de hal de stalling in? De twee bruggen over de gracht zijn nog van baksteen met een boog; in het echt zijn ze van beton met een glazen hek (hoort bij de straatkaart) |
| Straatkaart van Delft | `claude/clever-mayer-rza2zi` | gevels, balkons, auto's die in beeld blijven, rustiger lantaarnlicht, Het Blauwe Hart, tien infoborden en de trapgevels van het Huis van Delft zijn op 28 december uitgebracht. De straatkaart van het hele centrum en Hof van Delft is op 28 december uitgebracht. Brievenbussen, containers en stoplichten waar auto's voor stoppen zijn op 28 december uitgebracht. Daarna: wegmarkering, straatnaambordjes en steenkleur uit Mapillary (akkoord van de eigenaar). Ook: torens van de Jessekerk en de Oostpoort zijn afgeknot, en bij kale borden "uitgezonderd" kan OpenStreetMap zeggen voor wie. Het beeld `gracht` in `gewicht.cjs` zit op 228.000 driehoeken; de grens is 200.000 |
| Kat van Delft | `bouw/personage` | |
| Straatmuzikanten | `bouw/geluid` | half werk: de gitarist staat op de top van die tak |
| Scooters huren | `bouw/scooter` | ze staan er alleen nog |
| OV-fiets en Swapfiets | `bouw/fiets` | nog niet begonnen |
| Kaaswinkel aan de Markt | `bouw/winkel` | half werk in `docs/halfwerk/kaaswinkel.patch` op die tak; de winkels gebruiken er samen te veel geheugen mee |
| Toren Nieuwe Kerk beklimmen | `bouw/station` | |
| Laadscherm bij het stadhuis | `bouw/wereld` | trap en raamdetails verschijnen pas als je er al staat |
| Straatnaambordjes | `bouw/markt` | half werk in `docs/halfwerk/` op die tak |
| Knoppen in de Huiskamer: "Werk bij" en "Vraag samenvatting" | geen | alleen op verzoek; eerst uitzoeken hoe een knop goedkoop een chat wekt |

## Wie is baas over welke code
| Map | Tak |
|---|---|
| `src/lib/3d/omgeving` | `bouw/omgeving`; `pand/` en `straat/` nu `claude/clever-mayer-rza2zi`; `bijzonder/markt` is `bouw/markt` |
| `src/lib/3d/station` | `bouw/station`; de stalling is nu `claude/gifted-hamilton-fqcctd` |
| `src/lib/3d/wereld/bouw`, `src/features/wereld` | gedeeld: hier botst het vaak, dus eerst de nieuwste main samenvoegen |
| overige mappen | de tak met dezelfde naam |

## Nooit getest
Een echte iPhone door ons, en geluid door een mens.

## Bibliotheek van binnen (op de testsite)

De buitentrap, de hal, de vier vloeren in de kegel en het grasdak gebruiken nu dezelfde navigatie als het station.
De camera houdt rekening met de eigen muren. Binnen blijft het droog en klinkt het als een hal.
Er zijn zitplekken aan tafel en op de kleden, lezende studenten, picknickers en hardlopers. De schuifdeuren reageren aan beide kanten. De grashelling rechts van de trap blijft vrij.

Getest met de loopcode op een proefplein: van het plein naar boven en terug, naar het grasdak en terug, ook met de
overgedragen vloerhoogtes. Bij de vrije stoelen en kleden is gecontroleerd of de plek om op te staan vrij is.
Nog in beeld bekijken: de aansluiting op de ingeladen straat vanaf het Prometheusplein, camera, regen en geluid op de telefoon.
Bron voor de architectuur: [Mecanoo](https://www.mecanoo.nl/projects/project/27/library-delft-university-of-technology).

## Testomgeving op GitHub Pages

[Open de proefversie](https://rihuizinga.github.io/OVisual/test/) voor de TU Library aan het Prometheusplein.
Spelwijzigingen op bouw/campus werken de testsite bij na de snelle controle en de bouw.
Documentatie en workflowbestanden starten geen speltests. Bij alleen campuswijzigingen draaien de campusproeven.
Voor andere appbestanden selecteert Vitest de gerelateerde tests. Bij uitgave tellen ook de zware gerelateerde tests mee.
De uitgave vergelijkt met de laatste geslaagde publicatie van main. Alle tests handmatig draaien kan met npm run check.
