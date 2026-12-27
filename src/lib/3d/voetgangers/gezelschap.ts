import type { Toeval } from '@/lib/rekenen/toeval';
import { heeftWielen, kiesMetgezel, maakMetgezellen, WIELMAAT, zitOpRollator } from '../metgezel';
import type { Drukte, Omstander } from '../navigatie';
import type { Beeld } from '../reizigers/beeld';
import type { Reiziger } from '../reizigers/typen';
import type { Gebaar, Plaats } from '../wereld/typen';

/** Hier heb je een vrije hand voor nodig. */
const BEZET: readonly Gebaar[] = ['telefoon', 'wachten', 'koffie'];

/** Een enkele keer blaft er een hond, en alleen in je buurt. */
const [BLAF_S, BLAF_M] = [{ minst: 25, extra: 50 }, 18];
/** Wie nog zo lang blijft staan, gaat even op zijn rollator zitten; de laatste tellen zijn om weer op te staan. */
const [ZITTEN_S, OPSTAAN_S] = [9, 3];

interface Opzet {
  aantal: number;
  beeld: Pick<Beeld, 'geefInHand'>;
  drukte: Drukte;
  /** Is hier straat, zodat een hond er kan lopen? */
  vrij: (plek: Plaats) => boolean;
  toeval: Toeval;
}

/** Wat voetgangers bij zich hebben: het komt en gaat met ze mee, en anderen lopen eromheen. */
export function maakGezelschap({ aantal, beeld, drukte, vrij, toeval }: Opzet) {
  const metgezellen = maakMetgezellen(aantal, { toeval, vrij });
  const [geblaft, rust]: [Plaats[], boolean[]] = [[], []];
  let blafOver = BLAF_S.minst * toeval();
  /** Om wie wat bij zich heeft lopen anderen heen, maar hijzelf niet. */
  const plaatsen = Array.from({ length: aantal }, (): Omstander => ({ plek: { x: 0, y: 0, z: 0 }, vx: 0, vz: 0 }));
  const eigenDrukte = plaatsen.map((eigen): Drukte => ({
    ...drukte, rond: (plek, ver, bezoek) => drukte.rond(plek, ver, (ander) => void (ander === eigen || bezoek(ander))),
  }));

  return {
    groep: metgezellen.groep,
    drukteVoor: ({ nr }: Reiziger): Drukte => (metgezellen.van(nr) ? eigenDrukte[nr]! : drukte),
    /** Wie op een bank zit, heeft hooguit een hond bij zich. */
    komt(r: Reiziger) {
      const keuze = kiesMetgezel(r.uiterlijk, 'stad', toeval);
      const wat = r.zit > 0 && keuze?.soort !== 'hond' ? null : keuze;
      metgezellen.geef(r.nr, wat);
      r.bijZich = wat?.soort ?? null;
      beeld.geefInHand(r, metgezellen.greep(r.nr));
      if (!wat) return;
      if (heeftWielen(wat)) r.metLift = true;
      if (wat.soort in WIELMAAT) r.tempo = Math.min(r.tempo, WIELMAAT[wat.soort as keyof typeof WIELMAAT].tempo);
    },
    gaat(r: Reiziger) {
      beeld.geefInHand(r, null);
      metgezellen.geef(r.nr, null);
    },
    /** Wie duwt, heeft zijn handen op de stang; wie een lijn of tas vasthoudt, pakt niet ook nog zijn telefoon. */
    houdVast(r: Reiziger) {
      const [{ houding }, wat] = [r, metgezellen.van(r.nr)];
      rust[r.nr] = r.fase === 'is er' && !r.aandacht && r.nog > (rust[r.nr] ? OPSTAAN_S : ZITTEN_S);
      if (wat?.soort === 'rollator' && rust[r.nr]) {
        const zit = zitOpRollator({ ...r.loper.plek, hoek: r.loper.hoek });
        Object.assign(houding, zit, { duwt: false, gebaar: 'staan', snelheid: 0 });
      } else if (wat) {
        if (BEZET.includes(houding.gebaar)) houding.gebaar = r.zit > 0 ? 'zitten' : 'staan';
        Object.assign(houding, { zit: r.zit > 0 && houding.zit, duwt: heeftWielen(wat) });
      }
    },
    /** Na de persoon zelf, want dan staat zijn hand goed. */
    zet(r: Reiziger, sec: number, teken: boolean) {
      // Wie op zijn rollator zit, zit andersom; de rollator zelf staat nog zoals hij hem neerzette.
      const { plek: { x, y, z }, hoek } = r.loper;
      metgezellen.zet(r.nr, { ...r.houding, x, y, z, hoek }, sec, teken);
    },
    klaar(sec: number, er: readonly Reiziger[], oog: Plaats) {
      metgezellen.klaar(sec, oog);
      geblaft.length = 0;
      if ((blafOver -= sec) > 0) return;
      blafOver = BLAF_S.minst + toeval() * BLAF_S.extra;
      const hoorbaar = ({ x, z }: Plaats) => Math.hypot(x - oog.x, z - oog.z) < BLAF_M;
      const dichtbij = er.filter(({ nr, loper }) => metgezellen.hond(nr) && hoorbaar(loper.plek));
      const waar = dichtbij.length > 0 && metgezellen.blaf(dichtbij[Math.floor(toeval() * dichtbij.length)]!.nr);
      if (waar) geblaft.push(waar);
    },
    /** Waar er in dit beeld een hond begon te blaffen. */
    geblaft: (): readonly Plaats[] => geblaft,
    /** Alles om omheen te lopen. */
    omstanders(er: readonly Reiziger[]): Omstander[] {
      return er.flatMap(({ nr, loper: { vx, vz } }) => {
        const ruimte = metgezellen.ruimte(nr);
        return ruimte ? [Object.assign(plaatsen[nr]!, ruimte, { vx, vz })] : [];
      });
    },
    opruimen: metgezellen.opruimen,
  };
}
export type Gezelschap = ReturnType<typeof maakGezelschap>;
