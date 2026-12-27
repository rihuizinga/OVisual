import type { Schapsoort } from '@/lib/winkel/producten';
import { NAAR_ACHTER, NAAR_LINKS, NAAR_RECHTS, NAAR_VOREN } from './stelsel';
import type { Meubel, Meubelsoort, Sluis, Winkelmaat } from './typen';

export const DEUR_M = 0.7;
export const KOELING = { diep: 0.72, hoog: 2.15 };
export const SCHAP = { diep: 0.42, hoog: 2 };
export const GONDEL = { diep: 0.36, hoog: 1.35 };
export const BAK = { diep: 0.36, hoog: 1.05 };
export const BAK_M = 0.42;
export const HOEK_M = 0.06;

export interface Opstelling {
  meubels: Meubel[];
  sluis: Sluis | null;
}

/** Nummert meubels, zodat elk ding een vaste naam heeft. */
export class Zetter {
  readonly meubels: Meubel[] = [];
  private readonly half: number;
  private readonly maat: Winkelmaat;

  constructor(maat: Winkelmaat) {
    this.maat = maat;
    this.half = maat.breed / 2;
  }

  zet(soort: Meubelsoort, plek: Pick<Meubel, 'x' | 'z' | 'hoek' | 'breed' | 'diep' | 'hoog'>, inhoud?: readonly Schapsoort[]) {
    if (plek.breed < 0.3) return;
    this.meubels.push({ id: `${soort}-${this.meubels.length}`, soort, ...plek, ...(inhoud && { inhoud }) });
  }

  /** Tegen de achterwand, tussen twee plekken op x. */
  achter(soort: Meubelsoort, van: number, tot: number, maat: { diep: number; hoog: number }, inhoud?: readonly Schapsoort[]) {
    this.zet(soort, { x: (van + tot) / 2, z: -this.maat.diep + HOEK_M, hoek: NAAR_VOREN, breed: tot - van, ...maat }, inhoud);
  }

  /** Tegen een zijwand; `van` en `tot` zijn meters vanaf de voorkant. */
  opzij(kant: -1 | 1, soort: Meubelsoort, van: number, tot: number, maat: { diep: number; hoog: number }, inhoud?: readonly Schapsoort[]) {
    const hoek = kant < 0 ? NAAR_RECHTS : NAAR_LINKS;
    this.zet(soort, { x: kant * (this.half - HOEK_M), z: -(van + tot) / 2, hoek, breed: tot - van, ...maat }, inhoud);
  }

  /** Met de rug naar de etalage. */
  voor(soort: Meubelsoort, van: number, tot: number, maat: { diep: number; hoog: number }, inhoud?: readonly Schapsoort[]) {
    this.zet(soort, { x: (van + tot) / 2, z: -0.14, hoek: NAAR_ACHTER, breed: tot - van, ...maat }, inhoud);
  }

  /** Twee lage schappen met de ruggen tegen elkaar. */
  gondels(eerste: number, links: number, rechts: number, inhoud: readonly (readonly Schapsoort[])[]) {
    const laatste = this.maat.diep - KOELING.diep - 1.15 - GONDEL.diep;
    let beurt = 0;
    for (let z = eerste; z <= laatste; z += 2.4) {
      const aantal = Math.max(1, Math.round((rechts - links) / 4.2));
      const vak = (rechts - links + 1.3) / aantal;
      for (let i = 0; i < aantal; i++) {
        const plek = { x: links + vak * i + (vak - 1.3) / 2, z: -z, breed: vak - 1.3, ...GONDEL };
        this.zet('schap', { ...plek, hoek: NAAR_VOREN }, inhoud[beurt++ % inhoud.length]);
        this.zet('schap', { ...plek, hoek: NAAR_ACHTER }, inhoud[beurt++ % inhoud.length]);
      }
    }
  }
}
