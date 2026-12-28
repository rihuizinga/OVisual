# Bus en tram in de wereld

Nu te proberen op station Delft: naar de halte lopen, de bus of tram zien komen, instappen, inchecken, meerijden en uitstappen.
Alles staat in `src/lib/3d/bus/`; `bussen.ts` is de ingang voor de wereld.

| Map | Wat |
| --- | --- |
| `halte/` | busstation Delft, haltepalen en borden |
| `soort/` | wat een bus en een tram gemeen hebben: maten, deuren, stoelen, vloeren |
| `tram/` | de Avenio van HTM, de sporen, de rails en de perrons A, B en C |
| `model/` | de bus van buiten en binnen; alle bussen delen hun vormen |
| `binnen/` | vloeren, stoelen en mensen in de bus, en lopen terwijl hij rijdt |
| `weg/` | de weg van en naar elk perron, en hoe hard hij waar rijdt |
| `rit/` | rijden, stoppen, deuren en knielen; welke bus er nu moet komen |
| `vloot/` | alle bussen samen: komen en gaan, instappen en meerijden |

## Afspraken
- Een bus komt alleen op een vertrektijd uit de bron. Is die er niet, dan komt er geen bus en zegt het bord dat eerlijk.
- We tekenen alleen bussen van EBS en tram 19 van HTM; van de rest kennen we het voertuig niet. Die ritten staan wel op het bord.
- De bus rijdt nooit door iemand heen, en houdt oversteekplaatsen dicht zolang hij eraan komt.
- Een rijdende bus verschuift geen vloeren in de wereld. Binnen lopen we op een eigen vloer die stilstaat (`binnen/navigatie.ts`).
- Lijn 61 neemt je mee naar halte Bolwerk, tram 19 naar Leidschendam naar Prinsenhof en Noordeinde. De rest wacht tot je bent
  uitgestapt.
- Tram 19 naar Leidschendam vertrekt doordeweeks overdag van B, en op zaterdag en 's avonds van C (gezien op 26 en 28 december 2026).
  Bij C ligt het perron links, dus dan gaan de linkerdeuren open.
- Een tram buigt: elke bak heeft een eigen plek (`Rijstand`). Reken altijd met `naarWereld` en `naarBus`, nooit met één hoek.
- De straten bij Noordeinde zijn een los stuk (`DT-noord.json`). Het wordt opgehaald als je in zo'n tram stapt of in de buurt komt en gaat weg als je er niet
  meer bent (`wereld/bouw/aanbouw.ts`). De tram rijdt pas door vanaf Prinsenhof als het er ligt; tot dan kun je daar uitstappen.
- Noordeinde ligt op 1140 meter. Wie daar opstijgt, landt er ook weer: de wereld schuift pas mee als je verder dan 1000 meter weg
  bent én er geen straten meer onder je liggen (`wereld/waar/ligging.ts`).
- Zoek je een zitplaats, dan krijg je liefst een stoel aan het raam die vooruit kijkt en geen rugleuning vlak voor zich heeft
  (`binnen/stoelkeuze.ts`).
- De stoepen bij Bolwerk en Prinsenhof komen van de kaart van de stad, die vanzelf om je heen gelegd wordt. Kent die kaart de halte nog
  niet, dan wacht de bus en zegt hij waarom.
- Wat op het bord bij jouw perron staat, komt ook. Een rit gaat pas van het bord als hij weg is. Vertrekken er twee tegelijk van één
  perron, dan komen ze achter elkaar en wacht de tweede (`rit/planning.ts`, bewaakt door `vloot/rij.test.ts`). Kunnen we een rit niet
  laten zien, zoals tram 1, dan staat er "hier nog niet te zien" bij.
- Alles rijdt op de echte klok, ook bij weinig beelden per seconde (`src/lib/rekenen/inhalen.ts`). Lopen gaat dan wel langzamer.
- Bij het in- en uitstappen kijk je even door je eigen ogen (`vloot/deurgang.ts`). Zo gaat de camera nooit door een wand, een stang of
  de chauffeur, en na het uitstappen staat de straat in beeld.
- Na het uitstappen loop je een paar stappen door (`vloot/uitstap.ts`). "Instappen" komt pas terug als je weg bent geweest.
- Staat er op een perron een boom of lantaarn in de weg, geef paal, scherm of abri dan een eigen plek (`eigen` in `tram/halte.ts`).
- Met een fiets aan de hand kom je op elk perron, maar niet in de bus. Sta je stil naast
  de deur, dan zegt de app vanzelf dat je fiets eerst weg moet.
- Een bus wacht voor een fietser op de weg. Staat die acht tellen stil, dan rijdt de bus door en gaat de fietser opzij; zo komt niemand
  vast te zitten.
- Rails, haltes en ritten liggen op één hoogte. Ook in de gemeten straathoogte is het daar nul; `weg/straathoogte.test.ts` bewaakt dat.
  In het echt (AHN, 27 december 2026) ligt het busplein 10 tot 20 centimeter hoger dan het plein van NS, de trambaan bij de haltes 20 tot
  50 centimeter lager, en Bolwerk 2 meter lager.

## Geschat
Van welke kant een bus komt, hoe lang hij staat, hoe hard hij rijdt, de indeling van de stoelen, de verdeling van wit en rood, en
wie er al in zit. Bij de tram ook: waar de deuren en stoelen precies zitten, waar hij buigt, waar de voorkant stopt, en de palen en
abri's op de perrons. De echte tramperrons zijn hoger dan hier. De bus en de tram volgen de vertrektijd, niet hun gemeten plek op straat.

## Bekijken
- Los: `npm run dev` en dan `/proef.html?stuk=bus`, met `&tram` voor de tram.
- Tests: `npx vitest run src/lib/3d/bus`.

## Verder rijden: wat kan met de straten die er al zijn
Gemeten op 27 december 2026: de rijlijnen uit de dienstregeling, gelegd op onze drie kaarten van Delft.

| Lijn | Volgende halte | Ligt er straat? |
| --- | --- | --- |
| 33, 37, 64 | Krakeelpolderweg | ja, de hele weg (tot 860 meter) |
| 53 | Prinsenhof | ja; de weg voor de bus moet nog gemaakt worden |
| 61 | Hugo de Grootstraat, na Bolwerk | bijna: de kaart houdt na 750 meter op, vlak voor de halte |
| 60, 62, 63, 69 | Zuidpoort | bijna: na 600 tot 700 meter houdt de kaart op |
| 19 | Brasserskade, na Noordeinde | nee, daar is nog zo'n 850 meter straat voor nodig |
