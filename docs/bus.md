# Bus in de wereld

Nu te proberen op station Delft: naar het busstation lopen, de bus zien komen, instappen, inchecken, meerijden en uitstappen.
Alles staat in `src/lib/3d/bus/`; `bussen.ts` is de ingang voor de wereld.

| Map | Wat |
| --- | --- |
| `halte/` | busstation Delft, haltepalen en borden, en de straat rond halte Bolwerk |
| `model/` | de bus van buiten en binnen; alle bussen delen hun vormen |
| `binnen/` | vloeren, stoelen en mensen in de bus, en lopen terwijl hij rijdt |
| `weg/` | de weg van en naar elk perron, en hoe hard hij waar rijdt |
| `rit/` | rijden, stoppen, deuren en knielen; welke bus er nu moet komen |
| `vloot/` | alle bussen samen: komen en gaan, instappen en meerijden |

## Afspraken
- Een bus komt alleen op een vertrektijd uit de bron. Is die er niet, dan komt er geen bus en zegt het bord dat eerlijk.
- Alleen EBS-bussen worden getekend; van een andere vervoerder kennen we de bus niet. Die ritten staan wel op het bord.
- De bus rijdt nooit door iemand heen, en houdt oversteekplaatsen dicht zolang hij eraan komt.
- Een rijdende bus verschuift geen vloeren in de wereld. Binnen lopen we op een eigen vloer die stilstaat (`binnen/navigatie.ts`).
- Lijn 61 neemt je mee naar halte Bolwerk. Andere lijnen wachten tot je bent uitgestapt.

## Geschat
Van welke kant een bus komt, hoe lang hij staat, hoe hard hij rijdt, de indeling van de stoelen, de verdeling van wit en rood, en
wie er al in zit. De bus volgt de vertrektijd, niet zijn gemeten plek op straat.

## Bekijken
- Los: `npm run dev` en dan `/proef.html?stuk=bus`.
- Tests: `npx vitest run src/lib/3d/bus`.
