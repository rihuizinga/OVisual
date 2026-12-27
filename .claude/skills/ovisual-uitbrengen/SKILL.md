---
name: ovisual-uitbrengen
description: Gebruik dit om afgerond werk in OVisual samen te voegen en online te zetten, of als iemand vraagt iets live te zetten.
---
1. Bundel alles wat klaar is in één ronde. Kijk per tak of hij past:
   `git merge-tree --write-tree --name-only <tak> origin/main | grep CONFLICT`. Botst hij, voeg dan eerst main samen op die tak.
2. Werk `docs/stand.md` bij op een van de takken: wat online komt, gaat uit de tabellen.
3. Start op de achtergrond en wacht op de melding, zonder tussendoor te kijken:
   `bash scripts/uitbrengen/uitbrengen.sh "<tak of commit>|<bericht in gewoon Nederlands>" ...`
   Het script werkt in een eigen map, laat GitHub alles controleren en zet pas bij groen `main` om.
4. `ONLINE` betekent dat main om is; de website volgt na een paar minuten. Open daarna de app één keer op 390 breed.
   Zeg pas "online" als de wereld zonder fouten opent.
5. `STOP` betekent dat er niets online is gegaan. Los de oorzaak op; sla de controle nooit over.
