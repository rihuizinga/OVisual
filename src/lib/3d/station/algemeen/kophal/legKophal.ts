import type { Vloer } from '../../../wereld/typen';
import type { Punt } from '../../../spoor/spoorpad';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { rechthoek } from '../../basis/stelsel';
import { ligtBinnen } from '../../basis/vlakzoeker';
import type { Drie } from '../../basis/vormen';
import { balustrade } from '../../onderdelen/hek';
import type { Vak } from '../halplan';
import type { Stationskaart } from '../meetKaart';
import { HELLING_M, maakKopplan, type Kopplan, type Kopstof } from './kopvloer';

const HEK_VANAF_M = 0.12;

/** Hoogte van een helling: beneden in de hal nul, boven gelijk met het perron. */
const hellingY = ([, u0]: Vak, perronY: number, u: number) => perronY * Math.max(0, Math.min(1, (u - u0) / HELLING_M));

/** Ligt dit stuk pad op straathoogte helemaal onder de halvloer? Dan is het in het echt gewoon vloer. */
const isHalpad = ({ soort, vlak, hoogte }: Vloer, vakken: readonly (readonly Punt[])[]) => soort !== 'perron' && soort !== 'straat'
  && vlak.every((punt) => Math.abs(hoogte(...punt)) < 0.05 && vakken.some((vak) => ligtBinnen(punt, vak)));

/** Voegt de vloer van een kopstation toe aan de kaart. Zo telt hij mee als we zoeken wat met elkaar verbonden is. */
export function legKophal(kaart: Stationskaart, voor?: Kopstof['voor']): Kopplan | null {
  const { stelsel, perrons, perronY, treinsporen, kappen } = kaart;
  const kap = kappen[0];
  if (!kap) return null;
  const plan = maakKopplan({
    kap, ...(voor && { voor }), sporen: treinsporen.map((lijn) => lijn.map(stelsel.naarLokaal)),
    perrons: perrons.filter(({ klein }) => !klein).map(({ id, vloer }) => ({ id, vlak: vloer.vlak.map(stelsel.naarLokaal) })),
  });
  const wereld = ([v0, u0, v1, u1]: Vak) => rechthoek(v0, u0, v1, u1).map((punt) => stelsel.naarWereld(...punt));
  const ruim = plan.vakken.map(([v0, u0, v1, u1]) => wereld([v0 - 2, u0 - 2, v1 + 2, u1 + 5]));
  kaart.vloeren = kaart.vloeren.filter((vloer) => !isHalpad(vloer, ruim));
  const gaten = plan.hellingen.map(({ vak }) => wereld(vak));
  plan.vakken.forEach((vak, i) => kaart.vloeren.push({
    id: `gang:kop${i}`, soort: 'gang', laag: 'steen', hoogte: () => 0, vlak: wereld(vak), gaten: gaten.filter((_, k) => {
      const [v0, , v1] = plan.hellingen[k]!.vak;
      return v0 < vak[2] && v1 > vak[0];
    }),
  }));
  plan.hellingen.forEach(({ vak }, i) => kaart.vloeren.push({
    id: `gang:opstap${i}`, soort: 'gang', laag: 'steen', vlak: wereld(vak), geschat: true,
    hoogte: (x, z) => hellingY(vak, perronY, stelsel.naarLokaal([x, z])[1]),
  }));
  return plan;
}

/** Zijkanten en hekken langs de hellingen, en een hek waar de vloer bij een spoor ophoudt. */
export function tekenKophal(plaats: Bouwplaats, { vakken, hellingen }: Kopplan, perronY: number) {
  plaats.laag = 'boven';
  for (const { vak } of hellingen) {
    const [v0, u0, v1, u1] = vak;
    const vanaf = u0 + (HEK_VANAF_M / perronY) * HELLING_M;
    for (const v of [v0, v1]) {
      const zij: [Drie, Drie, Drie, Drie] = [[v, 0, u0], [v, 0, u1], [v, perronY, u1], [v, 0, u0]];
      const uv: [Punt, Punt, Punt, Punt] = [[0, 0], [HELLING_M, 0], [HELLING_M, perronY], [0, 0]];
      plaats.vlak('beton').vierhoek(zij, uv);
      plaats.vlak('beton').vierhoek([zij[0], zij[3], zij[2], zij[1]], uv);
      const delen = 4;
      for (let i = 0; i < delen; i++) {
        const op = (k: number) => vanaf + ((u1 - vanaf) * k) / delen;
        balustrade(plaats, [[v, op(i)], [v, op(i + 1)]], hellingY(vak, perronY, op(i + 0.5)));
      }
    }
  }
  vakken.forEach(([v0, , v1, u1]) => {
    const vrij = hellingen.filter(({ vak }) => vak[0] < v1 && vak[2] > v0 && vak[1] < u1);
    if (vrij.length === 0) balustrade(plaats, [[v0, u1 - 0.1], [v1, u1 - 0.1]], 0);
  });
}
