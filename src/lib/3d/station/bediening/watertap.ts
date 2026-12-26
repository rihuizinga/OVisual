import { buis, schijf, voegSamen, type Verf } from '../basis/vormen';
import { doe, type Opstelling, type Voorwerp } from './opstelling';

const WATER: Verf = { kleur: '#bfe3f5', ruw: 0.08, gloed: 0.12 };
/** De kraan sluit vanzelf, zoals elke kraan op straat. */
const LOOPT_S = 9;

/** Kraan voor je eigen fles: de straal loopt echt, en stopt vanzelf als je hem open laat. */
export function maakWatertap({ id, deel, plek, sta, klink }: Opstelling): Voorwerp {
  let nog = 0;
  const plas = schijf(0.05, [0, 0, 0], WATER).rotateX(-Math.PI / 2).translate(0, 0.784, 0.18);
  const straal = deel(voegSamen([buis(0.008, 0.22, [0, 0.78, 0.17], WATER, 8), plas]));
  const zet = (sec: number) => {
    nog = sec;
    straal.visible = sec > 0;
  };
  const begin = () => {
    zet(LOOPT_S);
    klink('watertap');
  };
  const [aan, uit] = [doe('aan', 'Kraan aan', 'drukken', () => begin()), doe('uit', 'Kraan uit', 'drukken', () => zet(0))];
  return {
    bedienbaar: {
      id,
      naam: 'Watertap',
      plek: () => plek([0, 1.02, 0.17]),
      sta: () => sta(0.65),
      bereik: 1.2,
      handelingen: () => [nog > 0 ? uit : aan],
    },
    ververs(sec) {
      if (nog <= 0) return;
      zet(nog - sec);
      // Het water trilt een beetje, anders lijkt het een buisje.
      straal.scale.x = 1 + 0.18 * Math.sin(nog * 37);
    },
  };
}
