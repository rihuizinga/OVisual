import * as THREE from 'three';
import type { Ondergrond } from '../../../fiets';
import type { Punt } from '../../../spoor/spoorpad';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { doos, stang, verf, type Drie, type Verf } from '../../basis/vormen';
import { hangWegwijzer } from '../../onderdelen/bewegwijzering';
import { DONKERSTAAL, licht, STAAL } from '../../onderdelen/verven';
import { HAL_Y, TUSSEN_Y, VLOERDIK_Y } from '../plan';
import { BOVEN_M, HALF_M, hoogteOp, MOND_M, opBaan, plekOp, strook, TUINDEUR, ZIJDEUR } from './baan';

/** Zo ver loopt de vloer over in die van de zaal en in de straat. */
const OVER_M = 0.4;
/** Onder de straat hangt het plafond iets lager dan de straat dik is. */
const PLAFOND_Y = VLOERDIK_Y - 0.12;
/** Langs de zuidkant ligt een voetpad, met een grijze goot ernaast. */
const GOOT_D = -0.85;
/** De noordmuur steekt boven de straat uit, met een betonnen rand; onderaan de helling loopt die schuin af. */
const [MUUR_Y, AFLOOP_M] = [0.95, 3];
const BETON: Verf = { kleur: '#b5b2aa', ruw: 0.9 };
const RIBBEL: Verf = { kleur: '#8a8780', ruw: 0.55, metaal: 0.3 };
const VERF: Verf = { kleur: '#e9e7df', ruw: 0.7 };
/** Zo ver naast de helling blijft een fiets, en zo dicht bij de rand kijk je naar beneden. */
const [RUIM_M, KIJK_M] = [0.35, 10];

/** Bovenkant van de ingang van stalling 2. */
const TUINDEUR_Y = -0.48;

/** Opening in de straat boven de helling. */
export const UITGANGGAT: Punt[] = strook(MOND_M, BOVEN_M, HALF_M);

const op = (s: number, d: number, y: number): Drie => {
  const [v, u] = plekOp(s, d);
  return [v, y, u];
};
/** Graden waarmee een blok met zijn lengte (z) langs de baan ligt. */
const LANGS = (() => {
  const [a, b] = [plekOp(0, 0), plekOp(1, 0)];
  return (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI;
})();
/** Een bord met deze graden kijkt je aan als je de helling af komt. */
const NAAR_BUITEN = 180 - LANGS;

function viervlak(hoeken: readonly [Drie, Drie, Drie, Drie], stijl: Verf) {
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(hoeken.flat(), 3)).setIndex([0, 1, 2, 0, 2, 3]);
  vorm.computeVertexNormals();
  return verf(vorm, stijl);
}

/** Rood asfalt op de helling en beton in de tunnel, met een onderbroken streep, een goot en het voetpad. */
function legDek(plaats: Bouwplaats) {
  for (const [soort, van, tot, tint] of [['beton', 0, MOND_M, 1.1], ['fietspad', MOND_M, BOVEN_M, 1]] as const) {
    const [a, b] = [hoogteOp(van), hoogteOp(tot)];
    plaats.vlak(soort).vierhoek(
      [op(van, -HALF_M, a), op(tot, -HALF_M, b), op(tot, HALF_M, b), op(van, HALF_M, a)],
      [[-HALF_M, van], [-HALF_M, tot], [HALF_M, tot], [HALF_M, van]], [tint, tint, tint, tint],
    );
  }
  const streep = (van: number, tot: number, d: number, breed: number, stijl: Verf) => {
    const [a, b] = [hoogteOp(van) + 0.012, hoogteOp(tot) + 0.012];
    const [links, rechts] = [d - breed / 2, d + breed / 2];
    plaats.lak(viervlak([op(van, links, a), op(tot, links, b), op(tot, rechts, b), op(van, rechts, a)], stijl));
  };
  for (let s = 1.5; s < BOVEN_M - 1; s += 3) streep(s, s + 0.6, 0.85, 0.12, VERF);
  streep(MOND_M, BOVEN_M, GOOT_D, 0.3, { kleur: '#5d6468', ruw: 0.8 });
  streep(0.2, MOND_M, GOOT_D, 0.1, VERF);
}

/** Tunnel met geribbelde wanden en plafond, donker met een baan licht. */
function bouwTunnel(plaats: Bouwplaats) {
  const hoog = PLAFOND_Y - TUSSEN_Y + 0.1;
  const langs = { draai: [0, LANGS, 0] as Drie };
  for (const kant of [-1, 1]) {
    // In de zuidwand is de ingang van stalling 3 open.
    const lang = kant < 0 ? ZIJDEUR[0] : MOND_M;
    plaats.lak(doos([0.06, hoog, lang], op(lang / 2, kant * (HALF_M + 0.05), TUSSEN_Y - 0.1 + hoog / 2), DONKERSTAAL, langs));
    for (let y = TUSSEN_Y + 0.3; y < PLAFOND_Y; y += 0.15)
      plaats.lak(doos([0.05, 0.075, lang], op(lang / 2, kant * (HALF_M + 0.01), y), RIBBEL, langs));
    // Betonnen kader om de mond.
    if (kant > 0) plaats.lak(doos([0.24, hoog, 0.5], op(MOND_M - 0.25, kant * (HALF_M - 0.08), TUSSEN_Y - 0.1 + hoog / 2), BETON, langs));
  }
  plaats.lak(doos([HALF_M * 2, 0.04, MOND_M], op(MOND_M / 2, 0, PLAFOND_Y + 0.02), DONKERSTAAL, langs));
  for (let d = -HALF_M + 0.1; d < HALF_M; d += 0.2)
    plaats.lak(doos([0.09, 0.05, MOND_M], op(MOND_M / 2, d, PLAFOND_Y - 0.02), RIBBEL, langs));
  for (let s = 2.5; s < MOND_M; s += 3.5) plaats.lak(doos([0.9, 0.05, 0.14], op(s, 0, PLAFOND_Y - 0.07), licht('#fff1da', 1), langs));
}

/** Bakstenen muren langs de helling en boven de mond, met een betonnen rand erop. */
function bouwMuren(plaats: Bouwplaats) {
  const steen = plaats.vlak('metselwerk');
  const recht = BOVEN_M - AFLOOP_M;
  const [noord, zuid] = [HALF_M, -HALF_M];
  steen.wand([plekOp(MOND_M, noord), plekOp(TUINDEUR[0], noord)], TUSSEN_Y - 0.1, MUUR_Y);
  steen.wand([plekOp(TUINDEUR[1], noord), plekOp(recht, noord)], TUSSEN_Y - 0.1, MUUR_Y);
  steen.wand([plekOp(TUINDEUR[0], noord), plekOp(TUINDEUR[1], noord)], TUINDEUR_Y, MUUR_Y);
  steen.wand([plekOp(MOND_M, zuid), plekOp(BOVEN_M, zuid)], TUSSEN_Y - 0.1, HAL_Y + 0.02);
  steen.wand([plekOp(MOND_M, zuid), plekOp(MOND_M, noord)], PLAFOND_Y, HAL_Y + 0.02);
  // Waar de noordmuur afloopt, en de kant die je vanaf de straat ziet.
  const buiten = HALF_M + 0.3;
  steen.vierhoek(
    [op(recht, noord, -0.6), op(BOVEN_M, noord, -0.1), op(BOVEN_M, noord, 0.12), op(recht, noord, MUUR_Y)],
    [[0, -0.6], [3, -0.1], [3, 0.12], [0, MUUR_Y]],
  );
  plaats.laag = 'boven';
  const straat = plaats.vlak('metselwerk');
  straat.wand([plekOp(MOND_M, noord), plekOp(MOND_M, buiten), plekOp(recht, buiten)], HAL_Y, MUUR_Y);
  straat.vierhoek(
    [op(recht, buiten, 0), op(BOVEN_M, buiten, 0), op(BOVEN_M, buiten, 0.12), op(recht, buiten, MUUR_Y)],
    [[0, 0], [3, 0], [3, 0.12], [0, MUUR_Y]],
  );
  const [binnen, uit, top] = [noord - 0.06, buiten + 0.06, MUUR_Y + 0.08];
  plaats.lak(
    doos([0.42, 0.08, recht - MOND_M], op((recht + MOND_M) / 2, HALF_M + 0.15, MUUR_Y + 0.04), BETON, { draai: [0, LANGS, 0] }),
    viervlak(
      [op(recht, binnen, top), op(BOVEN_M, binnen, 0.14), op(BOVEN_M, uit, 0.14), op(recht, uit, top)], BETON,
    ),
  );
  const voet = [plekOp(MOND_M, noord), plekOp(BOVEN_M, noord), plekOp(BOVEN_M, buiten), plekOp(MOND_M, buiten)];
  plaats.hindernis(voet, HAL_Y - 0.5, MUUR_Y);
}

/** De ingang van stalling 2: een donker kader, een bord, en ernaast metselwerk met gaatjes waar licht door schijnt. */
function bouwTuindeur(plaats: Bouwplaats) {
  const draai = { draai: [0, LANGS, 0] as Drie };
  for (const s of TUINDEUR) {
    const voet = hoogteOp(s) - 0.1;
    plaats.lak(doos([0.3, TUINDEUR_Y - voet, 0.12], op(s, HALF_M + 0.1, (TUINDEUR_Y + voet) / 2), DONKERSTAAL, draai));
  }
  const [begin, eind] = TUINDEUR;
  plaats.lak(doos([0.3, 0.12, eind - begin], op((begin + eind) / 2, HALF_M + 0.1, TUINDEUR_Y), DONKERSTAAL, draai));
  const gloed = licht('#8a7350', 0.25);
  const d = HALF_M - 0.012;
  for (let rij = 0; rij < 6; rij++) {
    const y = -2.3 + rij * 0.28;
    for (let s = TUINDEUR[1] + 0.8 + (rij % 2) * 0.15; s < TUINDEUR[1] + 22; s += 0.95) {
      if (y < hoogteOp(s) + 0.45) continue;
      plaats.lak(viervlak([op(s, d, y), op(s, d, y + 0.045), op(s + 0.12, d, y + 0.045), op(s + 0.12, d, y)], gloed));
    }
  }
}

/** Roestvrijstalen hek met ronde koppen, boven de mond en langs de zuidkant. */
function zetHek(plaats: Bouwplaats) {
  const naast = -HALF_M - 0.15;
  const lijn: [number, number][] = [[MOND_M - 0.15, HALF_M], [MOND_M - 0.15, naast], [BOVEN_M, naast]];
  lijn.slice(1).forEach(([s1, d1], i) => {
    const [s0, d0] = lijn[i]!;
    const lang = Math.hypot(s1 - s0, d1 - d0);
    const delen = Math.round(lang / 2);
    const punt = (deel: number, y: number) => op(s0 + (s1 - s0) * deel, d0 + (d1 - d0) * deel, y);
    for (const y of [0.45, 0.92]) plaats.lak(stang(punt(0, y), punt(1, y), 0.028, STAAL, 8));
    for (let k = i; k <= delen; k++) {
      const draai: Drie = [0, LANGS + (i ? 0 : 90), 0];
      plaats.lak(doos([0.06, 1, 0.18], punt(k / delen, 0.5), STAAL, { draai }));
      plaats.lak(doos([0.06, 0.1, 0.1], punt(k / delen, 1.02), STAAL, { draai }));
    }
    const [n, m] = i ? [0, 0.07] : [0.07, 0];
    const voet = [plekOp(s0 - n, d0 - m), plekOp(s1 - n, d1 - m), plekOp(s1 + n, d1 + m), plekOp(s0 + n, d0 + m)];
    plaats.hindernis(voet, HAL_Y - 0.2, HAL_Y + 1.1);
  });
}

/** Tunnel en helling van de grote stalling naar het fietspad bij de Coenderstraat. */
export function bouwUitgang(plaats: Bouwplaats) {
  plaats.laag = 'onder';
  legDek(plaats);
  bouwTunnel(plaats);
  plaats.vloer({
    id: 'stallinguitgang', soort: 'gang', laag: 'steen', vlak: strook(-OVER_M, BOVEN_M + OVER_M, HALF_M - 0.12),
    hoogte: (v, u) => hoogteOp(opBaan([v, u]).s),
  });
  const boven = BOVEN_M - 0.1;
  const muren = [[1, 0, TUINDEUR[0]], [1, TUINDEUR[1], boven], [-1, 0, ZIJDEUR[0]], [-1, ZIJDEUR[1], boven]] as const;
  for (const [kant, van, tot] of muren) {
    const [binnen, buiten] = [kant * HALF_M, kant * (HALF_M + 0.12)];
    plaats.hindernis([[van, binnen], [tot, binnen], [tot, buiten], [van, buiten]].map(([s, d]) => plekOp(s!, d!)), TUSSEN_Y, HAL_Y);
  }
  const [v, u] = plekOp(BOVEN_M, 0);
  plaats.plek({
    id: 'stalling-west', soort: 'stalling', eind: 'boven', v, u, y: HAL_Y, vloer: 'stallinguitgang', graden: NAAR_BUITEN + 180,
  });
  bouwMuren(plaats);
  bouwTuindeur(plaats);
  zetHek(plaats);
  const [bv, bu] = plekOp(MOND_M + 0.07, 0.4);
  const bordplek = { laag: 'boven', v: bv, y: -0.42, u: bu, graden: NAAR_BUITEN, tot: -0.42 } as const;
  hangWegwijzer(plaats, bordplek, 2.2, [{ beeld: 'fiets' }, { tekst: 'Stalling 1' }]);
  const [dv, du] = plekOp((TUINDEUR[0] + TUINDEUR[1]) / 2, HALF_M - 0.07);
  hangWegwijzer(plaats, { laag: 'boven', v: dv, y: -0.1, u: du, graden: NAAR_BUITEN - 90, tot: -0.1 }, 2.2, [
    { beeld: 'fiets' }, { tekst: 'Stalling 2' },
  ]);
  plaats.laag = 'onder';
}

/** Op de helling mag je fietsen: volgens de kaart is het een fietspad. */
export function uitgangRijdbaar(v: number, y: number, u: number): Ondergrond | null {
  const { s, d } = opBaan([v, u]);
  if (s < -OVER_M || s > BOVEN_M + OVER_M || Math.abs(d) > HALF_M - RUIM_M) return null;
  const hoogte = hoogteOp(s);
  return Math.abs(y - hoogte) < 1 ? { soort: 'fietspad', hoogte } : null;
}

/** Vanaf hier kijk je over het hek naar beneden de helling in. */
export function bijUitgang(v: number, u: number): boolean {
  const { s, d } = opBaan([v, u]);
  return s > MOND_M - 4 && s < BOVEN_M + KIJK_M && Math.abs(d) < HALF_M + KIJK_M;
}
