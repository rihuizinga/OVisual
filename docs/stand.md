# Stand van zaken

Eén bladzijde voor elke nieuwe chat. Wie iets uitbrengt, pauzeert of begint, werkt dit bestand in dezelfde ronde bij.
Bijgewerkt: 27 december 2026. Twijfel je, dan wint git: `git fetch` en kijk naar `origin/main` en `origin/bouw/*`.

## Afspraken van de eigenaar
- Antwoord kort, in gewoon Nederlands, zonder vaktaal. Stuur een beeld mee bij wat af is.
- Steden in detail: alleen Delft. Stations buiten Delft staan op pauze, behalve voor veiligheid en vastlopen.
- Je loopt en fietst overal, behalve op het spoor.
- Geen knoppen onderin; acties staan bij het ding zelf.
- Geen Google Maps of Street View. Mapillary mag, alleen als voorbeeld, met bronvermelding achter het vraagteken.
- Foto's van de eigenaar komen niet in deze openbare repository.
- Winkelnamen alleen als een open bron ze bevestigt; prijzen zijn speelgeld.
- Oude schermen (station in 3D, vliegen, meerijden) pas weghalen na akkoord.

## Klaar, moet nog naar main
| Wat | Tak | Let op |
|---|---|---|
| Laadscherm en kaart met beginpunten | `bouw/wereld`, `bouw/reisapp-kaart` | samen als één geheel |
| Markt met verkopers, NS-medewerker na een sprong | `bouw/reizigers` | botst met main in `markt/` en `wereld/bouw/` |
| Verkeersborden van Delft | `bouw/markt` | botst met main in `wereld/bouw/` |
| Beter uitzicht vanaf je stoel | `bouw/trein` | botst met main in `WereldScherm.tsx` |
| Dichte winkels sneller, proeven gesplitst | `bouw/winkel` | |
| Spoor afgesloten bij vier andere stations | `bouw/navigatie` | |
| Geparkeerde auto's | `bouw/bus` | |
| Nagezochte verhalen over Delft | `bouw/gesprekken` | |

## Op pauze, in deze volgorde oppakken
| Wat | Tak | Waar het staat |
|---|---|---|
| Uitstappen aan het eind van de treinrit | `bouw/trein` | hele rit Delft naar Den Haag HS nog nooit gelukt in de app |
| Bruggen in Delft | `bouw/omgeving` | 46 van 93 zonder dek; 8 door de knip tussen "bij het station" en "verderop" |
| Rond kaartje linksboven | `bouw/reisapp-kaart` | tik opent de kaart met beginpunten; speldknop vervalt |
| Grote fietsenstalling | `bouw/bouwmeester` | plan klaar, schets op `beeld/bouwmeester` |
| Gevels in Delft | `bouw/gevels` | eerst algemene regels, dan de Oude Delft |
| Praten en botsen in de stad, kat van Delft | `bouw/personage` | |
| Politie na fietsdiefstal, mensen helpen | `bouw/reizigers` | teksten liggen klaar |
| Klappen na de piano, straatmuzikanten | `bouw/geluid` | |
| Scooters huren | `bouw/scooter` | ze staan er alleen nog |
| OV-fiets en Swapfiets | `bouw/fiets` | nog niet begonnen |
| Rijdende auto's | `bouw/bus` | |
| Kaaswinkel aan de Markt | `bouw/winkel` | voorstel in `docs/binnenstadwinkels.md` op die tak |
| Poortjes naar foto, toren Nieuwe Kerk | `bouw/station` | |
| Boot op de gracht | geen | |
| Knoppen in de Huiskamer: "Werk bij" en "Vraag samenvatting" | geen | alleen op verzoek; eerst uitzoeken hoe een knop goedkoop een chat wekt |

## Wie is baas over welke code
| Map | Tak |
|---|---|
| `src/lib/3d/omgeving` | `bouw/omgeving`; `pand/` ook `bouw/gevels`; `bijzonder/markt` is `bouw/markt` |
| `src/lib/3d/station` | `bouw/station`; de stalling is `bouw/bouwmeester` |
| `src/lib/3d/wereld/bouw`, `src/features/wereld` | gedeeld: hier botst het vaak, dus eerst de nieuwste main samenvoegen |
| overige mappen | de tak met dezelfde naam |

## Nooit getest
Een echte iPhone door ons, en geluid door een mens.
