# Auto's

`src/lib/3d/auto` zet auto's in de straten van Delft. De wereld maakt ze met `maakAutos` (`wereld/bouw/autos.ts`).

## Geparkeerde auto's

- **Plekken** komen uit de parkeervakken van de kaart (BGT, `parkeervlak`). `plek/vakken.ts` past er auto's in: in een ondiep vak achter
  elkaar in de rijrichting, in een diep vak naast elkaar. Staat er geen parkeervak op de kaart, dan staat er geen auto. Daarom blijven
  autovrije straten leeg.
- **Nooit** op stoep, fietspad, trambaan, brug of busstation, niet tegen een boom of paal, en niet in de weg van onze bussen en trams.
  Alles daarvan is getest op de hele kaart (`plek/parkeer.test.ts`).
- **Geschat**: hoeveel vakken bezet zijn (80%), welke soorten en kleuren er staan (`plek/wagenpark.ts`), en waar een laadpaal staat.
- **Vast toeval per plek**: na elk bezoek staat er dezelfde auto.
- **Vormen**: vijf eigen modellen zonder merk (`model/maten.ts`). Een nieuw model is een regel maten.
- **Kentekens** hebben klinkers, en die staan nooit op een echt Nederlands kenteken. Zo is het nooit de auto van iemand.
- **Tekenen**: twee opdrachten voor alles samen. De drie dichtstbijzijnde auto's zijn fijn, de volgende negen gewoon, de rest grof.
  Gemeten op straat in Delft: 11.000 tot 24.000 driehoeken in beeld. De grens is 30.000.
- Bekijken: `/proef.html?stuk=auto&fijn=2` (0 is van ver, 2 van dichtbij).

## Zelf rijden

- **Instappen** kan bij elke geparkeerde auto, met de knop. Je stapt in waar je staat. Niet met een rolstoel of met een fiets aan de hand.
- **Sturen** gaat met hetzelfde vegen of dezelfde knoppen als lopen en fietsen: omhoog is gas, omlaag is remmen. Sta je stil en houd je
  omlaag vast, dan rijd je na een derde seconde achteruit, tot 25 km/u en met witte achterlichten. Gewoon 30 km/u, ver door vegen 50.
- **Snelheidsmeter** onder het kaartje. Tik erop en je mag harder: 60, en ver door vegen 100 (`features/wereld/auto/`).
- **Waar**: overal op straat, stoep, gras en brug (`rijden/ondergrond.ts`). Niet op treinspoor of door gebouwen, bussen, bomen en palen.
  Schuin tegen iets aan glijdt de auto erlangs. Staat hij ergens in, dan mag hij eruit als hij binnen drie meter weer vrij is (`rijden.ts`).
- **Botsen** (`rijden/ongeluk.ts`, `schade.ts`): een klap geeft geluid, deuken en later rook. Is de voorkant helemaal in elkaar, dan rijdt de
  auto niet meer. De deuken zitten in de stof (`model/autostof.ts`) en blijven als je uitstapt.
- **Mensen en fietsers** rijd je omver als je niet oplet (`rijden/aanrijding.ts`). Ze vallen, mopperen en staan na een paar tellen weer op
  (`wereld/val.ts`). Zonder bloed, en niemand raakt gewond. Het verkeer van de computer rijdt nog steeds niemand aan.
- **De gracht**: rijd je harder dan stapvoets over de rand, dan valt de auto in het water, drijft even en zinkt (`rijden/duik.ts`). Jij staat
  daarna weer op de kant. Een paal of hek houdt hem tegen.
- **Uitstappen** kan als je stilstaat en er naast de auto plek is, liefst op de stoep (`rijden/instap.ts`).
- De auto blijft staan waar jij hem neerzet. Houdt hij een bus of tram op, dan gaat hij terug naar zijn vak zodra je ver weg bent of zelf in
  de bus zit (`plek/neergezet.ts`).
- **Geluid** is zelf gemaakt: motor of zoemen, deur, richtingaanwijzer, claxon, klap, bons en plons.

## Rijdend verkeer

- **Wegen**: rijstroken en rijrichting komen uit het Nationaal Wegenbestand (Rijkswaterstaat, CC0), gelegd op de rijbaan van de BGT.
  Vernieuwen: `NODE_USE_ENV_PROXY=1 node scripts/wegennet/index.ts DT`. Dat schrijft `src/services/omgeving/wegennet/DT.json`; de app
  laadt het pas als je er bent. Zonder dit bestand rijdt er bij een station geen verkeer. In autovrije straten rijden geen auto's.
- **Geschat**: hoeveel auto's er rijden. Dat volgt het uur van de dag (`verkeer/drukte.ts`), met hooguit twaalf om je heen. In een straat
  waar twee auto's elkaar niet kunnen passeren, rijdt het verkeer één kant op; welke kant is een keuze van ons.
- **Voorrang**: op een kruising mogen bochten die elkaar raken niet tegelijk (`verkeer/voorrang.ts`). Wie het langst wacht, gaat eerst.
  Bus, tram en jij in je auto gaan altijd voor.
- **Mensen**: een auto remt voor wie op de weg staat of er zo komt, ook langs zijn zijkant (`verkeer/zicht.ts`), en stopt voor wie bij een
  oversteek staat. Blijf je staan, dan toetert hij één keer. In de proef steken honderden mensen blind over en wordt niemand
  geraakt. Wie binnen de remweg de straat op schiet, kan een auto niet ontwijken; onze voetgangers en fietsers doen dat niet.
- **Botsen**: jij loopt niet door een rijdende auto heen (`verkeer/navigatie.ts`), en sta je er toch in, dan kun je er altijd uit.
- **Komen en gaan**: auto's verschijnen en verdwijnen ver weg of buiten beeld.
- **Lampen** branden bij elke auto die rijdt, in het donker feller. Remlichten gaan aan bij remmen. De lampen verlichten de straat niet.
