# Omgeving: waar komt het uiterlijk vandaan?

## Wat echt is en wat niet

De code houdt per gebouw bij waar kleur en materiaal vandaan komen (`herkomst` in `src/lib/3d/omgeving/pand/typen.ts`):

| Herkomst | Betekenis |
| --- | --- |
| `kaart` | Door iemand ingevuld in OpenStreetMap. Soms alleen een kleurnaam; die maken we steenachtig. |
| `luchtfoto` | De tint van het dak uit de luchtfoto. Het soort dak blijft een schatting. |
| `bron` | Met de hand vastgelegd uit een bron die hieronder staat. |
| `geschat` | Afgeleid uit bouwjaar, maat en vorm, of met de hand gekozen zonder dat er al een bron bij staat. |

Voor de meeste gevels geldt `geschat`. Ramen, deuren, goten, schoorstenen en installaties op daken zijn altijd nagemaakt.

## Databronnen

- Vorm, bouwjaar en plek van gebouwen: Kadaster, 3D Basisvoorziening en BAG, via PDOK (CC BY 4.0).
- Tint van daken: luchtfoto van Beeldmateriaal Nederland via PDOK (CC BY 4.0).
- Kleur en materiaal van sommige gebouwen: OpenStreetMap (ODbL), via Overture Maps uitgave 2026-12-16.0.
  Staat in `server/osm/pandkleuren.json.gz`: gebouwen binnen 700 meter van een station. Op veel plekken, zoals Den Haag Centraal
  en Driebergen-Zeist, heeft niemand iets ingevuld.

## Bekende gebouwen in Delft

| Gebouw | Bron | Nog niet nagekeken |
| --- | --- | --- |
| Oude station, 1885 | Bouwjaar, architect en stijl (Posthumus Meyjes, neo-Hollandse renaissance): <https://en.wikipedia.org/wiki/Delft_railway_station> | Kleur van steen, banden en dak |
| Station en stadskantoor, Mecanoo | Glazen panelen met lensmotief en een geperforeerd dak, volgens zoekresultaten over het ontwerp | Tint van het glas |
| Nieuwe Kerk | Hoogte van de toren, 108,75 meter, algemeen bekend | Materiaal per deel van de toren |
| Oude Kerk | Hoogte van de toren, 75 meter, algemeen bekend | Kleur van de steen |
| Molen de Roos | Ronde stenen bovenbouw uit ongeveer 1760: <https://www.wikiwand.com/en/articles/De_Roos>. Stelling op 11,90 meter: <https://www.ruimtelijkeplannen.nl/documents/NL.IMRO.0503.BP0013-2002/tb_NL.IMRO.0503.BP0013-2002_9.pdf> | Kleur van steen en kap |

Alle kleuren in deze tabel staan daarom in de code als `geschat`, tot ze met foto's zijn vergeleken.
Google Street View en Google 3D gebruiken we niet: hun voorwaarden staan niet toe dat je er een 3D-model van maakt.

## Vloeren

`vloermateriaal(soort, wens)` uit `src/lib/3d/materiaal` is de enige plek waar vloeren vandaan komen. Alles is berekend, zonder
afbeeldingen, op ware grootte in meters: een stoeptegel is overal 30 bij 30 centimeter en vloeren die naast elkaar liggen, sluiten aan.

| Waar | Soorten |
| --- | --- |
| Binnen en perron | `natuursteenDonker`, `natuursteen`, `terrazzo` (licht), `perrontegel`, `geleidelijn` (ribbels langs z), `noppentegel`, `deurmat`, `hout` |
| Straat | `asfalt`, `fietspad`, `stoeptegel`, `stoeprand`, `betonsteen`, `betonKeper`, `kinderkop`, `putdeksel` (met `plek: 'uv'`) |
| Klinkers | `klinkerKeper`, `klinkerHalfsteens`, `klinkerBlok`; keper met `hoek: Math.PI / 4` is elleboogverband |
| Zacht | `gras`, `beplanting`, `zand`, `grind`, `ballast` |

- `buiten: true` laat de vloer nat worden (`NAT`, gezet door `maakToneel` uit het weer) en wit bij sneeuw. Binnen blijft alles droog.
- `hoek` draait het patroon mee met een gebouw of straat. `slijtage` loopt van 0 (nieuw) tot 1 (drukke stoep).
- Kleuren zijn gekozen naar gewone Nederlandse straten en niet gemeten. Ze zijn bekeken in zon, regen, sneeuw en bij lamplicht.
- Bekijken: `/proef.html?stuk=vloer&soort=asfalt&uur=15&nat=0.6`.
