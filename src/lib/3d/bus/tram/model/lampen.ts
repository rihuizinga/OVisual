import { voegSamen, zacht, type Verf, type Vorm } from '../../../station/basis/vormen';

const wit: Verf = { kleur: '#f4f6ff', ruw: 0.2, gloed: 1 };
const rood: Verf = { kleur: '#ff1a12', ruw: 0.3, gloed: 1 };

const paar = (x: number, y: number, z: number, maat: number, stijl: Verf): Vorm[] => [-1, 1].map((kant) =>
  zacht([maat * 1.5, maat, 0.05], [kant * x, y, z], stijl, 0.015, { draai: [0, kant * -32, 0] }));

/** Lampen in een kop. De tram is voor en achter gelijk: voorop branden de witte, achterop de rode. */
export const bouwLampvormen = () => ({
  rijden: voegSamen([...paar(0.92, 0.8, 0.15, 0.13, wit), ...paar(0.7, 0.8, 0.045, 0.08, wit)]),
  achter: voegSamen(paar(1.05, 0.64, 0.28, 0.08, rood)),
  remmen: voegSamen(paar(0.95, 0.64, 0.16, 0.08, rood)),
});
export const GLOED = { rijden: '#ffffff', achter: '#ff1a12', remmen: '#ff1a12' } as const;
