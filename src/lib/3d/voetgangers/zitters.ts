import type { Toeval } from '@/lib/rekenen/toeval';
import type { RustigeNavigatie } from '../navigatie';
import { DUUR } from '../personage/beweging/overgang';
import { kiesGebaar } from '../reizigers/gang/gebaren';
import { BUITEN, type Reiziger } from '../reizigers/typen';
import type { Plaats, Zitplek } from '../wereld/typen';
import { KRING_M } from './plekkeuze';

/** Zo ver voor een bank sta je als je opstaat, en zo dicht bij elkaar zijn twee plaatsen dezelfde. */
const [ERVOOR_M, ZELFDE_M] = [0.5, 0.45];
const [POGINGEN, DICHTST_M] = [12, 14];
/** Zo lang blijft iemand zitten. */
const ZIT_S = { minst: 50, extra: 150 };
const GEBAREN = ['zitten', 'telefoon', 'koffie', 'zitten'] as const;

export interface Zitplaats {
  zitje: Zitplek;
  /** Hier sta je als je opstaat. */
  ervoor: Plaats;
}

interface Opzet {
  navigatie: RustigeNavigatie;
  /** Banken en randen vlak bij een plek. */
  zitplekken: (bij: Plaats) => readonly Zitplek[];
  toeval: Toeval;
}

/** Mensen op de bankjes in de stad. */
export function maakZitters({ navigatie, zitplekken, toeval }: Opzet) {
  function plaatsVan(zitje: Zitplek): Zitplaats | null {
    const { x, y, z, hoek, uit } = zitje;
    const ervoor = uit ?? { x: x + Math.sin(hoek) * ERVOOR_M, y, z: z - Math.cos(hoek) * ERVOOR_M };
    const vloer = navigatie.vloerBij(ervoor);
    return vloer?.soort === 'straat' ? { zitje, ervoor: { ...ervoor, y: vloer.hoogte(ervoor.x, ervoor.z) } } : null;
  }

  return {
    /** Een lege plaats op een bank in de kring om je heen. `mag` zegt of iemand daar nu mag verschijnen. */
    zoek(ik: Plaats, bezet: readonly Plaats[], mag: (plek: Plaats) => boolean): Zitplaats | null {
      const isLeeg = ({ x, z }: Zitplek) => bezet.every((een) => Math.hypot(een.x - x, een.z - z) > ZELFDE_M);
      for (let n = 0; n < POGINGEN; n++) {
        const [hoek, ver] = [toeval() * Math.PI * 2, DICHTST_M + toeval() * (KRING_M * 0.7 - DICHTST_M)];
        const bij = { x: ik.x + Math.sin(hoek) * ver, y: ik.y, z: ik.z - Math.cos(hoek) * ver };
        const kan = zitplekken(bij).filter((zitje) => isLeeg(zitje) && mag(zitje));
        const plaats = kan.length > 0 ? plaatsVan(kan[Math.floor(toeval() * kan.length)]!) : null;
        if (plaats) return plaats;
      }
      return null;
    },
    /** Zet iemand meteen op zijn plaats. */
    neem(r: Reiziger, { zitje, ervoor }: Zitplaats) {
      const duur = ZIT_S.minst + toeval() * ZIT_S.extra;
      Object.assign(r, { zit: 1, fase: 'is er', nog: duur, gebaar: 'zitten' });
      r.stap = { naam: 'zit op een bank', gebied: BUITEN, doel: zitje, zitje, gebaren: GEBAREN, duur };
      Object.assign(r.loper, { plek: { ...ervoor, y: zitje.y }, hoek: zitje.hoek, vx: 0, vz: 0 });
      const { x, y, z, hoek } = zitje;
      Object.assign(r.houding, { x, y, z, hoek, zit: true, zitvlak: zitje.zitvlak, gebaar: 'zitten' });
    },
    /** Zit, en staat aan het eind op. Geeft waar zolang dat duurt. */
    leef(r: Reiziger, sec: number, rustig: boolean): boolean {
      if (!r.stap?.zitje) return false;
      r.loper.vx = r.loper.vz = 0;
      if (rustig) return true;
      r.nog -= sec;
      kiesGebaar(r, r.stap, true, sec, toeval);
      if (r.nog > 0) return true;
      r.zit = Math.max(0, r.zit - sec / DUUR.opstaan);
      if (r.zit > 0) return true;
      r.stap = null;
      const { plek } = r.loper;
      r.loper.plek = { ...plek, y: navigatie.vloerBij(plek)?.hoogte(plek.x, plek.z) ?? plek.y };
      r.houding.zitvlak = undefined;
      return false;
    },
  };
}

export type Zitters = ReturnType<typeof maakZitters>;
