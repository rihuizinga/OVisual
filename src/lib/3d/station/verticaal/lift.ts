import * as THREE from 'three';
import type { Bouwplaats } from '../basis/bouwplaats';
import { rechthoek } from '../basis/stelsel';
import { doos, stang, voegSamen, type Vorm } from '../basis/vormen';
import { DONKERSTAAL, licht, STAAL, ZWART } from '../onderdelen/verven';
import { deurrand } from './liftdeur';
import { maakLiftverkeer } from './liftverkeer';

export interface Liftplan {
  id: string;
  v: number;
  u: number;
  sporen?: readonly string[];
  /** Van boven naar beneden. `kant` is de zijde van de deur: -1 naar lagere v, 1 naar hogere v. `naam` staat op de knop. */
  stops: readonly { y: number; kant: 1 | -1; vloer: string; naam?: string }[];
  /** Tot hier loopt de schacht door. */
  top: number;
  /** Roestvrijstalen deuren met helder glas en een breed kozijn, in plaats van matglas. */
  staaldeur?: true;
}

/** Buitenmaat van de schacht: dwars en langs. */
export const SCHACHT = [2, 2.2] as const;
const [HALF_V, HALF_U] = [SCHACHT[0] / 2, SCHACHT[1] / 2];
/** De camera hangt in de lift vlak onder de lamp: feller, en er ligt een waas over het hele beeld. */
const LAMP = 0.3;
const DEUR_HOOG = 2.1;
const DEUR_HALF = 0.5;

function cabine(): Vorm {
  const [b, d] = [SCHACHT[0] - 0.36, SCHACHT[1] - 0.3];
  return voegSamen([
    doos([b, 0.12, d], [0, -0.12, 0], DONKERSTAAL),
    doos([b - 0.1, 0.012, d - 0.1], [0, 0, 0], { kleur: '#4a4e52', ruw: 0.6 }),
    doos([b, 0.1, d], [0, 2.3, 0], STAAL),
    doos([b - 0.5, 0.02, d - 0.6], [0, 2.285, 0], licht('#fff0d6', LAMP)),
    ...[-1, 1].flatMap((x) => [-1, 1].map((z) => doos([0.05, 2.3, 0.05], [(x * (b - 0.05)) / 2, 0, (z * (d - 0.05)) / 2], STAAL))),
    ...[-1, 1].map((z) => stang([-b / 2 + 0.2, 0.92, z * (d / 2 - 0.09)], [b / 2 - 0.2, 0.92, z * (d / 2 - 0.09)], 0.02, STAAL, 8)),
    doos([0.24, 0.72, 0.03], [0.3, 0.85, d / 2 - 0.05], STAAL),
    ...[0, 1, 2].map((i) => doos([0.05, 0.05, 0.01], [0.3, 1.1 + i * 0.12, d / 2 - 0.07], licht('#ffd27a', 0.9))),
  ]);
}

/** Kozijn van één liftdeur, met lampje en knop. `k` is de kant van de schacht. */
function kozijn(plaats: Bouwplaats, { v, u, staaldeur }: Liftplan, k: number, y: number) {
  const stijl = staaldeur ? 0.2 : 0.06;
  const x = v + k * HALF_V;
  for (const kant of [-1, 1]) {
    plaats.vlak('glas').wand(
      [
        [x, u + kant * DEUR_HALF],
        [x, u + kant * HALF_U],
      ],
      y,
      y + DEUR_HOOG,
    );
    plaats.lak(doos([0.1, DEUR_HOOG, stijl], [x, y, u + kant * (DEUR_HALF - 0.01 + stijl / 2)], STAAL));
  }
  plaats.lak(
    doos([0.12, 0.16, DEUR_HALF * 2 + 2 * stijl + 0.08], [x, y + DEUR_HOOG, u], STAAL),
    ...(staaldeur ? [] : [doos([0.03, 0.08, 0.3], [x + k * 0.05, y + DEUR_HOOG + 0.04, u], licht('#ffb347', 0.9))]),
    doos([0.03, 0.24, 0.12], [x + k * 0.06, y + 0.95, u + 0.78], ZWART),
    doos([0.02, 0.06, 0.06], [x + k * 0.075, y + 1.05, u + 0.78], licht('#ffffff', 0.12)),
    doos([0.3, 0.02, DEUR_HALF * 2], [x - k * 0.05, y - 0.012, u], STAAL),
  );
}

/** Balk over de kant van een deur. Kruist hij een deuropening, dan zitten er alleen stukken naast. */
function dwarsbalk({ v, u, stops, staaldeur }: Liftplan, k: number, y: number): Vorm[] {
  const x = v + k * HALF_V;
  const doorDeur = stops.some((stop) => stop.kant === k && y > stop.y + 0.05 && y - 0.07 < stop.y + DEUR_HOOG);
  if (!doorDeur) return [doos([0.07, 0.07, SCHACHT[1]], [x, y - 0.035, u], DONKERSTAAL)];
  const vrij = DEUR_HALF + (staaldeur ? 0.2 : 0.06);
  return [-1, 1].map((j) => doos([0.07, 0.07, HALF_U - vrij], [x, y - 0.035, u + (j * (HALF_U + vrij)) / 2], DONKERSTAAL));
}

/** Glazen schacht met staanders, kozijnen en knoppen. */
function schacht(plaats: Bouwplaats, plan: Liftplan) {
  const { v, u, stops, top } = plan;
  const onder = stops.at(-1)!.y;
  const glas = plaats.vlak('glas');
  const hoeken = rechthoek(v - HALF_V, u - HALF_U, v + HALF_V, u + HALF_U);
  plaats.lak(...hoeken.map(([x, z]) => doos([0.09, top - onder, 0.09], [x, onder, z], DONKERSTAAL)));
  for (let y = onder; y <= top + 0.01; y += (top - onder) / Math.round((top - onder) / 2.4)) {
    plaats.lak(
      ...[-1, 1].flatMap((k) => [
        doos([SCHACHT[0], 0.07, 0.07], [v, y - 0.035, u + k * HALF_U], DONKERSTAAL),
        ...dwarsbalk(plan, k, y),
      ]),
    );
  }
  for (const k of [-1, 1]) {
    glas.wand(
      [
        [v - HALF_V, u + k * HALF_U],
        [v + HALF_V, u + k * HALF_U],
      ],
      onder,
      top,
    );
    const deuren = stops
      .filter(({ kant }) => kant === k)
      .map(({ y }) => y)
      .sort((a, b) => a - b);
    let vanaf = onder;
    // Rond de deuren blijft de opening vrij; daarboven en daarnaast is glas.
    for (const y of [...deuren, top]) {
      if (y > vanaf + 0.05)
        glas.wand(
          [
            [v + k * HALF_V, u - HALF_U],
            [v + k * HALF_V, u + HALF_U],
          ],
          vanaf,
          y,
        );
      vanaf = y + DEUR_HOOG;
    }
    for (const y of deuren) kozijn(plaats, plan, k, y);
  }
}

/** Twee schuivende helften per verdieping: matglas, of een stalen rand met helder glas erin. */
function maakDeurhelften({ materialen }: Bouwplaats, { stops, staaldeur }: Liftplan): THREE.InstancedMesh[] {
  const aantal = stops.length * 2;
  const glas = new THREE.BoxGeometry(staaldeur ? 0.012 : 0.03, DEUR_HOOG, DEUR_HALF);
  const ruiten = new THREE.InstancedMesh(glas, staaldeur ? materialen.glas : materialen.matglas, aantal);
  ruiten.renderOrder = 4;
  const helften = staaldeur ? [new THREE.InstancedMesh(deurrand(DEUR_HALF, DEUR_HOOG), materialen.lak, aantal), ruiten] : [ruiten];
  for (const deel of helften) deel.frustumCulled = false;
  return helften;
}

/** Werkende glazen lift: cabine, deuren per verdieping en vloeren die alleen open zijn als de lift er staat. */
export function bouwLift(plaats: Bouwplaats, plan: Liftplan) {
  const { id, v, u, stops, sporen = [] } = plan;
  schacht(plaats, plan);
  const verkeer = maakLiftverkeer(stops.map(({ y }) => y));
  const bak = new THREE.Mesh(cabine(), plaats.materialen.lak);
  const deuren = maakDeurhelften(plaats, plan);
  const matrix = new THREE.Matrix4();
  const zet = () => {
    bak.position.set(v, verkeer.hoogte(), u);
    stops.forEach(({ y, kant }, i) =>
      [-1, 1].forEach((k, j) => {
        const schuif = DEUR_HALF / 2 + verkeer.opening(i) * (DEUR_HALF - 0.04);
        matrix.makeTranslation(v + kant * (HALF_V - 0.02 - 0.03 * j), y + DEUR_HOOG / 2, u + k * schuif);
        for (const deel of deuren) deel.setMatrixAt(i * 2 + j, matrix);
      }),
    );
    for (const deel of deuren) deel.instanceMatrix.needsUpdate = true;
  };
  zet();
  plaats.bewegers.push({
    laag: 'onder',
    altijd: true,
    vanBuiten: 24,
    groep: new THREE.Group().add(bak, ...deuren),
    ververs(sec, ik) {
      // Wie voor de deur gaat staan, roept de lift vanzelf.
      const wacht = stops.findIndex(
        ({ y, kant }) =>
          Math.abs(ik.y - y) < 1 && Math.abs(ik.z - u) < 1 && (ik.x - v) * kant > HALF_V && (ik.x - v) * kant < HALF_V + 1.4,
      );
      if (wacht >= 0) verkeer.roep(wacht);
      const was = stops.map((_, i) => verkeer.opening(i));
      if (!verkeer.ververs(sec)) return;
      zet();
      const er = stops.findIndex((_, i) => was[i] === 0 && verkeer.opening(i) > 0);
      if (er >= 0) plaats.meld('liftbel', { x, y: stops[er]!.y + 2, z });
    },
  });
  const open = (niveau: number) => verkeer.opening(niveau) > 0.8;
  maakBereikbaar(plaats, plan, open);
  const [x, z] = plaats.stelsel.naarWereld(v, u);
  plaats.liften.push({
    id,
    x,
    y: stops[0]!.y,
    z,
    roep: verkeer.roep,
    hoogte: verkeer.hoogte,
    niveaus: stops.map(({ y }) => y),
    open,
  });
  plaats.geluid('lift', v, stops[0]!.y, u, 10);
  return { schacht: rechthoek(v - HALF_V - 0.02, u - HALF_U - 0.02, v + HALF_V + 0.02, u + HALF_U + 0.02), sporen };
}

/**
 * Voor looproutes heeft elke verdieping een vaste vloer in de schacht, zoals de navigatie dat verwacht. Wie meerijdt volgt
 * de hoogte van de cabine, en stapt pas in of uit als de deur op die verdieping open is.
 */
function maakBereikbaar(plaats: Bouwplaats, { id, v, u, stops, sporen = [], top }: Liftplan, open: (niveau: number) => boolean) {
  const [bv, bu] = [HALF_V - 0.05, HALF_U - 0.02];
  stops.forEach(({ y, kant, vloer }, i) => {
    const [a, b] = [v + kant * (HALF_V - 0.4), v + kant * (HALF_V + 0.4)];
    const cabine = rechthoek(v - bv, u - bu, v + bv, u + bu);
    plaats.vloer({ id: `lift:${id}:${i}`, soort: 'lift', laag: 'metaal', vlak: cabine, hoogte: () => y });
    plaats.vloer({
      id: `lift-${id}-deur-${i}`,
      soort: 'deur',
      laag: 'metaal',
      vlak: rechthoek(Math.min(a, b), u - DEUR_HALF - 0.1, Math.max(a, b), u + DEUR_HALF + 0.1),
      hoogte: () => y,
      open: () => open(i),
      wachtbaar: true,
    });
    const eind = i === 0 ? 'boven' : i === stops.length - 1 ? 'onder' : 'midden';
    plaats.plek({
      id: `lift-${id}-${eind}`,
      soort: 'lift',
      eind,
      v: v + kant * (HALF_V + 1),
      u,
      y,
      graden: kant > 0 ? 270 : 90,
      sporen,
      vloer,
    });
  });
  const onder = stops.at(-1)!.y;
  for (const k of [-1, 1]) plaats.hindernis(rechthoek(v - HALF_V, u + k * HALF_U - 0.06, v + HALF_V, u + k * HALF_U + 0.06), onder, top);
  for (const k of [-1, 1]) {
    for (const j of [-1, 1]) {
      const [a, b] = [u + j * DEUR_HALF, u + j * HALF_U];
      plaats.hindernis(rechthoek(v + k * HALF_V - 0.06, Math.min(a, b), v + k * HALF_V + 0.06, Math.max(a, b)), onder, top);
    }
  }
}
