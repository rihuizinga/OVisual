import { boekGeld, eet, speel, vier, type Dag } from './dag';
import { actief, profiel, punten, verwerk, type Leven, type Meting } from './voortgang';
import { TAKEN } from './keuzes';

const SLEUTEL = 'ontdeknl.test.leven.1';
function lees(): Leven | null {
  try {
    const data: Leven = JSON.parse(localStorage.getItem(SLEUTEL) ?? 'null');
    if (!data || !Array.isArray(data.trekken) || !data.stand || typeof data.stand !== 'object') return null;
    if (Object.values(data.stand).some((n) => !Number.isFinite(n) || n < 0)) return null;
    return profiel(data.trekken, data.doel, data);
  } catch {
    return null;
  }
}

let leven = lees();
let open = leven ? actief(leven) : [];
let laatst = 0;
let bewaard = true;
const luisteraars = new Set<() => void>();
export const mijnLeven = () => leven;
export const lokaalBewaard = () => bewaard;
export const volgLeven = (fn: () => void) => {
  luisteraars.add(fn);
  return () => { luisteraars.delete(fn); };
};

function bewaar() {
  if (!leven) return;
  try {
    localStorage.setItem(SLEUTEL, JSON.stringify(leven));
    bewaard = true;
  } catch {
    bewaard = false;
  }
  laatst = Date.now();
}
if (typeof window !== 'undefined') window.addEventListener('pagehide', bewaar);

export function kiesLeven(nieuw: Leven) {
  leven = { ...nieuw, dag: vier(nieuw.dag, new Date()) };
  open = actief(leven);
  bewaar();
  luisteraars.forEach((fn) => fn());
}

/** Houd tussenstanden in geheugen. Schrijf direct bij een beloning en anders hooguit eens per twee seconden. */
export function meet(meting: Meting): string | null {
  if (!leven || !open.length) return null;
  const oud = leven;
  const nieuw = verwerk(oud, meting, open);
  if (nieuw === oud) return null;
  const klaar = open.filter(({ id, taak }) => (nieuw.stand[id] ?? 0) >= TAKEN[taak][1]);
  const loon = klaar.reduce((som, taak) => som + (taak.bron === nieuw.doel ? 1000 : 300), 0);
  leven = loon ? { ...nieuw, dag: boekGeld(nieuw.dag, loon, 'Beloning') } : nieuw;
  open = actief(nieuw);
  if (klaar.length || Date.now() - laatst >= 2000) bewaar();
  luisteraars.forEach((fn) => fn());
  if (!klaar.length) return null;
  const wat = klaar.some((taak) => taak.bron === nieuw.doel) ? 'Missie' : 'Wens';
  return `${wat} behaald! +${punten(nieuw) - punten(oud)} gelukspunten · +€ ${loon / 100}`;
}


export function veranderDag(fn: (dag: Dag) => Dag) {
  if (leven) kiesLeven({ ...leven, dag: fn(leven.dag) });
}

export function hap(eten: boolean, happen: number) {
  veranderDag((d) => eten ? eet(d, 40 / happen) : { ...d, energie: Math.min(100, d.energie + 10 / happen) });
}

export function tijdstap(sec: number, meters: number, zit: boolean) {
  if (!leven) return;
  const oud = leven.dag;
  const dag = vier(speel(oud, sec, meters, zit), new Date());
  leven = { ...leven, dag };
  if (dag.gevierd !== oud.gevierd || Date.now() - laatst >= 5000) bewaar();
  luisteraars.forEach((fn) => fn());
  if (dag.gevierd !== oud.gevierd) return 'Gefeliciteerd! Je hebt € 25 gekregen.';
  if (oud.honger < 85 && dag.honger >= 85) return 'Trek! Eet iets uit je tas of via Mijn leven → Thuis.';
  if (oud.energie > 15 && dag.energie <= 15) return 'Je bent moe. Ga zitten of slaap via Mijn leven → Thuis.';
}
