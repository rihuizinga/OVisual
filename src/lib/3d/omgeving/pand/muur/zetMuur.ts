import type { Bouwer, Plek3, Verf } from '../bouwer';
import type { Doorgang, Plint, Raam } from '../typen';
import type { Pandvorm } from '../vlakken';
import { gatenIn, zetLijst } from './doorgang';
import { zoekDichteVakken } from './dichteVakken';
import { snijBlok, type Hoek } from './knip';

/** Opgeteld bij de plint: in dit stuk muur komt geen raam. Zie `glsl/hoekpunt.ts`. */
export const GEEN_RAAM = 8;

interface Muur {
  bouwer: Bouwer;
  vorm: Pandvorm;
  plek: Float32Array;
  index: Uint32Array;
  /** Welke muur van het gebouw, en welke driehoeken daarbij horen. */
  nummer: number;
  delen: readonly number[];
  goot: number;
  verf: Verf;
  raam: Raam;
  plint: Plint;
  /** Alleen bij de voorgevel: zoveel vakken naast elkaar. */
  ramen?: number;
  /** Van dichtbij te zien. Ver weg valt een afgesneden raam niet op, en snijden kost driehoeken. */
  dichtbij: boolean;
  /** Zet een eigen voorgevel neer en zegt tot welke hoogte de muur van de bron daardoor vervalt. */
  zetVoor?: (driehoeken: readonly (readonly Hoek[])[]) => number;
  /** Van dit gebouw. */
  doorgangen: readonly Doorgang[];
}

/** Zet één gevel neer. Waar een raam niet helemaal past, wordt de muur opgedeeld en blijft dat stuk dicht. */
export function zetMuur(muur: Muur) {
  const { bouwer, vorm, plek, index, nummer, delen, goot, verf, raam, plint, ramen, dichtbij, doorgangen, zetVoor } = muur;
  const m = vorm.muren[nummer]!;
  const breed = m.tot - m.van;
  const gaten = gatenIn(m, doorgangen);
  const alles = delen.flatMap((i) => {
    const d = vorm.driehoeken[i]!;
    // Per hoek: plek op de muur, plek in de wereld en afstand tot de drie zijden.
    const hoeken = [0, 1, 2].map((k): Hoek => {
      const p = index[d + k]! * 3;
      const [x, y, z] = [plek[p]!, plek[p + 1]!, plek[p + 2]!];
      return [x * m.nz - z * m.nx - m.van, y - vorm.grond, x, y, z, ...vorm.rand.subarray(i * 9 + k * 3, i * 9 + k * 3 + 3)];
    });
    const normaal = [...vorm.normaal.subarray(i * 3, i * 3 + 3)] as unknown as Plek3;
    const heel = gaten.reduce<(readonly Hoek[])[]>((over, gat) => over.flatMap((stuk) => {
      const { binnen, buiten } = snijBlok(stuk, gat);
      return binnen.length === 0 ? [stuk] : buiten;
    }), [hoeken]);
    return heel.map((stuk) => ({ normaal, hoeken: stuk }));
  });
  for (const gat of gaten) zetLijst(bouwer, m, gat, vorm.grond, verf);
  const vanaf = zetVoor?.(alles.map(({ hoeken }) => hoeken)) ?? 0;
  const stukken = vanaf === 0 ? alles : alles.flatMap(({ normaal, hoeken }) => {
    const { binnen } = snijBlok(hoeken, [-1, Math.min(vanaf, 1000), breed + 1, 1001]);
    return binnen.length > 0 ? [{ normaal, hoeken: binnen }] : [];
  });
  const dicht = dichtbij ? zoekDichteVakken({ breed, goot, onder: m.onder, raam, plint, ramen }, stukken.map(({ hoeken }) => hoeken)) : [];
  const zonderRaam: Verf = { ...verf, detail: [verf.detail[0], verf.detail[1] + GEEN_RAAM, verf.detail[2], verf.detail[3]] };

  const zet = (hoeken: readonly Hoek[], normaal: Plek3, kleur: Verf) => {
    for (let k = 1; k < hoeken.length - 1; k++) {
      for (const h of [hoeken[0]!, hoeken[k]!, hoeken[k + 1]!]) {
        bouwer.hoek([h[2]!, h[3]!, h[4]!], normaal, [h[0]!, h[1]!, breed, goot], h.slice(5), kleur);
      }
    }
  };
  for (const { normaal, hoeken } of stukken) {
    let open: (readonly Hoek[])[] = [hoeken];
    for (const blok of dicht) {
      open = open.flatMap((stuk) => {
        const { binnen, buiten } = snijBlok(stuk, blok);
        if (binnen.length === 0) return [stuk];
        zet(binnen, normaal, zonderRaam);
        return buiten;
      });
    }
    for (const stuk of open) zet(stuk, normaal, verf);
  }
}
