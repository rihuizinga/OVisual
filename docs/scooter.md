# Huurscooters

Alleen in Delft. `src/lib/3d/scooter/` heeft de scooter zelf en waar hij staat, `src/lib/3d/wereld/scooter/` zet hem in de wereld.
Bekijken: `/proef.html?stuk=scooter` (met `open=1` voor de koffer en `ver=1` voor de eenvoudige vormen).

## Wat we weten en wat geschat is

De site van de gemeente en die van de verhuurders konden we op 27 december 2026 niet openen. "Gelezen" betekent hier: in de samenvatting
van een zoekmachine, niet op de pagina zelf. Kijk dit na voordat je er iets anders op bouwt.

| Wat | Waar het vandaan komt |
| --- | --- |
| felyx en Check hebben elk een vergunning voor 100 scooters | Gelezen, delft.nl |
| In de binnenstad eindig je een rit alleen op de Paardenmarkt, de Nieuwe Langendijk, een deel van het Vesteplein en de oostkant van de Westvest bij nummer 143 en 305. Er staan geen borden | Gelezen, delft.nl |
| Tijdelijk stilzetten mag ook ergens anders; de huur loopt dan door | Gelezen, delft.nl |
| Rond de stations zijn stukken waar je niet mag parkeren | Gelezen, delft.nl; de precieze grens kennen we niet |
| Helm verplicht, ook op een scooter van 25 kilometer per uur | Gelezen, sinds 1 januari 2023 |
| Een bromfiets rijdt op het fiets/bromfietspad of de rijbaan, nooit op een gewoon fietspad | Verkeersregels |
| Twee helmen in de koffer achterop, die de app opent | Gelezen, felyx |
| felyx is donkergroen | Gelezen in persberichten; de precieze tint is geschat |
| Check is wit met paars | **Geschat** |
| Vorm en maten van de scooter | **Geschat**: een gewone elektrische stadsscooter, geen bestaand model |
| Hoeveel er staan, van welk merk, en waar precies op de stoep | **Geschat** |

Het kenteken heeft klinkers. Die komen op een echt kenteken niet voor, dus het is nooit de scooter van iemand.
De namen staan er in een gewoon lettertype; het zijn niet de echte logo's. Met `LOGOS_AAN` uit staat er "huur".

## Waar ze staan

Van de plekken van de gemeente vallen alleen Westvest 143 en 305 binnen onze kaart. `plek/plekken.ts` zet ze tussen de bomen en de
lantaarns, dwars op de stoeprand. `wereld/scooter/plekken.test.ts` toetst elke plaats op de echte kaart: helemaal op de stoep, los van
bomen en lantaarns, en minstens twee meter stoep vrij erachter. Ze staan niet in parkeervakken: daar staan auto's.

## Gewicht

Drie maten, per merk samen getekend. Verder dan 90 meter bestaan ze niet, dus het Stationsplein merkt er niets van. Gemeten op de Westvest
op 390 bij 844: van 117 naar 123 tekenopdrachten en van 113.000 naar 135.000 driehoeken.

## Nog open

Huren, helm, rijden en parkeren (stap 2), uitleg bij een verkeerde plek (stap 3) en anderen op een scooter (stap 4) zijn nog niet begonnen; op een echte telefoon is niets bekeken.
