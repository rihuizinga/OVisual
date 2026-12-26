import type { Punt } from '../../spoor/spoorpad';
import type { Stationsplek } from '../typen';
import type { Bouwplaats } from '../basis/bouwplaats';
import type { Kaartperron } from './meetKaart';
import { isRuim } from './plekken';
import type { Vlakvraag } from './vlakvraag';

/** Twee trappen naast elkaar delen een paal. */
const TUSSEN_M = 12;
/** Zoveel blijft er vrij naast wat er al staat. */
const VRIJ_M = 0.8;
/** Zo ver voor de paal sta je om je kaart ervoor te houden. */
const STA_M = 0.7;
/** Eerst vlak naast de trap, dan steeds een stukje verder het perron op. */
const VERDER = [1.2, 2.2, 3.4, 5, 7];
const OPZIJ = [1.6, -1.6, 2.4, -2.4, 0.9, -0.9];

/** Zo ver van de rand blijft de ribbelstrook voor blinde reizigers vrij. */
const RIBBEL_M = 1.9;

/** Ligt er rondom nog perron, voorbij de ribbelstrook? */
const vanDeRand = (vraag: Vlakvraag, [x, z]: Punt, y: number) => Array.from({ length: 8 }, (_, i) => (i / 8) * Math.PI * 2)
  .every((hoek) => vraag.bij([x + Math.cos(hoek) * RIBBEL_M, z + Math.sin(hoek) * RIBBEL_M], y) !== null);

function ruimteNaast(plaats: Bouwplaats, [x, z]: Punt, y: number): boolean {
  return plaats.hindernissen.every(({ vlak, van, tot }) => {
    if (tot < y + 0.1 || van > y + 2) return true;
    const [xs, zs] = [vlak.map(([a]) => a), vlak.map(([, b]) => b)];
    const buiten = (m: number, reeks: number[]) => Math.max(Math.min(...reeks) - m, m - Math.max(...reeks), 0);
    return Math.hypot(buiten(x, xs), buiten(z, zs)) > VRIJ_M;
  });
}

/**
 * Een plek naast de looplijn van wie hier het perron op komt. `plek.hoek` kijkt naar de trap, dus het perron op is andersom.
 * De paal kijkt naar wie eraan komt.
 */
function zoekPlek(plaats: Bouwplaats, vraag: Vlakvraag, { x, y, z, hoek, vloer }: Stationsplek): { punt: Punt; hoek: number } | null {
  const [vx, vz]: Punt = [Math.sin(hoek), -Math.cos(hoek)];
  // Op een smal perron lukt het niet altijd om van de ribbelstrook af te blijven.
  let smal: { punt: Punt; hoek: number } | null = null;
  for (const ver of VERDER) {
    for (const opzij of OPZIJ) {
      const punt: Punt = [x - vx * ver - vz * opzij, z - vz * ver + vx * opzij];
      const sta: Punt = [punt[0] + vx * STA_M, punt[1] + vz * STA_M];
      const vrij = [punt, sta].every((hier) => vraag.bij(hier, y)?.id === vloer && isRuim(vraag, hier, y));
      if (!vrij || !ruimteNaast(plaats, punt, y)) continue;
      if (vanDeRand(vraag, punt, y)) return { punt, hoek };
      smal ??= { punt, hoek };
    }
  }
  return smal;
}

/**
 * Incheckpalen op stations waar geen poortjes staan: op elk perron, waar je van een trap komt, en anders bij de wachtplek het
 * dichtst bij een ingang. Waar ze in het echt staan, zegt de bron niet; dit is een schatting.
 */
export function zetPalen(plaats: Bouwplaats, vraag: Vlakvraag, perrons: readonly Kaartperron[]) {
  if (plaats.poorten.length > 0) return;
  const ingangen = plaats.plekken.filter(({ soort }) => soort === 'ingang');
  const totIngang = (plek: Stationsplek) => Math.min(...ingangen.map(({ x, z }) => Math.hypot(plek.x - x, plek.z - z)));
  for (const { id } of perrons) {
    const hier = plaats.plekken.filter(({ vloer }) => vloer === id);
    const trappen = hier.filter(({ soort }) => soort === 'trap');
    const wacht = hier.filter(({ soort }) => soort === 'wachtplek').toSorted((a, b) => totIngang(a) - totIngang(b));
    const gezet: Punt[] = [];
    const zet = (bij: Stationsplek) => {
      if (gezet.some(([x, z]) => Math.hypot(x - bij.x, z - bij.z) < TUSSEN_M)) return;
      const plek = zoekPlek(plaats, vraag, bij);
      if (!plek) return;
      const [v, u] = plaats.stelsel.naarLokaal(plek.punt);
      plaats.plaats('incheckpaal', v, bij.y, u, ((plek.hoek + plaats.stelsel.draai) * 180) / Math.PI);
      gezet.push(plek.punt);
    };
    trappen.forEach(zet);
    for (const plek of wacht) if (gezet.length === 0) zet(plek);
  }
}
