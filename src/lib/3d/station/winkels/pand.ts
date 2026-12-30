import type { Punt } from '../../spoor/spoorpad';
import type { Zijdeur } from '../../winkel/indeling/typen';
import type { Bouwplaats, Laag } from '../basis/bouwplaats';
import { doos, type Drie, type Verf } from '../basis/vormen';

/** Ruimte voor een zaak: het midden van de voorkant, de kant waar die naartoe kijkt en de maten binnen. */
export interface Winkelpand {
  laag: Laag;
  v: number;
  u: number;
  y: number;
  /** Kijkrichting van de voorkant in graden. */
  graden: number;
  breed: number;
  diep: number;
  hoog: number;
  /** Vloer waar je vandaan komt. */
  vloer: string;
  /** Losse letters op een witte wand in plaats van een luifel: tot hier loopt die wand door. */
  letterwand?: number;
  /** Zover staan de letters uit het midden, in meters; rechts voor wie ervoor staat is negatief. */
  letters?: number;
  /** Zwart kozijn met glazen deuren die opzij staan: van buiten gezien links helemaal open, rechts vast glas. */
  pui?: 'schuifdeuren';
  /** Tweede deur, in de zijwand rechts voor wie ervoor staat. */
  zijdeur?: Zijdeur;
}

/** Rekent van "zo diep in de winkel, zo ver opzij" naar een plek in het station. */
export function maakPandmaat(plaats: Bouwplaats, { v, u, y, graden }: Winkelpand) {
  const hoek = (graden * Math.PI) / 180;
  const [voorV, voorU] = [Math.sin(hoek), -Math.cos(hoek)];
  const op = (diep: number, opzij: number): Punt => [v - voorV * diep - voorU * opzij, u - voorU * diep + voorV * opzij];
  return {
    op,
    /** Blok dat met de winkel meedraait; `opzij` is het midden, `onder` de onderkant. */
    blok([b, h, d]: Drie, [diep, onder, opzij]: Drie, stijl: Verf) {
      const [pv, pu] = op(diep, opzij);
      return doos([b, h, d], [pv, y + onder + h / 2, pu], stijl, { draai: [0, 180 - graden, 0] });
    },
    /** Meubel met de voorkant naar de ingang; `draai` telt daarbij op. */
    zet(naam: string, diep: number, opzij: number, draai = 0, hoogte = 0) {
      const [pv, pu] = op(diep, opzij);
      plaats.plaats(naam, pv, y + hoogte, pu, graden + draai);
    },
    vlak: (van: number, tot: number, links: number, rechts: number): Punt[] => [
      op(van, links),
      op(van, rechts),
      op(tot, rechts),
      op(tot, links),
    ],
  };
}

export type Pandmaat = ReturnType<typeof maakPandmaat>;
