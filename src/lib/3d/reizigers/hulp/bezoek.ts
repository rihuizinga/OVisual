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
  let [fase, nog, vraag, daarna]: [Fase, number, string, 'komt' | 'gaat'] = ['weg', 0, '', 'gaat'];
  const ga = (naar: Fase, sec = 0) => void ([fase, nog] = [naar, sec]);

  const loslaten = (naar: 'komt' | 'gaat') => void [wie.laatLos(), volger.begin(), ga(naar)];

  function verschijn(plek: Stand | null) {
    if (!plek) return ga('weg');
    wie.verschijn(plek);
    volger.begin();
    ga('komt');
  }
  function zoek() {
    if (rustig) return loopJeDoor(speler) ? undefined : verschijn(volger.voorJou());
    ga('zoekt');
    void zoekPlek().then((plek) => fase === 'zoekt' && verschijn(plek));
  }

  function rondAf(zin: string, blij = true, dan: 'komt' | 'gaat' = 'gaat') {
    wie.loper.stop();
    wie.kijkAan('praten', blij ? 'blij' : 'neutraal');
    wie.roep(zin);
    daarna = dan;
    ga('klaar', NAZEGGEN_S);
  }

  function kom(sec: number) {
    const stand = volger.ververs(sec);
    if (stand === 'geeft op') return rondAf(geeftOp, false);
    if (stand === 'erbij') void [wie.inBeeld(), wie.roep(vraag), ga('bij je', WACHT_S)];
  }

  function wacht() {
    const weg = ver(wie.r.loper.plek, speler.plek) > WEG_M;
    if (nog <= 0 || (weg && rustig)) return rondAf(geeftOp, false);
    wie.kijkAan(nog > WACHT_S - NAZEGGEN_S ? 'praten' : 'luisteren');
    if (weg) loslaten('komt');
  }

  return {
    r: wie.r,
    /** Zegt nog iets en gaat dan weg, of komt je daarna toch weer achterna. */
    rondAf,
    /** Staat iemand nu voor je op antwoord te wachten? */
    wacht: () => fase === 'bij je',
    /** Er is niemand, en er komt ook niemand aan. */
    vrij: () => fase === 'weg',
    /** Het hoeft niet meer: wie nog niet te zien is, komt niet. */
    staak: () => void ((fase === 'straks' || fase === 'zoekt') && ga('weg')),
    gaatOverJou: () => fase === 'komt' || fase === 'bij je',
    /** Straks, na `over` tellen, komt er iemand met deze vraag. Is die er nog, dan komt die meteen terug. */
    begin(met: string, over: number) {
      vraag = met;
      if (fase === 'weg') return ga('straks', over);
      if (fase !== 'klaar' && fase !== 'gaat') return;
      loslaten('komt');
    },
    ververs(sec: number, beeld: Beeld) {
      const was = fase;
      nog -= sec;
      if (fase === 'straks' && nog <= 0) zoek();
      else if (fase === 'komt') kom(sec);
      else if (fase === 'bij je') wacht();
      else if (fase === 'klaar' && nog <= 0) loslaten(daarna);
      else if (fase === 'gaat' && vertrek(opzet, sec, -nog)) ga('weg');
      if (wie.r.aanwezig || was === 'gaat') wie.toon(sec, beeld, fase === 'gaat' || fase === 'weg');
    },
  };
}
