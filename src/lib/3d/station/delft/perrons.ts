import type { Punt } from '../../spoor/spoorpad';
import type { Bouwplaats } from '../basis/bouwplaats';
import { balk, lint } from '../basis/lijnwerk';
import { reeks } from '../basis/stelsel';
import { doos, type Verf } from '../basis/vormen';
import { licht, STAAL } from '../onderdelen/verven';
import { liftgat, NOORD_U, PERRONVLOER_Y, PLAFOND_Y, SPOORVLOER_Y, TUNNELDAK_Y, ZUID_U, type Perronplan, type Sporenplan } from './plan';

const Y = PERRONVLOER_Y;
const RAND: Verf = { kleur: '#d9d7d0', ruw: 0.5 };
const WITTE_LIJN: Verf = { kleur: '#f6f5ef', ruw: 0.6 };
const LAMEL: Verf = { kleur: '#c4cacf', ruw: 0.3, metaal: 0.7 };
/** Afstand van de lichtlijnen tot het midden van het perron. */
export const LAMP_V = 3.7;
/** Hier staan banken en bakken; de wachtzone heeft donkerder steen. */
const ACCENT_HALF = 1.35;
const SCHEMER = 0.66;

/** Randen, strepen en geleidelijn; gemeten vanaf de rand van het perron. */
function randwerk(plaats: Bouwplaats, { us, rand }: Perronplan) {
  for (const kant of [0, 1] as const) {
    const vanaf = (m: number) => (u: number) => rand(u)[kant] + (kant === 0 ? m : -m);
    plaats.lak(
      balk(us, vanaf(0.12), [0.34, 0.09], Y - 0.085, RAND, true),
      lint(us, vanaf(0.92), 0.12, Y + 0.004, WITTE_LIJN),
    );
    // Twee ribbeltegels breed, zoals op echte perrons.
    plaats.vlak('geleide').strook(us, (u) => [vanaf(1.45)(u) - 0.3, vanaf(1.45)(u) + 0.3], Y + 0.004, vanaf(1.45));
    plaats.vlak('beton').wand(
      us.map((u): Punt => [vanaf(0.18)(u), u]),
      SPOORVLOER_Y,
      Y - 0.05,
      { onder: 0.35, boven: 0.6 },
    );
  }
}

/** Glanzende lamellen boven het perron, met twee doorlopende lichtlijnen. */
function plafond(plaats: Bouwplaats, { van, tot, rand, midden }: Perronplan, hoeveel: number) {
  const stukken = [reeks(van, NOORD_U, 9), reeks(ZUID_U, tot, 9)];
  const tussen = 0.3;
  for (const us of stukken) {
    for (let i = 0; i < hoeveel; i++) {
      const opzij = (i - (hoeveel - 1) / 2) * tussen;
      if (Math.abs(Math.abs(opzij) - LAMP_V) < 0.16) continue;
      plaats.lak(balk(us, (u) => midden(u) + opzij, [0.21, 0.07], PLAFOND_Y, LAMEL));
    }
    for (const kant of [-1, 1]) {
      plaats.lak(balk(us, (u) => midden(u) + kant * LAMP_V, [0.16, 0.05], PLAFOND_Y - 0.03, licht('#fff1da', 0.5)));
      const half = (hoeveel * tussen) / 2 + 0.04;
      plaats.lak(balk(us, (u) => midden(u) + kant * half, [0.07, 0.62], PLAFOND_Y - 0.02, RAND));
      plaats.lak(balk(us, (u) => midden(u) + kant * (half + 0.3), [0.14, 0.1], PLAFOND_Y + 0.22, STAAL));
    }
    plaats.vlak('beton').strook(
      us,
      (u) => [rand(u)[0], rand(u)[1]],
      PLAFOND_Y + 0.1,
      () => 0,
      0.32,
    );
    // Een lijst aan de kop, zodat de lamellen netjes eindigen.
    const kop = us[0] === van ? us.at(-1)! : us[0]!;
    plaats.lak(doos([hoeveel * tussen + 0.3, 0.42, 0.12], [midden(kop), PLAFOND_Y - 0.08, kop], RAND));
  }
}

/** Kopse kant van het perron: een dichte wand met een hek en een dienstdeur. */
function koppen(plaats: Bouwplaats, { van, tot, rand }: Perronplan) {
  for (const u of [van, tot]) {
    const [a, b] = rand(u);
    plaats.vlak('beton').wand(
      [
        [a, u],
        [b, u],
      ],
      SPOORVLOER_Y,
      Y,
      { onder: 0.5, boven: 0.8 },
    );
    plaats.vlak('glas').wand(
      [
        [a + 0.15, u],
        [b - 0.15, u],
      ],
      Y,
      Y + 1.9,
      { onder: 1 },
    );
  }
}

export function bouwPerron(plaats: Bouwplaats, plan: Perronplan, gaten: readonly Punt[][]) {
  const { id, sporen, us, omtrek, rand, midden } = plan;
  plaats.laag = 'onder';
  const rond = (u: number): readonly [number, number] => [midden(u) - ACCENT_HALF, midden(u) + ACCENT_HALF];
  // Onder de lichtlijnen is de vloer het lichtst; naar de rand en naar het midden loopt het licht weg.
  const vloer = plaats.vlak('perron');
  const lamp = (u: number, kant: 0 | 1) => (rand(u)[kant] + 2 * rond(u)[kant]) / 3;
  vloer.strook(us, (u) => [rand(u)[0], lamp(u, 0)], Y, midden, [SCHEMER, 1]);
  vloer.strook(us, (u) => [lamp(u, 0), rond(u)[0]], Y, midden, [1, SCHEMER]);
  vloer.strook(us, (u) => [rond(u)[1], lamp(u, 1)], Y, midden, [SCHEMER, 1]);
  vloer.strook(us, (u) => [lamp(u, 1), rand(u)[1]], Y, midden, [1, SCHEMER]);
  plaats.vlak('accent').strook(us, rond, Y, midden);
  randwerk(plaats, plan);
  plafond(plaats, plan, 35);
  koppen(plaats, plan);
  const dicht = [...gaten, liftgat(plan.kant)];
  plaats.vloer({ id, soort: 'perron', laag: 'steen', vlak: omtrek, gaten: dicht, hoogte: () => Y });
  plaats.perrons.push({ id, sporen, vlak: omtrek.map(([v, u]) => plaats.stelsel.naarWereld(v, u)), y: Y });
}

/** Wanden, dak en vloer van de tunnel, met kabelgoten, leidingen en noodverlichting. */
export function bouwTunnel(plaats: Bouwplaats, { wanden, tussenwand, bereik: [van, tot] }: Sporenplan) {
  plaats.laag = 'onder';
  const us = reeks(van, tot, 6);
  const langs = (v: (u: number) => number) => us.map((u): Punt => [v(u), u]);
  for (const [i, wand] of wanden.entries()) {
    const binnen = i === 0 ? 1 : -1;
    plaats.vlak('wand').wand(langs(wand), SPOORVLOER_Y, TUNNELDAK_Y, { onder: 0.55, boven: 1 });
    plaats.lak(
      balk(us, (u) => wand(u) + binnen * 0.12, [0.2, 0.09], SPOORVLOER_Y + 0.75, { kleur: '#5d6266', ruw: 0.5, metaal: 0.5 }, true),
      balk(us, (u) => wand(u) + binnen * 0.12, [0.16, 0.12], TUNNELDAK_Y - 0.55, { kleur: '#7d8387', ruw: 0.5, metaal: 0.5 }, true),
      balk(us, (u) => wand(u) + binnen * 0.08, [0.07, 0.07], TUNNELDAK_Y - 0.75, { kleur: '#9c3a34', ruw: 0.5 }, true),
      balk(us, (u) => wand(u) + binnen * 0.3, [0.5, 0.34], SPOORVLOER_Y, { kleur: '#6f6d68', ruw: 0.9 }, true),
    );
  }
  const gat: Punt[] = [
    [-13.4, NOORD_U],
    [13.4, NOORD_U],
    [13.4, ZUID_U],
    [-13.4, ZUID_U],
  ];
  const dak = [...langs(wanden[0]), ...langs(wanden[1]).reverse()];
  plaats.vlak('beton').vlak(dak, TUNNELDAK_Y, [gat], 0.42);
  plaats.vlak('beton').vlak(dak, SPOORVLOER_Y, [], 0.42);
  // Bovenleiding: een vaste stroomrail onder het dak.
  for (const v of [wanden[0], wanden[1]].map((wand, i) => (u: number) => wand(u) + (i === 0 ? 2.7 : -2.7))) {
    plaats.lak(balk(us, v, [0.09, 0.12], TUNNELDAK_Y - 0.32, { kleur: '#8f6a45', ruw: 0.4, metaal: 0.6 }, true));
  }
  for (const kant of [-1, 1]) {
    plaats.lak(
      balk(
        us.filter((u) => u < NOORD_U || u > ZUID_U),
        (u) => tussenwand(u) + kant * 2.75,
        [0.09, 0.12],
        TUNNELDAK_Y - 0.32,
        { kleur: '#8f6a45', ruw: 0.4, metaal: 0.6 },
        true,
      ),
    );
  }
}
