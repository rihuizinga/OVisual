import { kortsteDraai } from '@/lib/rekenen/getal';
import type { Toeval } from '@/lib/rekenen/toeval';
import type { Gebaar } from '../../wereld/typen';
import type { Gezelschap, Reiziger, Stap } from '../typen';

const IN_DE_RIJ: readonly Gebaar[] = ['wachten', 'staan', 'telefoon'];
const RONDKIJKEN: readonly Gebaar[] = ['staan', 'wachten', 'zitten'];

/** Koffie drinkt alleen wie koffie bij zich heeft. */
const past = (gebaar: Gebaar, { uiterlijk }: Reiziger): Gebaar =>
  gebaar === 'koffie' && uiterlijk.accessoires.inHand !== 'koffie' ? 'telefoon' : gebaar;

/** Wisselt af en toe van gebaar en kijkt om zich heen, zodat niemand bevroren staat. */
export function kiesGebaar(r: Reiziger, stap: Pick<Stap, 'gebaren' | 'reik'>, aanDeBeurt: boolean, sec: number, toeval: Toeval) {
  const lijst = aanDeBeurt ? stap.gebaren : IN_DE_RIJ;
  r.gebaarNog -= sec;
  if (r.gebaarNog <= 0) {
    const drukt = stap.reik !== undefined && aanDeBeurt;
    // Bij de automaat: drukken, even lezen, weer drukken.
    r.gebaar = drukt && r.gebaar === 'drukken' ? 'kijken' : past(lijst[Math.floor(toeval() * lijst.length)]!, r);
    const praat = lijst.includes('praten');
    // In een gesprek ben je om de paar tellen aan de beurt.
    if (praat) r.gebaar = r.gebaar === 'praten' ? 'luisteren' : 'praten';
    r.gebaarNog = drukt ? 1.1 + toeval() * 1.2 : praat ? 2.5 + toeval() * 3 : 6 + toeval() * 14;
  }
  r.blikNog -= sec;
  if (r.blikNog > 0) return;
  r.blikNog = 1.5 + toeval() * 6;
  r.houding.blik = RONDKIJKEN.includes(r.gebaar) && toeval() < 0.6 ? (toeval() - 0.5) * 1.7 : 0;
}

/** Om de beurt praten; de anderen luisteren en kijken naar wie er praat. */
export function praatSamen(gezelschap: Gezelschap, sec: number, toeval: Toeval) {
  const { leden } = gezelschap;
  gezelschap.beurt -= sec;
  if (gezelschap.beurt <= 0) {
    gezelschap.spreker = Math.floor(toeval() * leden.length);
    gezelschap.beurt = 2.5 + toeval() * 5;
  }
  const spreker = leden[gezelschap.spreker]!;
  for (const lid of leden) {
    lid.gebaar = lid === spreker ? 'praten' : 'luisteren';
    const naar = lid === spreker ? leden[(gezelschap.spreker + 1) % leden.length]! : spreker;
    const [dx, dz] = [naar.loper.plek.x - lid.loper.plek.x, naar.loper.plek.z - lid.loper.plek.z];
    lid.houding.blik = Math.max(-0.9, Math.min(0.9, kortsteDraai(Math.atan2(dx, -dz) - lid.loper.hoek)));
  }
}
