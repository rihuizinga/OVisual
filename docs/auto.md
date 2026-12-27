# Auto's

`src/lib/3d/auto` zet auto's in de straten van Delft. De wereld maakt ze met `maakAutos` (`wereld/bouw/stationsdeel.ts`).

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
