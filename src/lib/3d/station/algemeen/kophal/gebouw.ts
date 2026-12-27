import type { Punt } from '../../../spoor/spoorpad';

type Span = readonly [van: number, tot: number];

/** Het gebouw om de hal van een kopstation, in stationsmaten: `v` dwars op de sporen, `u` erlangs met de stad bij lage `u`. */
export interface Kopgebouw {
  /** Glazen wanden. */
  v: Span;
  u: Span;
  /** Omtrek van het dak, dat iets oversteekt. */
  dakV: Span;
  dakU: Span;
  /** Onderkant van het dak. */
  hoog: number;
  /** Een ruit van het dak, van punt tot punt: dwars op de sporen en erlangs. */
  ruit: Punt;
  /** Kolommen naast elkaar en achter elkaar. */
  kolommen: readonly [naast: number, achter: number];
  /** Zo hoog blijft de wand aan de spoorkant open, voor de treinen en de loopbrug. */
  spoorpoort: number;
  /**
   * Lage hal onder het kantoor ervoor, aan de stadskant: van deze `u` tot de glazen wand, met de onderkant van het plafond.
   * `ingang`: de deuren onder de naam.
   */
  voorhuis: { v: Span; u: number; hoog: number; ingang: Span };
  /** Hier staan de poortjes: de lijn van de deurtjes, dwars over de hele hal. */
  poortlijn: number;
}

/** Bronnen en schattingen staan in `docs/stations/algemeen.md`. */
export const KOPGEBOUWEN: Record<string, Kopgebouw | undefined> = {
  GVC: {
    v: [-45, 75], u: [-153, -60], dakV: [-47.5, 77.5], dakU: [-154.5, -58.5], hoog: 21, ruit: [8, 12],
    kolommen: [4, 2], spoorpoort: 10,
    voorhuis: { v: [-38, 69], u: -180, hoog: 4.4, ingang: [11.5, 19.5] }, poortlijn: -126.6,
  },
};

const verdeel = ([van, tot]: Span, stap: number) => {
  const delen = Math.max(2, Math.round((tot - van) / stap));
  return Array.from({ length: delen + 1 }, (_, i) => van + ((tot - van) * i) / delen);
};

export interface Ruitennet {
  /** Balken van knoop naar knoop. */
  balken: readonly (readonly [Punt, Punt])[];
  /** Elke ruit met zijn vier punten rond; langs de rand is hij afgesneden. */
  ruiten: readonly (readonly [Punt, Punt, Punt, Punt])[];
}

/** Verdeelt het dak in ruiten. De maat past zich aan zodat er aan elke kant een hele of een halve ruit uitkomt. */
export function maakRuitennet({ dakV, dakU, ruit }: Pick<Kopgebouw, 'dakV' | 'dakU' | 'ruit'>): Ruitennet {
  const [vs, us] = [verdeel(dakV, ruit[0] / 2), verdeel(dakU, ruit[1] / 2)];
  const op = (i: number, k: number): Punt => [
    vs[Math.max(0, Math.min(vs.length - 1, i))]!, us[Math.max(0, Math.min(us.length - 1, k))]!,
  ];
  const balken: [Punt, Punt][] = [];
  const ruiten: [Punt, Punt, Punt, Punt][] = [];
  for (let i = 0; i < vs.length; i++) {
    for (let k = 0; k < us.length; k++) {
      if ((i + k) % 2 === 1) {
        ruiten.push([op(i - 1, k), op(i, k - 1), op(i + 1, k), op(i, k + 1)]);
        continue;
      }
      if (k + 1 === us.length) continue;
      for (const naar of [i - 1, i + 1]) if (naar >= 0 && naar < vs.length) balken.push([op(i, k), op(naar, k + 1)]);
    }
  }
  return { balken, ruiten };
}

const SCHUIF_M = [0, 1.5, -1.5, 3, -3, 4.5, -4.5, 6, -6, 7.5, -7.5, 9, -9];

/** Kolommen in een net raster; staat er een spoor, trap of helling in de weg, dan schuift hij naar de dichtstbijzijnde vrije plek. */
export function zoekKolommen({ v, u, kolommen: [naast, achter] }: Kopgebouw, vrij: (v: number, u: number) => boolean): Punt[] {
  const midden = ([van, tot]: Span, i: number, aantal: number) => van + ((tot - van) * (i + 0.5)) / aantal;
  const schuif = SCHUIF_M.flatMap((dv) => SCHUIF_M.map((du): Punt => [dv, du]))
    .toSorted((a, b) => Math.hypot(...a) - Math.hypot(...b));
  return Array.from({ length: naast * achter }, (_, i): Punt => [midden(v, i % naast, naast), midden(u, Math.floor(i / naast), achter)])
    .flatMap(([kv, ku]) => {
      const plek = schuif.find(([dv, du]) => vrij(kv + dv, ku + du));
      return plek ? [[kv + plek[0], ku + plek[1]] as const] : [];
    });
}

/** Voegt doorgangen samen die vlak naast elkaar liggen en maakt ze breed genoeg. */
export function maakDeuren(paden: readonly Span[], [van, tot]: Span, breed: number, tussen: number): Span[] {
  const uit: [number, number][] = [];
  for (const [a, b] of paden.toSorted((p, q) => p[0] - q[0])) {
    const half = Math.max(breed, b - a) / 2;
    const midden = Math.max(van + half + 1, Math.min(tot - half - 1, (a + b) / 2));
    const vorige = uit.at(-1);
    if (vorige && midden - half - vorige[1] < tussen) vorige[1] = Math.max(vorige[1], midden + half);
    else uit.push([midden - half, midden + half]);
  }
  return uit;
}
