# Poortjes

De code staat in `src/lib/3d/station/poortjes/` en geldt voor elk station met een hal. Een poortje blijft dicht tot iemand incheckt.

## Zo werkt het
- Een poortje gaat open voor één mens tegelijk, op volgorde van vragen, en nooit dicht op iemand die ertussen staat.
- Je komt er altijd uit. Was je niet ingecheckt, dan zegt het scherm dat en gaat het poortje toch open.
- De poortjes en de incheckpalen delen dezelfde stand. Check je in en keer je om, dan kun je daar weer uitchecken.
- Groene pijl: hier mag je door. Rood kruis: deze kant niet. De vorm verschilt, dus je hebt de kleur niet nodig.
- Een poortje voor twee kanten toont een kruis zolang er iemand van de andere kant door komt.

## Wat we kiezen
De kaart kent geen richting. Wij kiezen: rechts houden, en het brede poortje werkt twee kanten op. In een rij van een of twee werken ze
allemaal twee kanten op. Bedragen en saldo tonen we niet: die weten we niet.

In Delft gaan de liften van de openbare hal rechtstreeks naar het perron. Daar staat voor elke lift één breed poortje met glas eromheen.
Hoe dat in het echt is, weten we niet.

## Aansluiten
`bouwStationswereld(..., { poortjesDicht: true })` zet ze op slot. Doe dat pas als lopers `metKaart` meekrijgen en `maakPoorten`
de functies `gaDoor` en `isDoor` van `station.poorten` gebruikt; geef voor de speler als derde waarde `true` mee.
Vliegt de speler weg zonder uit te checken, roep dan `station.poorten.vergeetReis()` aan: stil uitgecheckt, zonder piep of scherm.
Komt de speler met de trein aan, geef dan met `neemReisOver(ingecheckt)` door of hij al was ingecheckt. Dat werkt ook op een station met
alleen incheckpalen.
Zonder die keuze gaan de poortjes open voor wie in de buurt komt.

## Nog niet
- Is een poortje open voor een reiziger, dan kan de speler er vlak achteraan nog door.
- Alleen Delft en Utrecht hebben poortjes. Op de andere stations staan incheckpalen op elk perron, meestal vlak na de trap; ook waar in
  het echt poortjes staan. De plek van de palen is een schatting (`algemeen/palen.ts`). Je kunt er langs lopen zonder in te checken.
