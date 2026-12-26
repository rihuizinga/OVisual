import type { Plattegrond, Voorziening } from '@/services/ov/types';
import { maakNavigatie } from '../../../navigatie';
import { maakSpoorruimte } from '../../../navigatie/vloeren/spoorruimte';
import type { Plaats } from '../../../wereld/typen';
import { bouwStationswereld } from '../../bouwStationswereld';
import AMF from './AMF.json';
import ASD from './ASD.json';
import CL from './CL.json';
import DTCP from './DTCP.json';
import GV from './GV.json';
import GVC from './GVC.json';
import HT from './HT.json';
import HTN from './HTN.json';
import RTD from './RTD.json';
import SDM from './SDM.json';
import SHL from './SHL.json';
import UT from './UT.json';

/** Echte kaartgegevens, uitgesneden tot 260 meter rond het station, met alleen liften en winkels die een plek hebben. */
const kaarten = { UT, ASD, RTD, GVC, AMF, HT, SHL, HTN, CL, GV, DTCP, SDM };
export type Proefcode = keyof typeof kaarten;

export const laadKaart = (code: Proefcode) =>
  kaarten[code] as unknown as { plattegrond: Plattegrond; voorzieningen: Voorziening[] };

export function laad(code: Proefcode) {
  const { plattegrond, voorzieningen } = laadKaart(code);
  const station = bouwStationswereld(plattegrond, code, { algemeen: true, voorzieningen })!;
  const navigatie = maakNavigatie(station);
  const wacht = (id: string) => station.plekken.find(({ soort, vloer }) => soort === 'wachtplek' && vloer === id);
  const perrons = station.perrons.filter(({ sporen }) => sporen.length > 0).map(({ id, sporen }) => ({ id, sporen, plek: wacht(id)! }));
  const ruimte = maakSpoorruimte(station.sporen);
  /** Meters tot het hart van een spoor, als dat op ongeveer deze hoogte ligt. */
  const totSpoor = ({ x, y, z }: Plaats) => (Math.abs(y - station.basis) < 2.5 ? ruimte.tot(x, z) : Infinity);
  return { station, navigatie, perrons, totSpoor };
}
