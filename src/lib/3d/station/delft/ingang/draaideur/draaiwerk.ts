import * as THREE from 'three';
import type { Plaats } from '../../../../wereld/typen';
import type { Bouwplaats, Laag } from '../../../basis/bouwplaats';
import { maakVleugelreeksen, VLEUGEL_R } from './bouw';
import { VLEUGELS, type Trommelmaat } from './maten';
import { maakDraaistand, type Loper } from './stand';

/** Vanaf hier houdt de deur rekening met wie eraan komt. */
const NADERT_M = 1.3;
/** Verder dan dit komt een vleugel niet. */
const RAND_M = 0.1;
/** Zo ver hoor je de borstels over de vloer. */
const HOORBAAR_M = 14;

/** Zo ver onder of boven de deur teken je de vleugels nog; vanuit de hal erboven kijk je er schuin op neer. */
const ONDER_ZICHT_M = { hoog: 4.5, ver: 40 };

interface Plek {
  v: number;
  y: number;
  u: number;
  /** Waar de speler een beeld eerder was: wie wegloopt, hoeft er niet meer door. */
  eerst?: Omit<Plek, 'eerst'> | undefined;
  ik?: true;
}

interface Draaideur {
  maat: Trommelmaat;
  draai: ReturnType<typeof maakDraaistand>;
}

/** Laat alle draaideuren meelopen met de mensen die er in staan of eraan komen. */
export function maakDraaiwerk(plaats: Bouwplaats, bezocht: (v: number, u: number, bereik: number) => boolean) {
  const deuren: Draaideur[] = [];
  let mensen: readonly Plaats[] = [];
  const vorige: Partial<Record<Laag, Plek>> = {};

  const lopersBij = ({ van, r, y: vloer }: Trommelmaat, plekken: readonly Plek[]) => plekken.flatMap(({ v, y, u, eerst, ik }): Loper[] => {
    if (Math.abs(y - vloer) > 1.5) return [];
    const { hoek, straal } = van(v, u);
    const buiten = straal - r - RAND_M;
    const gaatWeg = buiten > 0 && eerst !== undefined && van(eerst.v, eerst.u).straal <= straal;
    return buiten > NADERT_M || gaatWeg ? [] : [{ hoek, straal, nadert: buiten > 0, ...(ik && { ik }) }];
  });

  /** Iedereen die een deur kan tegenkomen, met waar de speler een beeld eerder was. */
  function maakPlekken(ik: Plaats, laag: Laag): Plek[] {
    const hier = { v: ik.x, y: ik.y, u: ik.z };
    const eerst = vorige[laag];
    vorige[laag] = hier;
    return [...mensen.map(({ x, y, z }) => {
      const [v, u] = plaats.stelsel.naarLokaal([x, z]);
      return { v, y, u };
    }), { ...hier, eerst, ik: true }];
  }

  return {
    voeg(maat: Trommelmaat) {
      const draai = maakDraaistand(deuren.length * 0.7);
      deuren.push({ maat, draai });
      const [v, u] = maat.midden;
      plaats.geluid('draaideur', v, maat.y + 1, u, HOORBAAR_M, draai.snelheid);
    },
    /** Iedereen behalve de speler, in meters rond het station. */
    zetMensen: (nieuw: readonly Plaats[]) => void (mensen = nieuw),
    standen: () => deuren.map(({ draai }) => draai.stand()),
    bouw() {
      // Beneden en boven zijn aparte lagen: wie op straat loopt, ziet de deuren van de stalling niet.
      for (const laag of ['boven', 'onder'] as const) {
        const eigen = deuren.filter(({ maat }) => (maat.y < 0) === (laag === 'onder'));
        if (eigen.length > 0) bouwLaag(plaats, laag, eigen, (sec, ik) => {
          const plekken = maakPlekken(ik, laag);
          for (const { maat, draai } of eigen) draai.stap(sec, lopersBij(maat, plekken), bezocht(...maat.midden, maat.r + 2));
        });
      }
    },
  };
}

/** De vleugels van alle draaideuren op één laag. */
function bouwLaag(plaats: Bouwplaats, laag: Laag, deuren: readonly Draaideur[], stap: (sec: number, ik: Plaats) => void) {
  const reeksen = maakVleugelreeksen(plaats, deuren.length * VLEUGELS);
  const [matrix, maatstaf] = [new THREE.Matrix4(), new THREE.Vector3()];
  const zet = () => {
    deuren.forEach(({ maat, draai }, i) => {
      for (let k = 0; k < VLEUGELS; k++) {
        const [mv, mu] = maat.midden;
        const [v, u] = maat.bij(draai.stand() + (k * Math.PI * 2) / VLEUGELS, 1);
        matrix.makeRotationY(Math.atan2(mu - u, v - mv)).scale(maatstaf.set(maat.r / VLEUGEL_R, 1, 1)).setPosition(mv, maat.y + 0.03, mu);
        for (const reeks of reeksen) reeks.setMatrixAt(i * VLEUGELS + k, matrix);
      }
    });
    for (const reeks of reeksen) reeks.instanceMatrix.needsUpdate = true;
  };
  zet();
  const groep = new THREE.Group().add(...reeksen);
  const { y: vloer, midden } = deuren[0]!.maat;
  plaats.bewegers.push({
    laag, groep,
    ...(laag === 'boven' && { vanBuiten: 150 }),
    ververs(sec, ik) {
      // Vanaf het perron of van ver op straat zie je de deuren van de tussenverdieping niet.
      if (laag === 'onder') {
        const ver = Math.hypot(ik.x - midden[0], ik.z - midden[1]);
        groep.visible = Math.abs(ik.y - vloer - 1) < ONDER_ZICHT_M.hoog && ver < ONDER_ZICHT_M.ver;
        if (!groep.visible) return;
      }
      stap(sec, ik);
      zet();
    },
  });
}
