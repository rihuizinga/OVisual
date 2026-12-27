import type { Stationsplek } from '@/lib/3d/station/typen';
import { zelfdeSpoor } from '@/lib/spoor';
import type { Vertrek } from '@/services/ov/types';
import { REN_MS, TRAP_MS } from '../benen';
import type { Bestemmingsgroep } from '../spel/bestemmingen';
import type { Loopwensen, Navigatie, Plaats, Stand } from '../typen';

/** Een lift stijgt langzaam en komt niet altijd meteen: een schatting. */
const [LIFT_MS, LIFT_WACHT_S] = [1.5, 10];
/** Zoveel seconden voor vertrek klinkt het fluitje, en zoveel houden we over. */
const [FLUIT_S, MARGE_S] = [15, 5];
/** Zoveel seconden voor vertrek gaan de deuren dicht, en zoveel houd je over als je eruit wilt. */
const [DICHT_S, KRAP_S] = [10, 2];
/** Weten we de weg niet, dan rekenen we op zoveel omlopen. */
const OMLOPEN = 1.6;
const MINUUT_MS = 60_000;

/** Hoeveel seconden je over deze weg doet, rennend en op trappen rustiger. */
export function looptijd(route: readonly Plaats[]): number {
  return route.slice(1).reduce((som, naar, i) => {
    const van = route[i]!;
    const [vlak, hoog] = [Math.hypot(naar.x - van.x, naar.z - van.z), Math.abs(naar.y - van.y)];
    if (hoog > 1 && vlak < 0.5 * hoog) return som + LIFT_WACHT_S + hoog / LIFT_MS;
    return som + Math.hypot(vlak, hoog) / (hoog > 0.1 * vlak ? TRAP_MS : REN_MS);
  }, 0);
}

/** Ben je op tijd bij deze deur, als de trein over `nog` seconden rijdt? */
export function isHaalbaar(navigatie: Pick<Navigatie, 'route'>, ik: Plaats, deur: Stand, nog: number, wensen: Loopwensen): boolean {
  const over = nog - FLUIT_S - MARGE_S;
  const recht = Math.hypot(deur.x - ik.x, deur.y - ik.y, deur.z - ik.z);
  // Zelfs in een rechte lijn te ver: dan hoeven we de weg niet te zoeken.
  if (recht / REN_MS > over) return false;
  const route = navigatie.route(ik, deur, wensen);
  return (route ? looptijd([ik, ...route]) : (recht * OMLOPEN) / TRAP_MS) <= over;
}

/**
 * Kun je nog uitstappen voor de deuren dichtgaan? `nog` is Infinity als de trein op je wacht. De weg zoeken we één keer per plek: dit
 * wordt vaak gevraagd zolang je zit.
 */
export function maakUitstaptijd(navigatie: Pick<Navigatie, 'route'>) {
  let [sleutel, duur] = ['', 0];
  return (ik: Plaats, deur: { id: string; buiten: Stand }, nog: number): boolean => {
    if (nog === Infinity) return true;
    const nieuw = [deur.id, ...[ik.x, ik.y, ik.z].map((maat) => maat.toFixed(1))].join(' ');
    if (nieuw !== sleutel) {
      const route = navigatie.route(ik, deur.buiten, { metKaart: true });
      const recht = Math.hypot(deur.buiten.x - ik.x, deur.buiten.y - ik.y, deur.buiten.z - ik.z);
      [sleutel, duur] = [nieuw, route ? looptijd([ik, ...route]) : (recht * OMLOPEN) / TRAP_MS];
    }
    return duur <= nog - DICHT_S - KRAP_S;
  };
}

/** De eerstvolgende trein die nog komt, met het perron waar je hem neemt. Leeg als we dat niet weten. */
export function volgendeTrein(
  vertrekken: readonly Vertrek[], plekken: readonly Stationsplek[], nu: number, gemist: readonly string[],
): Bestemmingsgroep[] {
  const [eerste] = vertrekken
    .filter(({ rit, spoor, vervalt, verwacht }) => spoor && !vervalt && !gemist.includes(rit) && Date.parse(verwacht) - nu >= MINUUT_MS)
    .sort((a, b) => Date.parse(a.verwacht) - Date.parse(b.verwacht));
  if (!eerste) return [];
  const perron = plekken.filter(({ soort, sporen }) =>
    (soort === 'wachtplek' || soort === 'instap') && sporen.some((spoor) => zelfdeSpoor(spoor, eerste.spoor!)));
  if (perron.length === 0) return [];
  const minuten = Math.floor((Date.parse(eerste.verwacht) - nu) / MINUUT_MS);
  const bestemming = {
    id: `straks-${eerste.rit}`, naam: `${eerste.naam} naar ${eerste.bestemming}, over ${minuten} min`,
    plekken: perron.map(({ x, y, z, hoek }) => ({ x, y, z, hoek })),
  };
  return [{ kop: 'Volgende trein', bestemmingen: [bestemming] }];
}
