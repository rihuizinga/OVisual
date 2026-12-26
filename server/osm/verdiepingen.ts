import type { Coordinaat } from '../../src/services/ov/types.ts';
import type { Lijnstuk } from './looppaden.ts';
import { binnen, kruist } from './meetkunde.ts';

export interface Knoop extends Coordinaat {
  niveau: number;
}

export interface Padnet {
  knopen: Map<number, Knoop>;
  lijnstukken: Lijnstuk[];
}

/** Paden zonder verdieping die zonder trap met elkaar verbonden zijn: die liggen even hoog. */
function groepeer(paden: Lijnstuk[]): Lijnstuk[][] {
  const perKnoop = new Map<number, Lijnstuk[]>();
  for (const pad of paden) for (const id of [pad.van, pad.naar]) perKnoop.set(id, [...(perKnoop.get(id) ?? []), pad]);
  const over = new Set(paden);
  const groepen: Lijnstuk[][] = [];
  for (const begin of paden) {
    if (!over.delete(begin)) continue;
    const groep = [begin];
    for (const pad of groep) {
      for (const id of [pad.van, pad.naar]) for (const buur of perKnoop.get(id)!) if (over.delete(buur)) groep.push(buur);
    }
    groepen.push(groep);
  }
  return groepen;
}

function vaakst(waarden: number[]): number | undefined {
  const telling = new Map<number, number>();
  for (const waarde of waarden) telling.set(waarde, (telling.get(waarde) ?? 0) + 1);
  return [...telling].sort((a, b) => b[1] - a[1])[0]?.[0];
}

/**
 * Vult ontbrekende verdiepingen aan. Een pad dat het spoor kruist en alleen via
 * trappen bereikbaar is, ligt erboven: tunnels staan wel als tunnel op de kaart.
 */
export function bepaalVerdiepingen(
  stukken: Lijnstuk[],
  sporen: Coordinaat[][],
  perrons: [number, number][][],
  perronniveau: number,
): Padnet {
  const [trappen, paden] = [stukken.filter(({ trap }) => trap), stukken.filter(({ trap }) => !trap)];
  const aanTrap = new Set(trappen.flatMap(({ van, naar }) => [van, naar]));
  const bekend = new Map<number, number[]>();
  for (const { van, naar, niveau } of paden) {
    if (niveau !== null) for (const id of [van, naar]) bekend.set(id, [...(bekend.get(id) ?? []), niveau]);
  }

  const opPerron = (plek: Coordinaat) => perrons.some((perron) => binnen(plek, perron));
  const aanPad = new Set(paden.flatMap(({ van, naar }) => [van, naar]));
  // Knopen met een trap die aan de andere kant los op een perron uitkomt: die liggen dus niet op perronhoogte.
  const bovenPerron = new Set(trappen.flatMap(({ van, naar, punten }) => [
    ...(!aanPad.has(van) && opPerron(punten[0]!) ? [naar] : []),
    ...(!aanPad.has(naar) && opPerron(punten.at(-1)!) ? [van] : []),
  ]));
  const niveaus = new Map<Lijnstuk, number>();
  for (const pad of paden) if (pad.niveau !== null) niveaus.set(pad, pad.niveau);
  for (const groep of groepeer(paden.filter(({ niveau }) => niveau === null))) {
    const knopen = [...new Set(groep.flatMap(({ van, naar }) => [van, naar]))];
    const kruisend = groep.some(({ punten }) => sporen.some((spoor) => kruist(punten, spoor)));
    const buren = knopen.flatMap((id) => bekend.get(id) ?? []).filter((niveau) => niveau !== perronniveau);
    const viaTrap = knopen.filter((id) => aanTrap.has(id)).length >= 2;
    // Boven de straat gelegen perrons: wat er los op ligt en geen spoor kruist, hoort bij het perron.
    const opHoogPerron = perronniveau > 0 && !kruisend && buren.length === 0 && groep.every(({ punten }) => punten.every(opPerron));
    const bovenHetPerron = buren.length > 0 && knopen.some((id) => bovenPerron.has(id));
    const niveau = opHoogPerron ? perronniveau
      : !kruisend && !bovenHetPerron ? 0
        : (vaakst(buren) ?? (viaTrap ? perronniveau + 1 : 0));
    for (const pad of groep) niveaus.set(pad, niveau);
  }

  const knopen = new Map<number, Knoop>();
  for (const pad of paden) {
    const uiteinden = [[pad.van, pad.punten[0]!], [pad.naar, pad.punten.at(-1)!]] as const;
    for (const [id, plek] of uiteinden) if (!knopen.has(id)) knopen.set(id, { ...plek, niveau: niveaus.get(pad)! });
  }
  // Een trapuiteinde zonder aansluitend pad op een perron komt uit op dat perron.
  for (const trap of trappen) {
    const uiteinden = [[trap.van, trap.punten[0]!], [trap.naar, trap.punten.at(-1)!]] as const;
    for (const [id, plek] of uiteinden) {
      if (!knopen.has(id)) knopen.set(id, { ...plek, niveau: opPerron(plek) ? perronniveau : (trap.niveau ?? 0) });
    }
  }
  const metNiveau = paden.map((pad) => ({ ...pad, niveau: niveaus.get(pad)!, geschat: pad.niveau === null }));
  return { knopen, lijnstukken: [...trappen, ...metNiveau] };
}
