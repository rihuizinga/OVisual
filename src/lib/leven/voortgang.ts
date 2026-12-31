import { beginDag, type Dag } from './dag';
import { DOELEN, TAKEN, TREKKEN, doelen, trekken, type Doel, type Taak, type Trek } from './keuzes';

export interface Leven {
  dag: Dag;
  trekken: Trek[];
  doel: Doel;
  stand: Record<string, number>;
}

export interface Opdracht {
  id: string;
  taak: Taak;
  bron: string;
  aantal: number;
  klaar: boolean;
  prijs: number;
}

export function profiel(keuze: Trek[], doel: Doel, vorige: Leven | null): Leven {
  if (new Set(keuze).size !== 3 || keuze.length !== 3 || !keuze.every((t) => trekken.includes(t)) || !doelen.includes(doel)) {
    throw new Error('Kies drie eigenschappen en één levensdoel.');
  }
  return { dag: { ...beginDag(), ...vorige?.dag }, trekken: [...keuze], doel, stand: vorige?.stand ?? {} };
}

function opdracht(leven: Leven, bron: string, taak: Taak, prijs: number): Opdracht {
  const id = `${bron}/${taak}`;
  const aantal = leven.stand[id] ?? 0;
  return { id, taak, bron, aantal, klaar: aantal >= TAKEN[taak][1], prijs };
}

export function wenslijst(leven: Leven) {
  return leven.trekken.flatMap((trek) => TREKKEN[trek].map((taak) => opdracht(leven, trek, taak, 25)));
}

export function wensen(leven: Leven) {
  return leven.trekken.map((trek) => {
    const [eerste, tweede] = TREKKEN[trek];
    const wens = opdracht(leven, trek, eerste, 25);
    return wens.klaar ? opdracht(leven, trek, tweede, 25) : wens;
  });
}

function boek(leven: Leven, doel: Doel) {
  return DOELEN[doel].map(([naam, ...taken]) => {
    const missies = taken.map((taak) => opdracht(leven, doel, taak, 75));
    return { naam, missies, klaar: missies.every((m) => m.klaar) };
  });
}

export const hoofdstukken = (leven: Leven) => boek(leven, leven.doel);
export function actief(leven: Leven) {
  const nu = hoofdstukken(leven).find((deel) => !deel.klaar);
  return [...wensen(leven), ...(nu?.missies ?? [])].filter((taak) => !taak.klaar);
}

/** Ook na het wisselen van profiel telt iedere beloning maar één keer. */
export function punten(leven: Leven) {
  let som = 0;
  for (const trek of trekken) {
    for (const taak of TREKKEN[trek]) if (opdracht(leven, trek, taak, 25).klaar) som += 25;
  }
  for (const doel of doelen) {
    const delen = boek(leven, doel);
    for (const deel of delen) {
      som += deel.missies.filter((m) => m.klaar).length * 75;
      if (deel.klaar) som += 500;
    }
    if (delen.every((deel) => deel.klaar)) som += 2500;
  }
  return som;
}

export type Meting = Partial<Record<Taak, number>>;
export function verwerk(leven: Leven, meting: Meting, open = actief(leven)): Leven {
  let nieuw = leven;
  for (const { id, taak, aantal } of open) {
    const stap = meting[taak];
    if (!stap || !Number.isFinite(stap) || stap < 0) continue;
    if (nieuw === leven) nieuw = { ...leven, stand: { ...leven.stand } };
    nieuw.stand[id] = Math.min(TAKEN[taak][1], aantal + stap);
  }
  return nieuw;
}

/** Een momentopname. Verdiende punten worden nooit afgeschreven. */
export function geluk(leven: Leven) {
  const { honger, energie, fit } = leven.dag;
  const bonus = Math.min(20, punten(leven) / 25);
  const waarde = Math.max(0, Math.round((100 - honger) * 0.35 + energie * 0.35 + fit * 0.1 + bonus - leven.dag.spanning / 4));
  const gevoel = waarde < 25 ? 'Somber' : waarde < 50 ? 'Matig' : waarde < 70 ? 'Tevreden' : waarde < 90 ? 'Blij' : 'Dolgelukkig';
  return { waarde, gevoel };
}
