import type { Toeval } from '@/lib/rekenen/toeval';
import type { Gebaar, Stand } from '../wereld/typen';
import type { Plekken } from './plek/plekken';
import type { Zitje } from './plek/zitjes';
import { BUITEN, GEMEENTE, type Doen, type Gebied, type Reisdoel, type Reiziger, type Stap } from './typen';
import type { Zicht } from './plek/zicht';

/** Wat iemand onder het wachten afwisselt. */
const WACHTEN: readonly Gebaar[] = ['wachten', 'staan', 'telefoon', 'telefoon', 'koffie', 'kijken', 'wachten'];
const ZITTEN: readonly Gebaar[] = ['zitten', 'telefoon', 'telefoon', 'koffie', 'zitten'];
const OM_DE_BEURT: readonly Gebaar[] = ['praten', 'luisteren'];
/** Een klein kastje op armhoogte, vlak voor je. */
const AUTOMAAT = { ver: 0.55, hoog: 1.15 };

const kiesUit = (toeval: Toeval, lijst: readonly Doen[]): Doen => lijst[Math.floor(toeval() * lijst.length)]!;
const kans = (toeval: Toeval, deel: number, doen: Doen): Doen[] => (toeval() < deel ? [doen] : []);

/** Wat iemand op dit station komt doen, van binnenkomen tot weggaan. */
export function maakPlan(reisdoel: Reisdoel, haast: boolean, toeval: Toeval): Doen[] {
  if (reisdoel === 'komt aan') {
    const even = haast ? [] : [...kans(toeval, 0.12, 'bord'), ...kans(toeval, 0.15, 'staan')];
    return [...even, 'naar buiten'];
  }
  if (reisdoel === 'is er even') {
    const eerst = [...kans(toeval, 0.12, 'balie'), ...kans(toeval, 0.5, 'bord')];
    return [...eerst, kiesUit(toeval, ['zitten', 'staan', 'voor de deur']), 'naar buiten'];
  }
  if (reisdoel === 'gemeente') return ['wachten op beurt', 'gemeentebalie', 'naar buiten'];
  if (haast) return ['perron', 'vertrek'];
  return [
    ...kans(toeval, 0.2, 'automaat'), ...kans(toeval, 0.07, 'balie'), ...kans(toeval, 0.5, 'bord'), ...kans(toeval, 0.2, 'zitten'),
    ...kans(toeval, 0.2, 'perronbord'), 'perron', 'vertrek',
  ];
}

interface Kiezer {
  plekken: Plekken;
  /** De verdieping bij de ingang. */
  hal: Gebied;
  zicht: Zicht;
  toeval: Toeval;
  /** Kun je bij Reisinformatie nu iets vragen? */
  balieOpen: () => boolean;
  /** Een stoel aan een vrije balie van de gemeente. */
  gemeentestoel: (nr: number) => Zitje | null;
}

/** Bij de gemeente: eerst op een blauwe bank tot je nummer komt, en dan aan de balie. */
const maakGemeentestap = ({ plekken, gemeentestoel, toeval }: Kiezer) => (r: Reiziger, aanBalie: boolean): Stap | null => {
  const plek = aanBalie ? gemeentestoel(r.nr) : plekken.zitje(r.nr, GEMEENTE, undefined, (id) => id.startsWith('gemeente-bank-'));
  if (!plek) return null;
  const hier = { gebied: GEMEENTE, zitje: plek.zitje, doel: plek.doel };
  return aanBalie
    ? { ...hier, naam: 'zit aan een balie van de gemeente', duur: 40 + toeval() * 50, gebaren: OM_DE_BEURT }
    : { ...hier, naam: 'wacht op zijn nummer', duur: 25 + toeval() * 55, gebaren: ZITTEN };
};

const maakAutomaatstap = ({ plekken: { rij }, hal, toeval }: Kiezer) => (r: Reiziger): Stap | null => {
  const welke = rij.sluitAan(r.nr);
  if (welke === null) return null;
  const { plek } = rij.plaats(r.nr, welke);
  const { x, y, z, hoek } = rij.plaats(-1, welke).plek;
  const reik = { x: x + Math.sin(hoek) * AUTOMAAT.ver, y: y + AUTOMAAT.hoog, z: z - Math.cos(hoek) * AUTOMAAT.ver };
  return { naam: 'koopt een kaartje', gebied: hal, doel: plek, duur: 12 + toeval() * 12, gebaren: ['drukken'], rij: welke, reik };
};

/** Zoekt bij wat iemand wil doen een plek die nu vrij is. Null: dat lukt nu niet, sla het over. */
export function maakStappen(kiezer: Kiezer) {
  const { plekken, hal, zicht, toeval, balieOpen } = kiezer;
  const [automaat, gemeente] = [maakAutomaatstap(kiezer), maakGemeentestap(kiezer)];
  const tussen = (van: number, tot: number) => van + toeval() * (tot - van);
  const sta = (naam: string, gebied: Gebied, doel: Stand | null, duur: number, gebaren = WACHTEN): Stap | null =>
    doel && { naam, gebied, doel, duur, gebaren };

  function zit(r: Reiziger, gebied: Gebied): Stap | null {
    const plek = plekken.zitje(r.nr, gebied, gebied === hal ? undefined : r.loper.plek);
    return plek && { naam: 'zit even', gebied, zitje: plek.zitje, doel: plek.doel, duur: tussen(50, 170), gebaren: ZITTEN };
  }

  /** Vraagt iets bij Reisinformatie; is die dicht of staat er een lange rij, dan niet. */
  function balie(r: Reiziger): Stap | null {
    const welke = balieOpen() ? plekken.rij.sluitAanBijBalie(r.nr) : null;
    if (welke === null) return null;
    const { plek } = plekken.rij.plaats(r.nr, welke);
    return { naam: 'vraagt iets bij Reisinformatie', gebied: hal, doel: plek, duur: tussen(14, 30), gebaren: OM_DE_BEURT, rij: welke };
  }

  /** Op het perron staan de meesten; wie langer wacht, gaat liever zitten. */
  function perron(r: Reiziger, gebied: Gebied): Stap | null {
    const staand = () => {
      const stap = sta('wacht op de trein', gebied, plekken.staan(r.nr, gebied, r.spoor), tussen(60, 200));
      return stap && { ...stap, naarSpoor: true };
    };
    return toeval() < 0.4 ? (zit(r, gebied) ?? staand()) : staand();
  }

  function kies(r: Reiziger, doen: Doen): Stap | null {
    const opPerron = plekken.perronVan(r.spoor) ?? hal;
    switch (doen) {
      case 'bord': return sta('kijkt op het vertrekbord', hal, plekken.bord(r.nr, hal), tussen(8, 20), ['kijken']);
      case 'perronbord': return sta('kijkt op het vertrekbord', opPerron, plekken.bord(r.nr, opPerron), tussen(5, 11), ['kijken']);
      case 'automaat': return automaat(r);
      case 'balie': return balie(r);
      case 'wachten op beurt': return gemeente(r, false);
      case 'gemeentebalie': return gemeente(r, true);
      case 'zitten': return zit(r, hal);
      case 'staan': return sta('wacht op iemand', hal, plekken.rustigePlek(r.nr, hal), tussen(45, 140));
      case 'voor de deur': return sta('wacht buiten op iemand', BUITEN, plekken.voorDeur(r.nr), tussen(45, 140));
      case 'perron': return perron(r, opPerron);
      case 'vertrek': {
        const stap = perron(r, opPerron);
        return stap && { ...stap, weg: true, duur: tussen(20, 60) };
      }
      case 'naar buiten': {
        const stap = sta('gaat naar buiten', BUITEN, plekken.neem(r.nr, plekken.buiten(zicht)), 0, ['staan']);
        return stap && { ...stap, weg: true };
      }
    }
  }

  /** Wat iemand hierna doet. Aan het eind van het plan blijft iemand het laatste herhalen, tot die ongezien weg kan. */
  return (r: Reiziger): Stap | null => {
    plekken.laatLos(r.nr);
    while (r.plan.length > 0) {
      const doen = r.plan.length > 1 ? r.plan.shift()! : r.plan[0]!;
      const stap = kies(r, doen);
      if (stap || r.plan[0] === doen) return stap;
    }
    return null;
  };
}

export type Stappenkiezer = ReturnType<typeof maakStappen>;
