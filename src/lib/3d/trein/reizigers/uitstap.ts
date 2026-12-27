import { klem } from '@/lib/rekenen/getal';
import { DUUR } from '../../personage/beweging/overgang';
import type { Plaats, Stand } from '../../wereld/typen';
import { ver } from './gang';
import type { Mens } from './meereizigers';

/** Zoveel mensen die onderweg instapten, gaan er per station hooguit weer uit, en zo groot is dat deel. */
const [MEEST, DEEL] = [3, 1 / 3];
/** Met weinig beweging loopt niemand: je vervaagt bij je stoel en staat dan bij de deur. */
const VERVAAG_S = 0.45;
const ER_M = 0.3;

interface Opzet {
  mensen: Mens[];
  /** Waar je op het balkon kunt wachten. */
  staplekken: readonly Stand[];
  gaNaar: (mens: Mens, doel: Stand) => boolean;
  isVrij: (plek: Plaats, mens: Mens) => boolean;
}

/** Wie onderweg instapte, gaat er later ook weer uit: vlak voor het station opstaan en naar de deur lopen. */
export function maakUitstap({ mensen, staplekken, gaNaar, isVrij }: Opzet) {
  const vaag = new Map<Mens, number>();
  const bezig = ({ passagier }: Mens) => passagier.aandacht() !== null || Boolean(passagier.controle);

  function kiesPlek(mens: Mens): boolean {
    const [plek] = staplekken.filter((een) => isVrij(een, mens)).sort((a, b) => ver(a, mens.plek) - ver(b, mens.plek));
    if (plek) mens.eruit = plek;
    return plek !== undefined;
  }

  /** Van de stoel naar de deur zonder te lopen. */
  function verschijn(mens: Mens, sec: number) {
    const was = vaag.get(mens) ?? -VERVAAG_S;
    const nu = was + sec;
    if (was < 0 && nu >= 0 && gaNaar(mens, mens.eruit!)) {
      const { hoek, ...plek } = mens.eruit!;
      Object.assign(mens, { plek, hoek, zit: 0, weg: [] });
    }
    vaag.set(mens, nu);
    mens.passagier.houding.zichtbaar = klem(Math.abs(nu) / VERVAAG_S);
  }

  return {
    /** Bijna bij het station: een paar mensen maken zich klaar. */
    vraag(rustig: boolean) {
      const zitten = mensen.filter((mens) => mens.stoel && mens.zit === 1 && !mens.eruit && !bezig(mens));
      let nog = Math.min(MEEST, Math.ceil(zitten.length * DEEL));
      // Wie het langst zit, gaat het eerst.
      for (const mens of zitten) {
        if (nog === 0) break;
        if (!kiesPlek(mens)) continue;
        nog--;
        if (rustig) vaag.set(mens, -VERVAAG_S);
      }
    },
    /** Eén beeld opstaan. Geeft waar zolang iemand daarmee bezig is. */
    staatOp(mens: Mens, sec: number): boolean {
      if (vaag.has(mens)) {
        verschijn(mens, sec);
        if (vaag.get(mens)! < VERVAAG_S) return true;
        vaag.delete(mens);
      }
      if (!mens.eruit || !mens.stoel) return false;
      mens.zit = Math.max(0, mens.zit - sec / DUUR.opstaan);
      if (mens.zit === 0 && !gaNaar(mens, mens.eruit)) mens.eruit = null;
      return true;
    },
    /** Haalt iemand uit de trein die bij de deur klaarstaat; null als er nu niemand is. */
    neem(): Mens | null {
      const er = mensen.findIndex((mens) =>
        mens.eruit && !vaag.has(mens) && !mens.stoel && mens.weg.length === 0 && ver(mens.plek, mens.eruit) < ER_M && !bezig(mens));
      return er < 0 ? null : mensen.splice(er, 1)[0]!;
    },
  };
}
