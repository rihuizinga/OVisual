import type { Bouwplaats } from '../../basis/bouwplaats';
import type { Schermen } from '../../bewegend/schermen';
import { rechthoek } from '../../basis/stelsel';
import type { Halplan, Vak } from '../halplan';
import { raakt } from './ingangen';

const TUSSEN_M = 24;
/** Half zo lang en breed als een groepje banken. */
const EILAND: readonly [number, number] = [3.2, 1.6];

/** Midden van de breedste strook dwars op de sporen waar geen trap ligt: daar lopen de meeste mensen. */
export function zoekLoopstraat({ u: [u0, u1] }: Halplan, trapgaten: readonly Vak[]): number {
  const op = trapgaten.toSorted((a, b) => a[1] - b[1]);
  let [vorige, breedst, midden] = [op[0]?.[3] ?? u0, 0, (u0 + u1) / 2];
  for (const [, begin, , eind] of op) {
    if (begin - vorige > breedst) [breedst, midden] = [begin - vorige, (begin + vorige) / 2];
    vorige = Math.max(vorige, eind);
  }
  return midden;
}

/** Banken rug aan rug met groen en een afvalbak ernaast. */
function bankeiland(plaats: Bouwplaats, v: number, y: number, u: number, nummer: number) {
  for (const kant of [-1, 1]) {
    const graden = kant < 0 ? 0 : 180;
    plaats.plaats('steenbank', v, y, u + kant * 0.42, graden);
    plaats.plek({ id: `bank-${nummer}-${kant < 0 ? 'a' : 'b'}`, soort: 'bank', v, u: u + kant * 1.2, y, graden, vloer: 'hal' });
  }
  plaats.plaats(nummer % 2 ? 'varenbak' : 'grasbak', v - 2.4, y, u, 90);
  plaats.plaats('afvaleiland', v + 1.7, y, u, 90);
}

function vertrekbord(plaats: Bouwplaats, schermen: Schermen, v: number, y: number, u: number, nummer: number) {
  schermen.halbord('boven', [v, y, u], 90);
  plaats.hindernis(rechthoek(v - 0.2, u - 1.6, v + 0.2, u + 1.6), y, y + 4.2);
  plaats.plek({ id: `vertrekbord-hal-${nummer}`, soort: 'vertrekbord', v: v - 3.5, u, y, graden: 90, vloer: 'hal' });
}

/** Wisselt over de hele loopstraat banken en vertrekborden af, waar er ruimte is. */
export function richtLoopstraatIn(plaats: Bouwplaats, schermen: Schermen, hal: Halplan, u: number, bezet: readonly Vak[]) {
  const [van, tot] = hal.v;
  const aantal = Math.max(1, Math.floor((tot - van) / TUSSEN_M));
  for (let i = 0; i < aantal; i++) {
    const midden = van + ((i + 0.5) * (tot - van)) / aantal;
    const past = [0, 2, -2, 4, -4, 6, -6].map((dv) => midden + dv).find((v) =>
      !bezet.some((vak) => raakt(vak, [v - EILAND[0], u - EILAND[1], v + EILAND[0], u + EILAND[1]])));
    if (past === undefined) continue;
    if (i % 2 === 0) bankeiland(plaats, past, hal.y, u, i);
    else vertrekbord(plaats, schermen, past, hal.y, u, i);
  }
  plaats.geluid('hal', (van + tot) / 2, hal.y + 4, u, 60);
}
