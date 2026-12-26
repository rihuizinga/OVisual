# Schermfoto's van de trein

Proefpagina: `npx vite` (poort 5311 met `WEB_PORT=5311 PORT=3311`), dan `/proef.html?stuk=trein&type=virm_4`.
De pagina tekent alleen als er iets verandert; verander je zelf een stand, roep dan `proef.kijk(van, naar)` aan.

- `node schot.cjs <type> <uitmap> '[["naam", "js"], …]' [extra query]`: foto's met Playwright. Leest tekeningen van NS uit `beeld/<type>.png`
  naast het script. Die map maak je zelf en zet je nooit in git.
- `wc.sh <type> <uitmap>`: zeven foto's in en om het toilet. `coupe.sh <type> <uitmap>`: negen foto's van alles wat je in de wagon kunt gebruiken.
  `ronde.sh <uitmap>`: negen vaste beelden.
- `plak.py uit.png <kolommen> <foto's…>`: legt foto's naast elkaar.
- `tel.js`: plak in de pagina; telt tekenopdrachten en driehoeken.
- `rit.cjs`: Meerijden met een echte rijlijn en een gekozen trein, vanuit elk uitzicht.

`node vertrek.cjs <uitmap> <vast|nadert|geen> [seconden tot vertrek] [seconden kijken]` speelt in het echte scherm van Meerijden
een vertrek uit Delft na, met nagemaakte posities, en schrijft op wat het paneel zegt.

`node deuren.cjs <type> <uitmap> UT:7,HT:3,EHV:1` maakt foto's van een tussenstop: aankomen, deuren open, deuren dicht en wegrijden.

`node instappen.cjs <uitmap> [seconden tot vertrek] [spoor] [hoe lang kijken] [conducteur]` laat in Delft een trein binnenrijden, iemand instappen
en andere treinen vertrekken; de eigen trein wacht op hem.

`node meereis.cjs <uitmap> [spoor]` rijdt vanuit Delft mee naar het volgende station en stapt daar uit, doorgespoeld en met foto's onderweg.

`node geheugen.cjs <delft|rand|rit> [poort] [uitmap]` meet met `geheugenteller.js` hoeveel geheugen de app gebruikt op een telefoonscherm: staand
in Delft, lopend naar de rand van de kaart, of tijdens een rit naar Rotterdam. Het telt gevraagde bytes; een echte telefoon rondt af.
In de pagina geeft `gpu.lijst()` alle beelden op de grafische kaart, de grootste eerst.
