import * as THREE from 'three';
import type { Plaats } from '../../../../wereld/typen';
import type { Bouwplaats } from '../../../basis/bouwplaats';
import { maakVleugelreeksen, VLEUGEL_R } from './bouw';
import { VLEUGELS, type Trommelmaat } from './maten';
import { maakDraaistand, type Loper } from './stand';

/** Vanaf hier houdt de deur rekening met wie eraan komt. */
const NADERT_M = 1.3;
/** Verder dan dit komt een vleugel niet. */
const RAND_M = 0.1;
/** Zo ver hoor je de borstels over de vloer. */
const HOORBAAR_M = 14;

interface Plek {
  v: number;
  y: number;
  u: number;
  /** Waar de speler een beeld eerder was: wie wegloopt, hoeft er niet meer door. */
  eerst?: Omit<Plek, 'eerst'> | undefined;
}

/** Laat alle draaideuren meelopen met de mensen die er in staan of eraan komen. */
export function maakDraaiwerk(plaats: Bouwplaats, bezocht: (v: number, u: number, bereik: number) => boolean) {
  const deuren: { maat: Trommelmaat; draai: ReturnType<typeof maakDraaistand> }[] = [];
  let mensen: readonly Plaats[] = [];
  let vorige: Plek | undefined;

  const lopersBij = ({ van, r }: Trommelmaat, plekken: readonly Plek[]) => plekken.flatMap(({ v, y, u, eerst }): Loper[] => {
    if (Math.abs(y) > 1.5) return [];
    const { hoek, straal } = van(v, u);
    const buiten = straal - r - RAND_M;
    const gaatWeg = buiten > 0 && eerst !== undefined && van(eerst.v, eerst.u).straal <= straal;
    return buiten > NADERT_M || gaatWeg ? [] : [{ hoek, straal, nadert: buiten > 0 }];
  });

  return {
    voeg(maat: Trommelmaat) {
      const draai = maakDraaistand(deuren.length * 0.7);
      deuren.push({ maat, draai });
      const [v, u] = maat.midden;
      plaats.geluid('draaideur', v, 1, u, HOORBAAR_M, draai.snelheid);
    },
    /** Iedereen behalve de speler, in meters rond het station. */
    zetMensen: (nieuw: readonly Plaats[]) => void (mensen = nieuw),
    standen: () => deuren.map(({ draai }) => draai.stand()),
    bouw() {
      if (deuren.length === 0) return;
      const reeksen = maakVleugelreeksen(plaats, deuren.length * VLEUGELS);
      const [matrix, maatstaf] = [new THREE.Matrix4(), new THREE.Vector3()];
      const zet = () => {
        deuren.forEach(({ maat, draai }, i) => {
          for (let k = 0; k < VLEUGELS; k++) {
            const [mv, mu] = maat.midden;
            const [v, u] = maat.bij(draai.stand() + (k * Math.PI * 2) / VLEUGELS, 1);
            matrix.makeRotationY(Math.atan2(mu - u, v - mv)).scale(maatstaf.set(maat.r / VLEUGEL_R, 1, 1)).setPosition(mv, 0.03, mu);
            for (const reeks of reeksen) reeks.setMatrixAt(i * VLEUGELS + k, matrix);
          }
        });
        for (const reeks of reeksen) reeks.instanceMatrix.needsUpdate = true;
      };
      zet();
      plaats.bewegers.push({
        laag: 'boven',
        groep: new THREE.Group().add(...reeksen),
        vanBuiten: 150,
        ververs(sec, ik) {
          const plekken: Plek[] = mensen.map(({ x, y, z }) => {
            const [v, u] = plaats.stelsel.naarLokaal([x, z]);
            return { v, y, u };
          });
          const hier = { v: ik.x, y: ik.y, u: ik.z };
          plekken.push({ ...hier, eerst: vorige });
          vorige = hier;
          for (const { maat, draai } of deuren) draai.stap(sec, lopersBij(maat, plekken), bezocht(...maat.midden, maat.r + 2));
          zet();
        },
      });
    },
  };
}
