import { isSirenetest } from '@/lib/tijd/feestdagen';
import { nederlandseTijd } from '@/lib/nederlandseTijd';
import type { Plaats } from '../../wereld/typen';
import type { Geluid } from '../maakGeluid';

const GELUIDSSNELHEID_MS = 343;
/** Verder weg hoor je onweer niet meer. */
const DONDER_TOT_M = 14_000;
const VLAKBIJ_M = 2000;
/** De landelijke test duurt een minuut en 26 seconden. */
const ALARM_S = 86;
/** Waar het geluid vandaan komt, gezien vanaf jou: paal van het luchtalarm, en drie plekken met vuurwerk. */
const PAAL: Plaats = { x: 260, y: 20, z: -180 };
const VUURWERK: readonly Plaats[] = [{ x: -500, y: 80, z: -300 }, { x: 350, y: 90, z: 420 }, { x: 900, y: 70, z: -700 }];

/** Klinkt het luchtalarm op dit moment? */
export function isAlarm(moment: number): boolean {
  if (!isSirenetest(moment)) return false;
  const minuut = Number(nederlandseTijd(new Date(moment)).tijd.slice(3));
  return minuut * 60 + ((moment / 1000) % 60) < ALARM_S;
}

/** Hoeveel vuurwerk er is, van 0 tot 1: op oudejaarsavond steeds meer, het meest na middernacht. */
export function vuurwerkDrukte(moment: number): number {
  const { datum, tijd } = nederlandseTijd(new Date(moment));
  const uur = Number(tijd.slice(0, 2)) + Number(tijd.slice(3)) / 60;
  if (datum.endsWith('12-31')) return uur < 18 ? 0 : 0.2 + ((uur - 18) / 6) * 0.4;
  return datum.endsWith('01-01') && uur < 2 ? 1 - uur * 0.4 : 0;
}

const bij = ({ x, y, z }: Plaats, dan: Plaats): Plaats => ({ x: x + dan.x, y: y + dan.y, z: z + dan.z });

/** Geluid dat bij een moment hoort: het luchtalarm, vuurwerk en onweer. `ik` is waar de speler nu staat. */
export function maakMomenten(geluid: Pick<Geluid, 'speel' | 'voegToe'>, ik: () => Plaats, klok: () => number = Date.now) {
  const onderweg: { over: number; meters: number; hoek: number }[] = [];
  const weg = [
    geluid.voegToe({ soort: 'luchtalarm', plek: () => bij(ik(), PAAL), sterkte: () => Number(isAlarm(klok())) }),
    ...VUURWERK.map((dan, wie) =>
      geluid.voegToe({ soort: 'vuurwerk', wie, plek: () => bij(ik(), dan), sterkte: () => vuurwerkDrukte(klok()) })),
  ];
  return {
    /** Roep dit aan bij de flits. De donder komt later, want geluid doet over een kilometer bijna drie seconden. */
    bliksem(meters: number, hoek = 0) {
      if (meters <= DONDER_TOT_M) onderweg.push({ over: meters / GELUIDSSNELHEID_MS, meters, hoek });
    },
    /** Elk beeld. */
    ververs(sec: number) {
      for (const donder of onderweg.splice(0)) {
        donder.over -= sec;
        if (donder.over > 0) {
          onderweg.push(donder);
          continue;
        }
        const { meters, hoek } = donder;
        const dan = { x: Math.sin(hoek) * meters, y: 0, z: -Math.cos(hoek) * meters };
        geluid.speel(meters < VLAKBIJ_M ? 'donder' : 'donderVer', bij(ik(), dan));
      }
    },
    opruimen: () => weg.forEach((stop) => stop()),
  };
}
