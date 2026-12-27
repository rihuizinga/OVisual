import type { Gastspeler, Piano } from '../../piano/maakPiano';
import type { Plaats } from '../../wereld/typen';
import { begin, type Loopwereld } from '../gang/lopen';
import { ver } from '../plek/meten';
import type { Reiziger, Stap } from '../typen';

export type Pianoplek = Pick<Piano, 'laatSpelen' | 'houdVrij' | 'liedjes' | 'kruk' | 'sta' | 'plek' | 'optreden' | 'applaus' | 'bezet'>;

/** Zo lang duurt het tot er iemand gaat spelen: de eerste keer, en daarna. */
const [EERSTE_S, DAARNA_S] = [[45, 150], [150, 360]] as const;
/** Alleen als jij het kunt horen. */
const HOORT_M = 40;
/** Wie zo dichtbij is, houdt de kruk vrij. Komt iemand er zo lang niet, dan gaat die iets anders doen. */
const [VLAKBIJ_M, TE_LANG_S] = [2, 60];
/** Zo lang blijft iemand na de laatste toon nog zitten. */
const NAGENIETEN_S = 4;

interface Opzet {
  piano: Pianoplek;
  wereld: Loopwereld;
  ik: () => Plaats;
  /** Iemand uit de buurt die tijd heeft. */
  kies: () => Reiziger | null;
}

interface Beurt {
  r: Reiziger;
  wie: number;
  stap: Stap;
  speelt: Gastspeler | null;
  duurt: number;
  /** Seconden sinds de laatste toon; null zolang het liedje nog niet uit is. */
  na: number | null;
}

/** Af en toe gaat er een reiziger achter de piano zitten en speelt een liedje. */
export function maakGast({ piano, wereld, ik, kies }: Opzet) {
  const { toeval } = wereld;
  const tussen = ([van, tot]: readonly [number, number]) => van + toeval() * (tot - van);
  let [wacht, beurt]: [number, Beurt | null] = [tussen(EERSTE_S), null];

  function begint() {
    const r = kies();
    if (!r) return void (wacht = 5);
    const stap: Stap = {
      naam: 'gaat piano spelen', gebied: wereld.wegwijzer.gebiedVan(piano.sta) ?? '', doel: piano.sta,
      zitje: piano.kruk, duur: Infinity, gebaren: ['zitten'],
    };
    wereld.plekken.laatLos(r.nr);
    wereld.plekken.neem(r.nr, piano.sta);
    begin(r, stap, wereld);
    beurt = { r, wie: r.wie, stap, speelt: null, duurt: 0, na: null };
  }

  /** De piano is weer vrij, en iemand gaat verder met zijn dag. */
  function eindig({ r, wie, stap, speelt }: Beurt) {
    speelt?.stop();
    piano.houdVrij(false);
    [beurt, wacht] = [null, tussen(DAARNA_S)];
    if (r.wie !== wie) return;
    r.houding.handen = undefined;
    if (r.stap === stap) r.stap = r.zit === 0 ? null : stap;
  }

  function speel(nu: Beurt, sec: number) {
    const { r } = nu;
    if (!nu.speelt) {
      const keuze = piano.liedjes();
      nu.speelt = piano.laatSpelen(keuze[Math.floor(toeval() * keuze.length)]!.id);
      if (!nu.speelt) nu.na = NAGENIETEN_S;
    }
    if (nu.speelt?.klaar()) nu.na = (nu.na ?? 0) + sec;
    r.houding.handen = nu.speelt?.klaar() === false ? nu.speelt.handen() : undefined;
    // Vanaf hier staat iemand op; `eindig` komt als die weer op zijn benen staat.
    if (nu.na !== null && nu.na >= NAGENIETEN_S) r.nog = 0;
  }

  function volg(nu: Beurt, sec: number) {
    const { r, wie, stap } = nu;
    nu.duurt += sec;
    const weg = !r.aanwezig || r.wie !== wie || r.stap !== stap || r.rit !== null;
    const teLaat = r.zit === 0 && (nu.duurt > TE_LANG_S || piano.bezet() === 'jij');
    if (weg || teLaat) return eindig(nu);
    if (ver(r.loper.plek, piano.sta) < VLAKBIJ_M) piano.houdVrij(true);
    if (r.nog > 0 && r.zit === 1) speel(nu, sec);
  }

  return {
    ververs(sec: number) {
      if (beurt) return volg(beurt, sec);
      wacht -= sec;
      if (wacht <= 0 && !piano.bezet() && ver(ik(), piano.sta) < HOORT_M && Math.abs(ik().y - piano.sta.y) < 2) begint();
    },
    /** Wie er nu speelt of ernaartoe loopt. */
    wie: () => beurt?.r ?? null,
    stop: () => void (beurt && eindig(beurt)),
  };
}
