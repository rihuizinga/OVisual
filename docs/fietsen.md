# Fietsen

Alles staat in `src/lib/3d/fiets`; de ingang is `index.ts`. De Fiets-agent beheert die map.

## Gebruik

- `plaatsStalling(bouwStalling({ breed, diep, hoog, toeval, bezetting, huur }), { x, y, z, hoek })` geeft een stalling in wereldmaten:
  vloeren, hindernissen, dingen om aan te raken en waar je met de fiets mag komen. De open voorkant ligt op `z = 0`, naar binnen is `-z`.
  Onder 2,75 meter hoogte komen er geen bovenrekken.
- `bouwKelder(...)` is een hal met zuilen en nieuwere rekken (`goten.ts`); `verenig(eerste, tweede, voorvoegsel)` maakt van twee stallingen
  er één, met het voorvoegsel voor de plekken van de tweede. Zo heeft Delft de grote zaal, Antoni en stalling 2.
- `maakFietsen({ station, stalling, rijdbaar, loopbaar })` is je eigen fiets plus de huurfietsen. Zet `bedienbaar()` bij de andere knoppen
  en roep elke stap `ververs(sec, stuur, ik)` aan. Komt daar een houding uit, dan heb je een fiets bij je en stuurt de speler niet zelf.
- `rijdbaar` is `maakRijvlak({ ..., hoogteOp })` over de wegvlakken van de kaart, plus de vloer van de stalling. `hoogteOp(x, z)` geeft de
  hoogte van de grond; zonder is alles vlak. Waar de kaart niets zegt, kun je niet rijden.
- `volgRijroute(zoekRijroute(...))` laat andere fietsers rijden.

Zelf rijd je overal waar buiten grond ligt: ook over de stoep, een plein en de trambaan in de straat (`wereld/fiets/ondergrond.ts`,
`rijdbaar`). In de hal en de stalling loop je met de fiets; trappen, perrons en poortjes kunnen niet. Voor mensen op je weg rem je vanzelf.
Onder het kaartje staat dezelfde
snelheidsmeter als in de auto. Gewoon fiets je 16 km/u en ver door vegen 24; tik je op de meter, dan 30 en 50 (`rijden/krachten.ts`).
Heb je een fiets gepakt, dan stap je buiten op door gewoon vooruit te gaan. Stap je zelf af, dan loop je tot je weer op "Opstappen" drukt.
Sta je stil op de fiets, dan kun je hem ook meteen neerzetten. Andere fietsers en gezochte routes gebruiken `netjes` en `ruim`: daar telt de stoep als voetgebied, zodat ze op de weg blijven.

Kies je "Loop naar" met een fiets bij je, dan fiets je er vanzelf heen (`wereld/fiets/fietstocht.ts`): liever over fietspad en straat dan
over de stoep. Stuur je zelf, dan neem je het over. Het zoeken gaat in hapjes, verder dan 180 meter van het
station stuk voor stuk, en alleen over straten die er liggen. In de stalling moet je eerst zelf naar buiten.

Elke geparkeerde fiets kun je meenemen (`bezit/vanAnder.ts`): uit de stalling, en langs de straat via een `Fietsbron`
(`parkeren/straatrij.ts`; de plekken komen uit `omgeving/spullen/straatfietsen.ts`). Hij verdwijnt uit zijn rij en je hebt een echte fiets van
dezelfde soort en kleur. Is hij van een ander, dan heet dat "Fiets stelen" en gaat `bijDiefstal` af; bij je eigen fiets en een huurfiets nooit.
Zet je hem binnen 2,5 meter van zijn oude plek neer, of roept iemand `diefstal.teruggeven()` aan, dan staat hij weer in de rij en gaat
`bijTerug` af. Ergens anders blijft hij staan tot je de pagina of het station verlaat, met hooguit zes tegelijk. De fietsen op de Markt doen nog niet mee.

Heeft een station geen verhuur in een stalling, dan kunnen de huurfietsen buiten staan: `bouwHuurrij(plek)` geeft een rij van zes met
een bord. Waar dat is, staat in `wereld/fiets/huurplekken.ts` (nu alleen Den Haag HS). Zet er alleen een station bij waar NS een
OV-fietspunt meldt en echte straten liggen; de test controleert dat de hele rij op de stoep past.

Huren gaat in twee stappen: eerst inchecken, dan een fiets nemen; bij het inleveren check je vanzelf uit en zie je hoe
lang je hem had. Je hebt één huurfiets tegelijk; staat die nog bij een ander station, dan zegt de verhuur dat. Het inchecken staat los van de trein.

De eigen fiets staat in de browser onder `ovisual.fiets`. Een geleende huurfiets is na opnieuw laden weer terug.

## Wat we over de stallingen in Delft weten

Wegen, fietspaden en stoepen komen uit de BGT, laag `wegdeel`, via PDOK. Dat is nagekeken in de data zelf.

De rest komt alleen uit samenvattingen in zoekresultaten. De pagina's zelf konden we niet openen, dus **niets hiervan is bevestigd**:

- onder het Stationsplein ongeveer 5.000 plekken, met per rij het aantal vrije plekken; een tweede stalling van ongeveer 2.700;
  bronnen noemen verschillende aantallen;
- gratis, en stalling 1 en 2 dag en nacht open;
- rekken in twee lagen, en vanaf het fietspad zo de stalling in;
- OV-fietsen te huur bij het station.

Op foto's fietsen mensen over de oranje route in stalling 1, en staan ernaast borden om af te stappen. Zo werkt het hier ook: op de route
en de helling naar de Coenderstraat fiets je, in de gangen loop je met de fiets aan de hand. Zie `docs/stalling-delft.md`.

`bouwZaal(plan, { bezetting, huur, toeval })` bouwt een stalling met een eigen omtrek, zoals die in Delft; `bouwStalling` blijft voor een
rechthoekige. Bestaat het rek van een bewaarde fiets niet meer, dan staat hij in een ander rek.
