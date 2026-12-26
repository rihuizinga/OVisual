import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { afstandKm } from '../../src/lib/afstand.ts';
import type { Coordinaat } from '../../src/services/ov/types.ts';

/** Soort, verdieping (null: onbekend), punten (lat, lng om en om) en aansluitingen (knoop, plek als deel van de lengte). */
export type Padrij = [soort: number, niveau: number | null, punten: number[], knopen: [number, number][]];

const TRAP = 1;

export interface Lijnstuk {
  van: number;
  naar: number;
  trap: boolean;
  /** Verdieping volgens de kaart; null als die ontbreekt. */
  niveau: number | null;
  /** De verdieping staat niet op de kaart maar is afgeleid. */
  geschat?: boolean;
  meters: number;
  punten: Coordinaat[];
}

let rijen: Padrij[] | null = null;

/** Looppaden rond stations uit OpenStreetMap (ODbL), via Overture Maps 2026-12-16. */
function alleRijen(): Padrij[] {
  rijen ??= JSON.parse(gunzipSync(readFileSync(new URL('./looppaden.json.gz', import.meta.url))).toString()) as Padrij[];
  return rijen;
}

export function rijenBij({ lat, lng }: Coordinaat, straal: { lat: number; lng: number }): Padrij[] {
  return alleRijen().filter(([, , [a = 0, b = 0]]) => Math.abs(a - lat) < straal.lat && Math.abs(b - lng) < straal.lng);
}

const meters = (a: Coordinaat, b: Coordinaat) => afstandKm(a, b) * 1000;

function deelVan(punten: Coordinaat[], begin: number, eind: number): Coordinaat[] {
  const op = (doel: number): Coordinaat => {
    let langs = 0;
    for (let i = 1; i < punten.length; i++) {
      const [a, b] = [punten[i - 1]!, punten[i]!];
      const lengte = meters(a, b);
      if (langs + lengte >= doel && lengte > 0) {
        const t = Math.max(0, (doel - langs) / lengte);
        return { lat: a.lat + (b.lat - a.lat) * t, lng: a.lng + (b.lng - a.lng) * t };
      }
      langs += lengte;
    }
    return punten.at(-1)!;
  };
  let langs = 0;
  const tussen = punten.filter((punt, i) => {
    if (i > 0) langs += meters(punten[i - 1]!, punt);
    return langs > begin + 0.1 && langs < eind - 0.1;
  });
  return [op(begin), ...tussen, op(eind)];
}

/** Knipt paden op bij elke aansluiting. */
export function maakLijnstukken(bron: Padrij[]): Lijnstuk[] {
  return bron.flatMap(([soort, niveau, coordinaten, aansluitingen]) => {
    const punten = Array.from({ length: coordinaten.length / 2 }, (_, i) => ({ lat: coordinaten[i * 2]!, lng: coordinaten[i * 2 + 1]! }));
    const lengte = punten.reduce((som, punt, i) => (i ? som + meters(punten[i - 1]!, punt) : 0), 0);
    return aansluitingen.slice(1).map(([naar, eind], i): Lijnstuk => {
      const [van, begin] = aansluitingen[i]!;
      const deel = deelVan(punten, begin * lengte, eind * lengte);
      return { van, naar, trap: soort === TRAP, niveau, meters: (eind - begin) * lengte, punten: deel };
    });
  });
}
