import type { Personagehouding } from '../../../personage/beweging/beweger';
import type { Uiterlijk } from '../../../personage/uiterlijk';
import type { Plaats, Stand } from '../../../wereld/typen';
import type { Spoorbocht } from '../../vorm/spoorbocht';
import type { Binnenkaart } from '../binnenkaart';
import type { Inzittende } from '../figuren';
import { draai, hoekNaar, inWereld, LOOP_MS, ver, type Ganger } from '../gang';
import { maakPassagier } from '../passagier';
import { maakBenen } from './benen';
import type { Controleopzet } from './beurt';
import { maakLampje } from './lampje';
import { maakRonde } from './ronde';

/** Hoort bij geen enkele rit, zodat de conducteur nooit iemand anders is. */
const NUMMERS_VANAF = 2_000_000_000;

interface Opzet {
  bocht: Spoorbocht;
  kaart: Binnenkaart;
  uiterlijk: Uiterlijk;
  nummer: number;
  /** Waar hij binnenkomt, en waar hij blijft als er niets te doen is. */
  begin: Stand;
  post: Stand;
}

/** De conducteur in de rijdende trein: hij staat bij zijn deur, en loopt soms langs om de kaartjes te controleren. */
export function maakTreinconducteur({ bocht, kaart, uiterlijk, nummer, begin, post }: Opzet) {
  const { hoek, ...plek } = begin;
  const wie: Ganger = { plek, hoek, weg: [], snelheid: 0 };
  const passagier = maakPassagier(0, NUMMERS_VANAF + nummer, uiterlijk);
  Object.assign(passagier, { dienst: 'conducteur' });
  Object.assign(passagier.houding, { zit: false, gebaar: 'staan' });
  const lampje = maakLampje();
  let ronde: ReturnType<typeof maakRonde> | null = null;
  let hinder = () => {};
  let doet: Partial<Personagehouding> = {};
  const benen = maakBenen(wie, kaart, () => hinder());
  benen.ga(post);

  const inzittende: Inzittende = {
    passagier, voorrang: 'altijd',
    waar: () => ({ langs: wie.plek.x, hoogte: wie.plek.y }),
    stand: () => ({ ...wie.plek, hoek: wie.hoek }),
    houd() {
      const staat = { gebaar: wie.snelheid > 0 ? 'lopen' : 'staan', blik: 0, scanner: ronde ? {} : undefined } as const;
      Object.assign(passagier.houding, {
        ...inWereld(bocht, { ...wie.plek, hoek: wie.hoek }), ...staat, snelheid: wie.snelheid, zichtbaar: benen.zichtbaar(), ...doet,
      });
    },
  };

  function stop() {
    ronde?.klaar();
    [ronde, doet] = [null, {}];
    benen.ga(post);
  }

  return {
    inzittende, lampje, stop,
    bezig: () => ronde !== null,
    /** Zoveel seconden loopt hij naar deze plek in de trein; zonder plek naar zijn eigen deur. */
    looptijd: (naar: Plaats = post) => ver(wie.plek, naar) / LOOP_MS,
    houdingSpeler: () => ronde?.houding() ?? null,
    begin(opzet: Controleopzet) {
      hinder = opzet.bijHinder;
      wie.weg = [];
      ronde = maakRonde(wie, opzet, benen, bocht);
    },
    /** `mensen` zijn wie er nu te zien zijn; `ik` is de speler, in de trein. */
    ververs(sec: number, mensen: readonly Inzittende[], ik: Plaats, rustig: boolean) {
      wie.snelheid = 0;
      const inGesprek = passagier.aandacht() !== null;
      if (inGesprek) draai(wie, hoekNaar(wie.plek, ik), sec);
      else if (wie.weg.length > 0) benen.loop(sec, ik, rustig);
      else benen.sta(sec);
      if (ronde) {
        const nu = ronde.ververs(sec, mensen);
        if (!nu) return stop();
        const { piept = null, ...houding } = nu;
        doet = houding;
        if (piept !== null) lampje.brand(piept);
      } else if (wie.weg.length === 0 && !inGesprek) draai(wie, post.hoek, sec);
      lampje.ververs(sec, doet.scanner?.bij, bocht.nul);
    },
  };
}

export type Treinconducteur = ReturnType<typeof maakTreinconducteur>;
