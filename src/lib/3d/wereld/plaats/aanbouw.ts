import type { Plattegrond } from '@/services/ov/types';
import type { Grond } from '../../../wegen/grond';
import type { RustigeNavigatie, Straatkaart, Werk } from '../../navigatie';
import type { Straathoogte } from '../../omgeving/straat/hoogte/straathoogte';
import type { Punt } from '../../spoor/spoorpad';
import { maakProjectie } from '../../spoor/wereld';
import type { Hindernis, Plaats } from '../typen';
import { werkPanden, type Gebied } from './panden';
import type { Vrij } from './muren';
import { OPEN_LUCHT, type Ruimte } from './ruimte';
import type { Stad } from './stad';

/** Zoveel bomen en bankjes gaan er tegelijk bij; het zijn er duizenden. */
const TEGELIJK = 10;
/** Vlak bij je zetten we niets neer waar je tegenaan loopt; anders sta je er ineens in. */
const NIET_OP_JOU_M = 1.2;

/** Zet iets neer op de hoogte die de stoep daar heeft. */
const opGrond = (grond: Straathoogte) => (ding: Hindernis): Hindernis => {
  const [x, z] = ding.vlak[0] ?? [0, 0];
  const op = grond(x, z);
  return op === 0 ? ding : { ...ding, van: ding.van + op, tot: ding.tot + op };
};

/** Bomen, lantaarns en bankjes waar je op straat omheen loopt, een paar per beeld. */
export function maakSpulrij(navigatie: Pick<RustigeNavigatie, 'voegToe'>, grond: Straathoogte) {
  let rij: readonly Hindernis[] = [];
  const haalWeg: (() => void)[] = [];
  /** Van een vorig stuk stad; opruimen gaat ook een paar per beeld, want alles tegelijk duurt honderden milliseconden. */
  let oud: (() => void)[] = [];
  return {
    voegToe: (nieuw: readonly Hindernis[]) => void (rij = [...rij, ...nieuw.map(opGrond(grond))]),
    /** Geeft waar als het laatste er net staat. */
    werk(ik: Plaats, ms: number): boolean {
      const tot = performance.now() + ms;
      while (oud.length > 0 && performance.now() < tot) oud.pop()!();
      if (rij.length === 0 || oud.length > 0) return false;
      let klaar = 0;
      while (klaar < rij.length && performance.now() < tot) {
        const nu = rij.slice(klaar, (klaar += TEGELIJK));
        const hindernissen = nu.filter(({ vlak }) => vlak.every(([x, z]) => Math.hypot(x - ik.x, z - ik.z) > NIET_OP_JOU_M));
        haalWeg.push(navigatie.voegToe({ vloeren: [], hindernissen }));
      }
      rij = rij.slice(klaar);
      return rij.length === 0;
    },
    ruimOp() {
      rij = [];
      oud = [...oud, ...haalWeg.splice(0)];
    },
  };
}

/** De rechthoek om alle huizen; losse grote vlakken, zoals een vaart, steken er ver uit. */
export function huizengebied(terrein: Grond['terrein'], naar: ReturnType<typeof maakProjectie>, begin: Gebied): Gebied {
  let [x1, z1, x2, z2] = begin;
  for (const { laag, randen } of terrein) {
    if (laag !== 'pand') continue;
    const [lat, lng] = randen[0]![0]!;
    const [x, z] = naar([lat, lng]);
    [x1, z1, x2, z2] = [Math.min(x1, x), Math.min(z1, z), Math.max(x2, x), Math.max(z2, z)];
  }
  return [x1, z1, x2, z2];
}

interface Opzet {
  vervangt?: Punt[][];
  navigatie: Pick<RustigeNavigatie, 'voegToe'>;
  plattegrond: Plattegrond;
  /** Hoe hoog de stoep ergens ligt; geldt hier net zo goed als bij het station. */
  grond: Straathoogte;
}

function* lees({ wegdelen, terrein, paden = [] }: Grond, { plattegrond: station, grond: ophoging, vervangt = [] }: Opzet) {
  const naar = maakProjectie(station.station);
  yield;
  const gebied = huizengebied(terrein, naar, [Infinity, Infinity, -Infinity, -Infinity]);
  const huizen = yield* werkPanden(terrein, naar, vervangt, gebied);
  // De paden bij het station zijn al gelezen; hier tellen alleen die van dit stuk.
  const kaart: Straatkaart = { wegdelen, terrein, paden, naar, ophoging, plattegrond: { ...station, paden: [] } };
  return { kaart, gebied, huizen };
}

/** Een stuk stad dat er alleen is als je het nodig hebt, zoals de straten bij een verre tramhalte. */
export function maakAanbouw(opzet: Opzet, zoekStad: () => Stad | null) {
  let huizen: Ruimte = OPEN_LUCHT;
  let werk: Werk<void> | null = null;
  const spullen = maakSpulrij(opzet.navigatie, opzet.grond);

  function* bereid(grond: Grond, stad: Stad): Werk<void> {
    const { huizen: nieuw, ...deel } = yield* lees(grond, opzet);
    huizen = nieuw;
    stad.breidUit(deel);
  }
  return {
    dicht: (x: number, y: number, z: number) => huizen.dicht(x, y, z),
    vrij: ((van, richting, ver) => huizen.vrij?.(van, richting, ver) ?? ver) as Vrij,
    /**
     * Null haalt alles weer weg; bij iets nieuws blijft het oude liggen tot dat klaar is.
     * Geeft terug of het kon: eerst moet de straat bij het station er liggen.
     */
    zet(grond: Grond | null): boolean {
      const stad = zoekStad();
      if (!stad) return false;
      spullen.ruimOp();
      if (!grond) {
        huizen = OPEN_LUCHT;
        stad.breidUit(null);
      }
      werk = grond && bereid(grond, stad);
      return true;
    },
    /** Waar je in dit stuk omheen moet lopen. */
    zetSpullen: spullen.voegToe,
    /** Elk beeld een klein stukje. */
    ververs(ik: Plaats, ms: number) {
      const tot = performance.now() + ms;
      while (werk && performance.now() < tot) if (werk.next().done) werk = null;
      if (!werk) spullen.werk(ik, ms);
    },
  };
}
