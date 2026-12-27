---
name: ovisual-begin
description: Gebruik dit aan het begin van elke nieuwe chat of opdracht in OVisual, voordat je iets bouwt of wijzigt. Laat zien wat andere chats en agents al doen, zodat werk niet dubbel of tegenstrijdig wordt.
---
1. Lees `docs/stand.md`, en alleen het document in `docs/` dat bij de opdracht hoort.
2. Kijk wat er echt gebeurt (één opdracht):
   `git fetch -q --prune; git log -1 --format='main: %h %cr %s' origin/main; git for-each-ref --sort=-committerdate --count=12 --format='%(refname:short) %(committerdate:relative) %(subject)' refs/remotes/origin/bouw refs/remotes/origin/controle`
3. Heb je `list_sessions`, kijk dan één keer welke sessies met "OVisual" in de titel draaien.
4. Raakt de opdracht een onderdeel waar een tak voor is, werk op die tak verder. Is daar het laatste uur aan gewerkt of
   draait er een sessie voor, begin dan niet: vraag die sessie of zeg het tegen de eigenaar.
5. Voeg eerst de nieuwste `origin/main` samen met de tak.
6. Zeg de eigenaar in twee zinnen wat je gaat doen en wat blijft liggen. Zet het onderdeel in `docs/stand.md` op je
   tak op "bezig" en push meteen, zodat een andere chat het ziet.
7. Bouw zelf. Start alleen agents volgens "Zuinig werken" in `CLAUDE.md`.
