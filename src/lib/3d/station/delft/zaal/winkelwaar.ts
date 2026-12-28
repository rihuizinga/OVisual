import * as THREE from 'three';
import { maakToeval } from '@/lib/rekenen/toeval';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { buis, doos, kanten, stang, verf, type Drie, type Verf, type Vorm } from '../../basis/vormen';
import { DONKERSTAAL, licht, STAAL, WIT } from '../../onderdelen/verven';
import { ACHTER, HAAKWAND, KASTEN, STANDAARDS, TOONBANK, WERKBANK } from './winkel';

const KLEUREN = ['#1f5f9e', '#c8322b', '#22272b', '#e2b02c', '#3f8f5a', '#e8e4da', '#6b7378', '#1d86b8'];
const BLAUW: Verf = { kleur: '#1689b4', ruw: 0.5 };
const HOUT: Verf = { kleur: '#c79a62', ruw: 0.6 };
const PLAAT: Verf = { kleur: '#eceae4', ruw: 0.55 };
const NAAD: Verf = { kleur: '#a9a79f', ruw: 0.7 };
const RUBBER: Verf = { kleur: '#17191b', ruw: 0.9 };
const KARTON: Verf = { kleur: '#b98d5c', ruw: 0.85 };
/** Alleen boven, opzij en aan de voorkant: de achterkant van een doosje ziet niemand. */
const VOOR = [0, 1, 2, 5];

/** Eén rij waar op de haakwand: hoogte van de onderkant, de maat van een artikel en hoe ver ze uit elkaar hangen. */
const RIJEN: readonly { y: number; maat: Drie; stap: number; plank?: boolean }[] = [
  { y: 1.98, maat: [0.11, 0.2, 0.05], stap: 0.15 },
  { y: 1.68, maat: [0.13, 0.22, 0.06], stap: 0.17 },
  { y: 1.36, maat: [0.12, 0.24, 0.07], stap: 0.16 },
  { y: 1.0, maat: [0.17, 0.26, 0.08], stap: 0.21 },
  { y: 0.6, maat: [0.27, 0.22, 0.24], stap: 0.29, plank: true },
  { y: 0.12, maat: [0.34, 0.34, 0.26], stap: 0.4, plank: true },
];

/** Een artikel aan een haak: een wit kaartje met de waar erop. */
function artikel(v: number, y: number, u: number, [b, h, d]: Drie, kleur: string, naar: 1 | -1): Vorm[] {
  const kijk = naar < 0 ? [0, 1, 2, 5] : [0, 1, 2, 4];
  return [
    kanten(doos([b, h, 0.01], [v, y, u], WIT), kijk),
    kanten(doos([b * 0.78, h * 0.62, d], [v, y + h * 0.08, u + (naar * d) / 2], { kleur, ruw: 0.6 }), kijk),
  ];
}

/** Lange wand met lampjes, sloten, bellen en binnenbanden aan haken, en onderaan dozen en fietstassen. */
function haakwand(): Vorm[] {
  const { van, tot, hoog } = HAAKWAND;
  const [lang, midden, u] = [tot - van, (van + tot) / 2, ACHTER[0][1] - 0.12];
  const kies = maakToeval(17);
  const uit = [
    doos([lang, hoog, 0.06], [midden, 0, u + 0.03], PLAAT),
    doos([lang, 0.34, 0.12], [midden, hoog, u], BLAUW),
    ...Array.from({ length: 11 }, (_, i) => doos([lang, 0.012, 0.012], [midden, 0.3 + i * 0.19, u - 0.005], NAAD)),
  ];
  for (const { y, maat, stap, plank } of RIJEN) {
    if (plank) uit.push(doos([lang, 0.03, maat[2] + 0.06], [midden, y - 0.03, u - maat[2] / 2], STAAL));
    for (let v = van + stap / 2; v < tot - stap / 3; v += stap) {
      // Dezelfde waar hangt met een paar stuks naast elkaar.
      const kleur = KLEUREN[Math.floor((v * 1.7 + y * 5) % KLEUREN.length)]!;
      const maatje: Drie = [maat[0], maat[1] * (0.8 + kies() * 0.2), maat[2]];
      if (kies() < 0.06) continue;
      if (plank) uit.push(kanten(doos(maatje, [v, y, u - maat[2] / 2], { kleur, ruw: 0.7 }), VOOR));
      else uit.push(...artikel(v, y, u - 0.05, maatje, kleur, -1));
    }
  }
  return uit;
}

/** Losse kast met aan twee kanten volle planken. */
function kast({ v, u, breed, diep }: (typeof KASTEN)[number], nummer: number): Vorm[] {
  const kies = maakToeval(40 + nummer);
  const uit = [doos([breed, 1.5, 0.05], [v, 0, u], PLAAT), doos([breed, 0.1, diep], [v, 0, u], DONKERSTAAL)];
  for (const kant of [-1, 1] as const) for (const [laag, y] of [0.12, 0.5, 0.86, 1.2].entries()) {
    const diepte = diep / 2 - 0.06;
    uit.push(doos([breed, 0.025, diepte], [v, y - 0.025, u + kant * (diepte / 2 + 0.03)], STAAL));
    for (let x = -breed / 2 + 0.12; x < breed / 2 - 0.08; x += 0.21) {
      const kleur = laag === 0 ? KARTON.kleur : KLEUREN[Math.floor(Math.abs(x * 2.3 + laag * 3 + kant + nummer)) % KLEUREN.length]!;
      const hoog = 0.17 + kies() * 0.12;
      uit.push(kanten(doos([0.18, hoog, 0.2], [v + x, y, u + kant * 0.15], { kleur, ruw: 0.7 }), [0, 1, 2, kant < 0 ? 5 : 4]));
    }
  }
  return uit;
}

/** Buitenbanden naast elkaar aan een stang, tussen de haakwand en de werkplaats. */
function banden(): Vorm[] {
  const [v, u] = [HAAKWAND.tot + 0.45, ACHTER[0][1] - 0.45];
  const band = (i: number) => verf(new THREE.TorusGeometry(0.33, 0.022, 6, 22)
    .rotateY(Math.PI / 2).translate(v - 0.32 + i * 0.07, 1.62, u), RUBBER);
  return [stang([v - 0.4, 1.94, u], [v + 0.4, 1.94, u], 0.014, STAAL), ...Array.from({ length: 10 }, (_, i) => band(i))];
}

/** Houten werkbank met een bankschroef, laden en een gaatjesbord vol gereedschap. */
function werkplaats(): Vorm[] {
  const { van, tot, u, diep, hoog } = WERKBANK;
  const [lang, midden, wand] = [tot - van, (van + tot) / 2, ACHTER[0][1] - 0.14];
  const kies = maakToeval(5);
  const uit = [
    doos([lang, 0.07, diep], [midden, hoog - 0.07, u], HOUT), doos([lang, 1.05, 0.03], [midden, hoog + 0.12, wand], PLAAT),
    ...[van + 0.1, midden, tot - 0.1].map((v) => doos([0.07, hoog - 0.07, diep - 0.1], [v, 0, u], DONKERSTAAL)),
    // Ladekast en bankschroef.
    doos([0.62, 0.72, 0.5], [van + 0.6, 0.06, u], { kleur: '#b3261f', ruw: 0.4 }),
    ...[0.2, 0.38, 0.56].map((y) => doos([0.5, 0.02, 0.02], [van + 0.6, y, u - 0.26], STAAL)),
    doos([0.16, 0.14, 0.26], [midden + 0.4, hoog, u - 0.2], DONKERSTAAL),
    doos([0.2, 0.07, 0.08], [midden + 0.4, hoog + 0.14, u - 0.26], DONKERSTAAL),
    stang([midden + 0.4, hoog + 0.08, u - 0.32], [midden + 0.4, hoog + 0.08, u - 0.5], 0.014, STAAL),
    ...[0.9, 1.25, 1.5].map((x) => doos([0.24, 0.12, 0.2], [van + x + 0.4, hoog, u + 0.12], { kleur: '#2f6fa3', ruw: 0.6 })),
  ];
  for (let rij = 0; rij < 3; rij++) for (let v = van + 0.2; v < tot - 0.15; v += 0.13) {
    if (kies() < 0.12) continue;
    const [lengte, y] = [0.12 + kies() * 0.14, hoog + 1.08 - rij * 0.33];
    uit.push(doos([0.022, lengte, 0.02], [v, y - lengte, wand - 0.025], rij === 1 ? STAAL : DONKERSTAAL));
    // Een gekleurd handvat onderaan, zoals aan een tang of schroevendraaier.
    const kleur = kies() < 0.5 ? '#c8322b' : '#22272b';
    if (rij !== 1) uit.push(doos([0.036, 0.09, 0.03], [v, y - lengte - 0.07, wand - 0.028], { kleur, ruw: 0.5 }));
  }
  return uit;
}

/** Standaard waar een fiets op werkhoogte in hangt. De fiets zelf hoort bij de losse fietsen. */
const standaard = ([v, u]: readonly [number, number]): Vorm[] => [
  doos([0.7, 0.03, 0.5], [v, 0, u + 0.42], DONKERSTAAL), buis(0.035, 1.75, [v, 0, u + 0.42], STAAL, 10),
  stang([v, 1.52, u + 0.42], [v, 1.42, u + 0.04], 0.024, STAAL), doos([0.1, 0.12, 0.1], [v, 1.36, u + 0.02], RUBBER),
];

/** Kassa met scherm, pinapparaat en een bakje met spulletjes op de toonbank. */
function kassa(): Vorm[] {
  const { plek: [v, u], hoog } = TOONBANK;
  return [
    doos([0.34, 0.1, 0.36], [v - 0.7, hoog, u], DONKERSTAAL), buis(0.02, 0.2, [v - 0.7, hoog + 0.1, u], STAAL, 8),
    doos([0.4, 0.27, 0.03], [v - 0.7, hoog + 0.24, u], DONKERSTAAL), doos([0.09, 0.05, 0.17], [v - 0.25, hoog, u - 0.2], RUBBER),
    doos([0.42, 0.08, 0.26], [v + 0.9, hoog, u - 0.18], PLAAT),
    ...KLEUREN.map((kleur, i) => doos([0.04, 0.09, 0.18], [v + 0.73 + i * 0.05, hoog + 0.05, u - 0.18], { kleur, ruw: 0.5 })),
  ];
}

/** Alles wat in de winkel staat en hangt, op vloerhoogte nul. */
export const winkelwaar = (): Vorm[] => [
  ...haakwand(), ...KASTEN.flatMap(kast), ...banden(), ...werkplaats(), ...STANDAARDS.flatMap(standaard), ...kassa(),
  ...[91.2, 88.6].flatMap((u) => [19.4, 22.4, 25.4, 28.4, 31.4].map((v) => doos([2.2, 0.04, 0.1], [v, 3.2, u], licht('#fff6e4', 1)))),
];

const ZICHT = { ver: 45, hoog: 2.6 };

/** De waar en de kozijnen van de pui zijn een eigen deel: ver weg, op het perron of op straat tekenen we hem niet. */
export function zetWinkelwaar(plaats: Bouwplaats, y: number, pui: readonly Vorm[]) {
  plaats.apart(
    (ik) => Math.abs(ik.y - y - 1) < ZICHT.hoog && Math.hypot(ik.x - 26, ik.z - 88) < ZICHT.ver,
    () => plaats.lak(...winkelwaar().map((vorm) => vorm.translate(0, y, 0)), ...pui),
  );
}
