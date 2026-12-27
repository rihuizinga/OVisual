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
  omlaag vast, dan rijd je na een derde seconde achteruit. Gewoon 30 km/u, ver door vegen 50 (`rijden/rijden.ts`).
- **Waar**: overal op straat, stoep, gras en brug (`rijden/ondergrond.ts`). Niet op treinspoor, in water of door gebouwen, bomen en palen.
  Schuin tegen iets aan glijdt de auto erlangs; vast kom je niet te zitten.
- **Niemand wordt aangereden**: `rijden/voorzichtig.ts` kijkt langs de bocht die je stuurt en remt op tijd, ook voor waar iemand straks is.
  Voetgangers en fietsers gaan om de auto heen, bus en tram remmen ervoor.
- **Uitstappen** kan als je stilstaat en er naast de auto plek is, liefst op de stoep (`rijden/instap.ts`).
- De auto blijft staan waar jij hem neerzet. Houdt hij een bus of tram op, dan gaat hij terug naar zijn vak zodra je ver weg bent of zelf in
  de bus zit (`plek/neergezet.ts`).
- **Geluid** is zelf gemaakt: motor of zoemen, deur, richtingaanwijzer en claxon.
