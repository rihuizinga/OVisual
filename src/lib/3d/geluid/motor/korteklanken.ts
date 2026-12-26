import type { Kortrecept } from '../bron/kort';
import type { Kist } from '../bron/speler';
import type { Mengtafel } from '../mix/mengtafel';
import { OVERAL, plaats, type Oor } from '../mix/plaatsing';
import { richt, zetVast } from '../mix/richten';
import { MAX_KORT } from '../mix/stemmen';
import { maakStrook, type Strook } from '../mix/stroken';
import type { Plaats } from '../../wereld/typen';

const HOORBAAR = 0.004;
/** Zo snel dooft een klank die plaats moet maken: te kort om te missen, te lang om te tikken. */
const WIJK_S = 0.035;

/** Langer wachten we niet op het uitrekenen: dan maar meteen, want een fluitje mag niet ontbreken. */
const GEDULD_S = 0.7;
const MAX_WACHTEND = 12;

interface Baan {
  strook: Strook;
  kraan: GainNode | null;
  /** Verdrongen klanken die nog even nadoven; later los te maken. */
  oud: GainNode[];
  tot: number;
  score: number;
}

/** Speelt korte klanken op een vast aantal banen. Is alles bezet, dan wint wat het hardst en belangrijkst is. */
export function maakKorteKlanken(kist: Kist, tafel: Mengtafel) {
  const banen: Baan[] = Array.from({ length: MAX_KORT }, () => ({ strook: maakStrook(kist.ctx), kraan: null, oud: [], tot: 0, score: 0 }));

  function kiesBaan(score: number, nu: number): { baan: Baan; begin: number } | null {
    const vrij = banen.find(({ tot }) => tot <= nu);
    if (vrij) return { baan: vrij, begin: nu };
    const zwakste = banen.reduce((a, b) => (b.score < a.score ? b : a));
    if (zwakste.score >= score) return null;
    if (zwakste.kraan) richt(zwakste.kraan.gain, 0, nu, WIJK_S / 5);
    return { baan: zwakste, begin: nu + WIJK_S };
  }

  const wachtend: { recept: Kortrecept; plek?: Plaats; tot: number }[] = [];

  return {
    /** Geeft terug of je de klank hoort. Is hij nog niet uitgerekend, dan klinkt hij een fractie later. */
    speel(recept: Kortrecept, oor: Oor, plek?: Plaats, nuMoet = false): boolean {
      const plaatsing = plek ? plaats(oor, plek, recept.bereik) : OVERAL;
      const volume = plaatsing.volume * recept.volume;
      if (volume < HOORBAAR) return false;
      const nu = kist.ctx.currentTime;
      if (!nuMoet && !kist.voorraad.heeft(recept.nodig)) {
        if (wachtend.length < MAX_WACHTEND) wachtend.push({ recept, plek, tot: nu + GEDULD_S });
        return true;
      }
      const keuze = kiesBaan(volume * recept.belang, nu);
      if (!keuze) return false;
      const { baan, begin } = keuze;
      const kraan = kist.ctx.createGain();
      zetVast(kraan.gain, 1);
      kraan.connect(baan.strook.in);
      baan.strook.begin(plaatsing, volume, tafel.ingang(recept.kanaal, recept.zone), begin);
      if (begin === nu) baan.oud.splice(0).forEach((vorige) => vorige.disconnect());
      if (baan.kraan) baan.oud.push(baan.kraan);
      Object.assign(baan, { kraan, score: volume * recept.belang, tot: begin + recept.speel(kist, kraan, begin) + 0.03 });
      return true;
    },
    /** Elk beeld: speelt wat intussen klaar is. */
    ververs(oor: Oor) {
      const nu = kist.ctx.currentTime;
      for (const { recept, plek, tot } of wachtend.splice(0)) {
        const klaar = kist.voorraad.heeft(recept.nodig);
        if (klaar || nu > tot) this.speel(recept, oor, plek, true);
        else wachtend.push({ recept, plek, tot });
      }
    },
    bezig: (nu: number) => banen.filter(({ tot }) => tot > nu).length,
  };
}
