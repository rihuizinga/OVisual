import type { Plaats } from '../../wereld/typen';
import { NAAR_ACHTER, NAAR_VOREN } from '../indeling/stelsel';
import type { Deurplek, Sluis } from '../indeling/typen';
import type { Vel } from '../vorm/vel';
import type { Winkellicht } from '../vorm/verf';
import { maakDeurbeeld } from './deuren';

const [ONDER, HOOG] = [0.26, 0.66];
const [OPEN_PER_SEC, DICHT_PER_SEC] = [2.6, 1.6];
/** Zo dichtbij gaat het poortje naar binnen vanzelf open. */
const BIJ_M = 1.25;

/** Twee klapdeurtjes per doorgang. De ingang zwaait naar binnen, de uitgang naar de straat. */
function klapdeuren({ z, ingang, uitgang }: Sluis): Omit<Deurplek, 'sta'>[] {
  const paar = (naam: string, [midden, breed]: readonly [number, number], hoek: number) => ([1, -1] as const).map((kant) => {
    const links = hoek === NAAR_VOREN ? kant > 0 : kant < 0;
    const x = midden + ((links ? -1 : 1) * (breed - 0.06)) / 2;
    return { id: `${naam}-${kant}`, x, y: ONDER, z, hoek, breed: breed / 2 - 0.05, hoog: HOOG, kant };
  });
  return [...paar('ingang', ingang, NAAR_ACHTER), ...paar('uitgang', uitgang, NAAR_VOREN)];
}

export function maakPoortjes(sluis: Sluis, uitgangOpen: () => boolean, vel: Vel, licht: Winkellicht) {
  const stand = { ingang: 0, uitgang: 0 };
  const beeld = maakDeurbeeld('poort', klapdeuren(sluis), {
    stand: (id) => (id.startsWith('ingang') ? stand.ingang : stand.uitgang),
    damp: () => 0,
  }, vel, licht);
  const schuif = (nu: number, open: boolean, sec: number) =>
    (open ? Math.min(1, nu + sec * OPEN_PER_SEC) : Math.max(0, nu - sec * DICHT_PER_SEC));
  const bij = ({ x, z }: Plaats) => Math.hypot(x - sluis.ingang[0], z - sluis.z - 0.3) < BIJ_M && z > sluis.z - 0.75;
  return {
    groep: beeld.groep,
    /** `mensen` zijn plekken in de winkel zelf. Geeft terug of er iets bewoog. */
    ververs(sec: number, mensen: readonly Plaats[]): boolean {
      const vorige = stand.ingang + stand.uitgang;
      stand.ingang = schuif(stand.ingang, mensen.some(bij), sec);
      stand.uitgang = schuif(stand.uitgang, uitgangOpen(), sec);
      beeld.ververs();
      return vorige !== stand.ingang + stand.uitgang;
    },
  };
}
