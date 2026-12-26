# Vloeren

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
