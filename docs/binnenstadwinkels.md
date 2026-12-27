# Voorstel: winkels in de binnenstad van Delft

Een voorstel, nog niets gebouwd. Het idee: rond de Markt een paar echte zaken waar je naar binnen loopt, iets pakt of bestelt en betaalt
met speelgeld, net als op het station.

## Waar de namen vandaan komen

- Naam en adres: Overture Maps, thema `places`, uitgave 2026-12-16.0 (licentie CDLA Permissive 2.0). `Zeker` is het cijfer dat de bron
  zelf geeft, van 0 tot 1. Het zegt niet dat iemand er is gaan kijken: loop de vijf namen na voordat ze online gaan.
- Gebruik, bouwjaar en omtrek van het pand: BAG (Kadaster/PDOK), opgehaald op 27 december 2026.
- Maat is die van de omtrek van het hele pand, dus met muren, trap en achterhuis. De winkel zelf wordt kleiner.
- Geen bron: wat een zaak precies verkoopt, de prijzen, de indeling binnen en de openingstijden. Die zijn straks verzonnen of geschat.

## Eerst deze vijf

Alle vijf staan ze aan de Markt, hebben ze volgens de BAG een winkel- of bijeenkomstfunctie, en is hun gevel al nagebouwd.

| Zaak | Adres | Zeker | Pand | Omtrek | Wat je er doet | Nodig in de winkelcode |
| --- | --- | --- | --- | --- | --- | --- |
| Henri Willig Kaas | Markt 43 | 1,0 | 0503100000014166, 1887 | 5,8 x 10,6 m | Kaas uit het schap pakken, betalen aan de toonbank | Nieuwe regel met schappen; drie soorten kaas zijn er al van de marktkraam |
| Heinen Delfts Blauw | Markt 30 | 0,94 | 0503100000014260, 1600 | 6,4 x 13,8 m | Een tegel of vaasje kopen als aandenken | Nieuwe regel met schappen, en blauw-witte waren met eigen patronen |
| Frietplein | Markt 16A | 1,0 | 0503100000002254, 1650 | 4,7 x 12,1 m | Friet bestellen en ophalen | Eethuis met frituur; friet en snacks zijn er al |
| Affogato | Markt 49 | 1,0 (twee bronnen) | 0503100000014177, 1700 | 9,0 x 10,2 m | Koffie bestellen en aan een tafeltje zitten | Past in de koffiezaak die er al is |
| Subway | Markt 57 | 1,0 | 0503100000025630, 1835 | 4,7 x 10,0 m | Een belegd broodje laten maken | Eethuis met een broodjesbalie |

Volgorde: de kaaswinkel als eerste proef, want daar is het minste nieuw aan. Daarna Delfts blauw, omdat dat bij de stad hoort.

## Daarna

| Zaak | Adres | Waarom later |
| --- | --- | --- |
| Drogisterij de Salamander | Markt 47 | Past in de drogist die er al is, maar de gevel is nog niet nagebouwd |
| Simon Levelt | Markt 1 | Ook hier ontbreekt de gevel |
| Rituals | Jacob Gerritstraat 5 | Buiten het plein, en nog geen eigen inrichting |
| Albert Heijn | Choorstraat 35 | 1.165 m2 volgens de BAG; dat vraagt een grotere supermarkt dan we hebben |

Niet doen zolang de bron onduidelijk is: Markt 85, waar twee zaken op één adres staan.

## Wie wat doet

1. **Markt**: een opening in de gevel met een deur, en achter de gevel een lege ruimte. Voor een winkel is minstens 3 bij 3 meter nodig, en
   2,4 meter hoogte. Dat levert per zaak een plek op, met breedte, diepte en hoogte.
2. **Winkel**: de inrichting, de waren, personeel, klanten en betalen. Nu verwacht `richtWinkelsIn` een station; dat maak ik los, zodat
   een plein ook kan.
3. **Wereld**: de winkels laten meelopen zoals die van het station, met dezelfde knoppen en dezelfde tas.
4. **Reizigers**: voorbijgangers die af en toe een winkel in gaan. Kan later.

## Afspraken

- De naam staat als gewone tekst op de gevel, in een passende kleur. Een logo alleen volgens `src/lib/3d/merken`.
- De producten en merken op de schappen zijn verzonnen, de prijzen zijn spelprijzen.
- Openingstijden zijn geschat, en dat staat er dan bij.
- Elke zaak is met een rolstoel te bezoeken. Veel oude panden hebben in het echt een stoepje; dat laten we weg en melden we in de uitleg.
- Per zaak hoogstens zoveel tekenwerk als AH to go. Verder weg staat er alleen een etalage.
- Bronvermelding achter het vraagteken: Overture Maps Foundation en Kadaster.

## Wat de eigenaar mag kiezen

1. Zijn dit de goede vijf, of hoort er een andere zaak bij?
2. Kloppen de namen nog met wat er nu zit?
3. Mag er een foto van binnen bij? Zonder foto is de inrichting helemaal bedacht.
