import type { Omstander } from '../../navigatie';
import type { Plaats, Stand } from '../../wereld/typen';
import type { Beeld } from '../beeld';
import { ver } from '../plek/meten';
import type { Medewerker } from './medewerker';
import { loopJeDoor, type maakVolger } from './volgen';

type Fase = 'weg' | 'straks' | 'zoekt' | 'komt' | 'bij je' | 'klaar' | 'gaat';

/** Zo lang wacht iemand op je antwoord. */
const WACHT_S = 45;
/** Loop je verder weg dan dit, dan loopt diegene weer mee. */
export const WEG_M = 3.2;
/** Zo lang blijft iemand na het antwoord nog even staan, en zo lang mag het teruglopen duren. */
const [NAZEGGEN_S, WEGLOPEN_S, WANDELT_MS] = [3.2, 40, 1.3];

interface Opzet {
  wie: Medewerker;
  volger: ReturnType<typeof maakVolger>;
  speler: Omstander;
  /** Weinig beweging: iemand verschijnt rustig bij je en loopt niet. */
  rustig: boolean;
  /** Waar iemand vandaan komt; null als er geen goede plek is. */
  zoekPlek: () => Promise<Stand | null>;
  ziet: (plek: Plaats) => boolean;
  geeftOp: string;
}

/** Loopt terug en gaat uit beeld; geeft waar als iemand weg is. */
function vertrek({ wie, rustig, ziet }: Opzet, sec: number, duurt: number): boolean {
  wie.r.tempo = WANDELT_MS;
  const er = rustig || duurt > WEGLOPEN_S || wie.loper.ververs(sec, wie.thuis()) === 'klaar' || !ziet(wie.r.loper.plek);
  return er && wie.vervaag(sec);
}

/** Iemand komt naar je toe, vraagt iets, wacht op je antwoord en gaat weer. Je kunt altijd gewoon weglopen. */
export function maakBezoek(opzet: Opzet) {
  const { wie, volger, speler, rustig, zoekPlek, geeftOp } = opzet;
  let [fase, nog, vraag]: [Fase, number, string] = ['weg', 0, ''];
  const ga = (naar: Fase, sec = 0) => void ([fase, nog] = [naar, sec]);

  const loslaten = (naar: 'komt' | 'gaat') => void [wie.laatLos(), ga(naar)];

  function verschijn(plek: Stand) {
    wie.verschijn(plek);
    volger.begin();
    ga('komt');
  }

  function zoek() {
    if (rustig) return loopJeDoor(speler) ? undefined : verschijn(volger.voorJou());
    ga('zoekt');
    void zoekPlek().then((plek) => fase === 'zoekt' && (plek ? verschijn(plek) : ga('weg')));
  }

  function rondAf(zin: string, blij = true) {
    wie.loper.stop();
    wie.kijkAan('praten', blij ? 'blij' : 'neutraal');
    wie.roep(zin);
    ga('klaar', NAZEGGEN_S);
  }

  function kom(sec: number) {
    const stand = volger.ververs(sec);
    if (stand === 'geeft op') return rondAf(geeftOp, false);
    if (stand !== 'erbij') return;
    wie.inBeeld();
    wie.roep(vraag);
    ga('bij je', WACHT_S);
  }

  function wacht() {
    if (nog <= 0) return rondAf(geeftOp, false);
    wie.kijkAan(nog > WACHT_S - NAZEGGEN_S ? 'praten' : 'luisteren');
    if (ver(wie.r.loper.plek, speler.plek) <= WEG_M) return;
    if (rustig) return rondAf(geeftOp, false);
    loslaten('komt');
  }

  return {
    r: wie.r,
    rondAf,
    /** Staat iemand nu voor je op antwoord te wachten? */
    wacht: () => fase === 'bij je',
    gaatOverJou: () => fase === 'komt' || fase === 'bij je',
    /** Straks, na `over` tellen, komt er iemand met deze vraag. Is die er nog, dan komt die meteen terug. */
    begin(met: string, over: number) {
      vraag = met;
      if (fase === 'weg') return ga('straks', over);
      if (fase !== 'klaar' && fase !== 'gaat') return;
      volger.begin();
      loslaten('komt');
    },
    ververs(sec: number, beeld: Beeld) {
      const was = fase;
      nog -= sec;
      if (fase === 'straks' && nog <= 0) zoek();
      else if (fase === 'komt') kom(sec);
      else if (fase === 'bij je') wacht();
      else if (fase === 'klaar' && nog <= 0) loslaten('gaat');
      else if (fase === 'gaat' && vertrek(opzet, sec, -nog)) ga('weg');
      if (wie.r.aanwezig || was === 'gaat') wie.toon(sec, beeld, fase === 'gaat' || fase === 'weg');
    },
  };
}
