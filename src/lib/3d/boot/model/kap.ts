import { doos, zacht, type Drie, type Vorm } from '../../station/basis/vormen';
import { BINNEN, HOOG, HUT, KAP, KUIP, VLOER } from './maten';
import { maakRaam, spiegel, stijlen, type Raam } from './ramen';
import { BLAUW, LICHTHOUT, PANEEL, STAAL, WIT } from './verven';

interface Opbouw {
  delen: Vorm[];
  ruiten: Vorm[];
}
const { rand, knik, schouder, nok } = HOOG;
/** Hier gaat het schuine raam over in het dak. */
const SCHOUDER = 0.6;

const bundel = (ramen: readonly Raam[], extra: readonly Vorm[]): Opbouw =>
  ({ delen: [...ramen.map(({ lijst }) => lijst), ...extra], ruiten: ramen.map(({ ruit }) => ruit) });

/** De doorsnede van de kap op één plek, van bakboord over het dak naar stuurboord. */
const boog = (z: number): Drie[] => {
  const half: Drie[] = [[BINNEN, rand, z], [BINNEN, knik, z], [SCHOUDER, schouder, z]];
  return [...half, [0, nok, z], ...spiegel(half).reverse()];
};

/** De glazen kap van losse vakken: per vak een staand raam, een schuin raam en een half dakraam aan elke kant. */
function bouwGlaskap(): Opbouw {
  const { van, tot, vakken } = KAP;
  const lang = (tot - van) / vakken;
  const ramen = Array.from({ length: vakken }, (_, i) => {
    const [a, b] = [van + i * lang, van + (i + 1) * lang];
    const half: Drie[][] = [
      [[BINNEN, rand, a], [BINNEN, rand, b], [BINNEN, knik, b], [BINNEN, knik, a]],
      [[BINNEN, knik, a], [BINNEN, knik, b], [SCHOUDER, schouder, b], [SCHOUDER, schouder, a]],
      [[SCHOUDER, schouder, a], [SCHOUDER, schouder, b], [0, nok, b], [0, nok, a]],
    ];
    return [...half, ...half.map(spiegel)].map((hoeken) => maakRaam(hoeken, { rand: 0.055, rond: 0.09 }, STAAL));
  }).flat();
  const bogen = Array.from({ length: vakken + 1 }, (_, i) => stijlen(boog(van + i * lang), 0.028, STAAL)).flat();
  return bundel(ramen, bogen);
}

/** Zo ligt de knik voorin precies in het vlak van het schuine voorraam; anders wijkt de lijst van de stijl. */
const KNIK_Z = -4.08;

/** De stuurhut: schuin geknikte ramen rondom, witte stijlen en ramen in het dak. */
function bouwHut(): Opbouw {
  const { knie, tot } = HUT;
  const voet: Drie[] = [[BINNEN, rand, tot], [1, rand, knie], [0.52, rand, -5], [0, rand, -5.1]];
  const midden: Drie[] = [[BINNEN, knik, tot], [0.97, knik, KNIK_Z]];
  const dak: Drie[] = [[SCHOUDER, schouder, tot], [0.52, schouder - 0.03, -4.1], [0, nok - 0.05, -4.2], [0, nok, tot]];
  const [achter, hoek, neus, punt] = voet as [Drie, Drie, Drie, Drie];
  const [achterknik, hoekknik] = midden as [Drie, Drie];
  const [achterdak, hoekdak, puntdak, achternok] = dak as [Drie, Drie, Drie, Drie];
  const vlakken: Drie[][] = [
    [achter, hoek, hoekknik, achterknik], [achterknik, hoekknik, hoekdak, achterdak], [hoek, neus, hoekdak, hoekknik],
    [neus, punt, puntdak, hoekdak], [achterdak, hoekdak, puntdak, achternok],
  ];
  const lijnen: Drie[][] = [
    voet, [achter, achterknik, achterdak, achternok], [hoek, hoekknik, hoekdak, puntdak], [achterknik, hoekknik], [neus, hoekdak],
    [hoekdak, achterdak], [punt, puntdak, achternok],
  ];
  return bundel(
    [...vlakken, ...vlakken.map(spiegel)].map((hoeken) => maakRaam(hoeken, { rand: 0.06, rond: 0.05 }, WIT)),
    [
      ...[...lijnen, ...lijnen.slice(0, -1).map(spiegel)].flatMap((punten) => stijlen(punten, 0.035, WIT)),
      ...[-1, 1].map((kant) => doos([0.1, knik - rand, 0.36], [kant * (BINNEN - 0.005), rand, tot - 0.18], BLAUW)),
    ],
  );
}

/** Klein en opzij, zodat hij niet tussen jou en de gids hangt. */
const luidspreker = (x: number, z: number) => zacht([0.17, 0.12, 0.11], [x, schouder - 0.2, z], PANEEL, 0.02);

/** Achter de laatste bank: een schot van licht hout met een wit raam erboven, en daarachter de blauwe kast. */
function bouwSchot(): Opbouw {
  const z = KUIP.tot;
  const boven = 0.6;
  const raam = maakRaam(
    [[-BINNEN, boven, z], [BINNEN, boven, z], [BINNEN, knik, z], [SCHOUDER, schouder, z], [-SCHOUDER, schouder, z], [-BINNEN, knik, z]],
    { rand: 0.09, rond: 0.06 }, WIT,
  );
  return bundel([raam], [
    doos([BINNEN * 2, boven - VLOER, 0.05], [0, VLOER, z], LICHTHOUT),
    ...stijlen(boog(z), 0.035, WIT),
    zacht([1.9, 0.34, 0.62], [0, HOOG.boord, z + 0.36], BLAUW, 0.04),
  ]);
}

export function bouwOpbouw(): Opbouw {
  const alle = [bouwGlaskap(), bouwHut(), bouwSchot()];
  const sprekers = [-0.72, 0.72].flatMap((x) => [luidspreker(x, KAP.van + 0.1), luidspreker(x, KUIP.tot - 0.12)]);
  return { delen: [...alle.flatMap(({ delen }) => delen), ...sprekers], ruiten: alle.flatMap(({ ruiten }) => ruiten) };
}
