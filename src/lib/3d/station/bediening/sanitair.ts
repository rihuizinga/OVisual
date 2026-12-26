import * as THREE from 'three';
import { buis, doos, schijf, type Verf } from '../basis/vormen';
import { licht } from '../onderdelen/verven';
import { doe, type Opstelling, type Voorwerp } from './opstelling';

const WATER: Verf = { kleur: '#cfe6ee', ruw: 0.06, gloed: 0.08 };
const [WAS_S, DROOG_S] = [5, 6];

/** Iets wat vanzelf stopt: zolang het loopt is het onderdeel te zien, en `beweegt` laat het leven. */
function klok(duur: number, deel: THREE.Mesh, begin: () => void, beweegt: (deel: THREE.Mesh, nog: number) => void = () => {}) {
  let nog = 0;
  const zet = (sec: number) => {
    nog = Math.max(0, sec);
    deel.visible = nog > 0;
    if (nog > 0) beweegt(deel, nog);
  };
  const start = () => {
    zet(duur);
    begin();
  };
  return { loopt: () => nog > 0, start, ververs: (sec: number) => void (nog > 0 && zet(nog - sec)) };
}

/** Doorspoelen: het water kolkt een paar tellen en de stortbak moet daarna even vullen. */
export function maakToiletpot({ id, deel, plek, sta, klink }: Opstelling): Voorwerp {
  const kolk = deel(schijf(0.1, [0, 0, 0], WATER, 9).rotateX(-Math.PI / 2).translate(0, 0.29, 0.05));
  const kolkt = (mesh: THREE.Mesh, nog: number) => mesh.scale.set(0.8 + 0.2 * Math.sin(nog * 23), 1, 0.8 + 0.2 * Math.cos(nog * 19));
  const spoeling = klok(5, kolk, () => klink('spoelen'), kolkt);
  const spoel = doe('spoel', 'Doorspoelen', 'drukken', spoeling.start);
  return {
    bedienbaar: {
      id,
      naam: 'Wc',
      plek: () => plek([0, 0.97, -0.28]),
      sta: () => sta(0.85),
      bereik: 1.4,
      handelingen: () => (spoeling.loopt() ? [] : [spoel]),
      reden: () => (spoeling.loopt() ? 'Spoelt door' : null),
    },
    ververs: spoeling.ververs,
  };
}

/** De kraan loopt zolang je je handen wast. */
export function maakWastafel({ id, deel, plek, sta, klink }: Opstelling): Voorwerp {
  const water = deel(buis(0.007, 0.15, [0, 0.85, 0], WATER, 8));
  const begin = () => {
    klink('zeep');
    klink('kraan', WAS_S);
  };
  const straal = klok(WAS_S, water, begin, (mesh, nog) => (mesh.scale.x = 1 + 0.2 * Math.sin(nog * 37)));
  const was = doe('was', 'Handen wassen', 'handenwassen', straal.start);
  return {
    bedienbaar: {
      id,
      naam: 'Wastafel',
      plek: () => plek([0, 0.95, 0]),
      sta: () => sta(0.52),
      bereik: 1,
      handelingen: () => (straal.loopt() ? [] : [was]),
      reden: () => (straal.loopt() ? 'De kraan loopt' : null),
    },
    ververs: straal.ververs,
  };
}

/** Blaast een paar tellen; het lampje brandt zolang hij aanstaat. */
export function maakHanddroger({ id, deel, plek, sta, klink }: Opstelling): Voorwerp {
  const lamp = klok(DROOG_S, deel(doos([0.05, 0.02, 0.006], [0, 1.3, 0.086], licht('#7cc4ff', 1))), () => klink('droger', DROOG_S));
  const droog = doe('droog', 'Handen drogen', 'handenwassen', lamp.start);
  return {
    bedienbaar: {
      id,
      naam: 'Handdroger',
      plek: () => plek([0, 1.08, 0.05]),
      sta: () => sta(0.5),
      bereik: 1,
      handelingen: () => (lamp.loopt() ? [] : [droog]),
      reden: () => (lamp.loopt() ? 'De droger blaast' : null),
    },
    ververs: lamp.ververs,
  };
}
