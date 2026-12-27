import type { Plaats, Stand } from '../wereld/typen';
import { DOORLOOP, maakDeurdienst, type Deurbeeld, type Deurbeweging, type Deurdienst, type Deurgroep } from './deurdienst';
import { PERRON_HOOGTE, WAND, wereldstelsel, type Stelsel } from './loopvlakken';
import type { Deur } from './plan/typen';
import type { Spoorbocht, TreinPlek } from './vorm/spoorbocht';

/** Tussen deze maten, gemeten vanaf het midden van de trein, sta je in de weg van een deur die dichtgaat. */
const [WEG_BINNEN, WEG_BUITEN] = [1.2, 1.7];
/** Halve breedte van een mens. */
const RUIM = 0.25;

/** Waar de conducteur staat; overal met het gezicht naar het perron. Dezelfde namen als `Conducteurplek`. */
export interface Conducteursdeur {
  deur: number;
  binnen: Stand;
  deuropening: Stand;
  perron: Stand;
}

/** Eén deur aan de perronkant zoals hij er nu bij staat, voor het geluid. */
export interface Deurstaat {
  /** Dezelfde naam als de deurvloer. */
  id: string;
  /** Midden van de opening, op vloerhoogte. */
  plaats: Plaats;
  groep: Deurgroep;
  stand: number;
  beweging: Deurbeweging;
  knippert: boolean;
}

const midden = ({ van, tot }: Deur) => (van + tot) / 2;

/**
 * De conducteur neemt de deur die het dichtst bij het midden zit: van daar is de hele trein te overzien. Een deur met een
 * rolstoelplek laat hij vrij, als er een andere is.
 */
export function kiesConducteursdeur(deuren: Deur[], lengte: number, rolstoel: readonly { langs: number }[] = []): number {
  const isVrij = ({ van, tot }: Deur) => !rolstoel.some(({ langs }) => langs > van && langs < tot);
  const allesBezet = !deuren.some(isVrij);
  const vanMidden = deuren.map((deur) => (allesBezet || isVrij(deur) ? Math.abs(midden(deur) - lengte / 2) : Infinity));
  return vanMidden.indexOf(Math.min(...vanMidden));
}

export function plekkenVanConducteur({ naar, hoek }: Stelsel, deuren: Deur[], deur: number, kant: 1 | -1): Conducteursdeur {
  const keuze = deuren[deur]!;
  const langs = midden(keuze);
  const plek = (opzij: number, hoogte: number): Stand => ({ ...naar(langs, kant * opzij, hoogte), hoek: hoek(langs, [0, kant]) });
  return { deur, binnen: plek(0.6, keuze.onder), deuropening: plek(1.3, keuze.onder), perron: plek(WAND + 1, PERRON_HOOGTE) };
}

/** De deur waar iemand op deze plek tussen zou komen, of null. */
export function deurBij({ langs, opzij, hoogte }: TreinPlek, deuren: Deur[], kant: 1 | -1 | null): number | null {
  if (!kant || opzij * kant < WEG_BINNEN || opzij * kant > WEG_BUITEN) return null;
  const deur = deuren.findIndex(({ van, tot, onder, boven }) =>
    langs > van - RUIM && langs < tot + RUIM && hoogte > Math.min(onder, PERRON_HOOGTE) - 0.3 && hoogte < boven);
  return deur < 0 ? null : deur;
}

interface Deurkeuze {
  deuren: Deur[];
  eigen: number;
  kant: 1 | -1 | null;
  naam: string;
}

export function deurstaten(stelsel: Stelsel, { deuren, eigen, kant, naam }: Deurkeuze, dienst: Deurdienst): Deurstaat[] {
  if (!kant) return [];
  return deuren.map((deur, i) => {
    const groep = i === eigen ? 'eigen' : 'gewoon';
    return { id: `${naam}-deur-${i}`, plaats: stelsel.naar(midden(deur), kant * WAND, deur.onder), groep, ...dienst.bij(i) };
  });
}

interface Deurdeel {
  bocht: Spoorbocht;
  deuren: Deur[];
  eigen: number;
  beeld: Deurbeeld;
  naam: string;
}

/** Alles rond de deuren van een trein in de wereld: bewegen, wie erin staat, en waar de conducteur hoort. */
export function maakDeuren({ bocht, deuren, eigen, beeld, naam }: Deurdeel, rijdt: () => boolean, kant: () => 1 | -1 | null) {
  const dienst = maakDeurdienst({ ...beeld, aantal: deuren.length, eigen }, rijdt, kant);
  const inDeuropening = (plek: Plaats) => deurBij(bocht.naarTrein(plek), deuren, kant());
  function bezetDoor(mensen: readonly Plaats[]) {
    const bezet = new Set(mensen.map(inDeuropening));
    return (deur: number) => bezet.has(deur);
  }
  return {
    dienst, inDeuropening,
    open: (deur: number) => dienst.bij(deur).stand >= DOORLOOP,
    conducteursdeur() {
      const zij = kant();
      return zij && eigen >= 0 ? plekkenVanConducteur(wereldstelsel(bocht), deuren, eigen, zij) : null;
    },
    deurstaten: () => deurstaten(wereldstelsel(bocht), { deuren, eigen, kant: kant(), naam }, dienst),
    volgVertrek(nog: number, mensen: readonly Plaats[] = []) {
      dienst.volg(nog, bezetDoor(mensen));
    },
    stap: (sec: number, mensen: readonly Plaats[]) => dienst.stap(sec, bezetDoor(mensen)),
  };
}
