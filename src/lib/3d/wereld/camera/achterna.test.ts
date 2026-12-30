import { expect, test } from 'vitest';
import { rechtgezet } from '../roer';
import { maakAchterna } from './achterna';

const BEELD_S = 1 / 60;
const graden = (rad: number) => (rad * 180) / Math.PI;

/** Loopt met je duim in deze stand. Hoeken in graden: hoek van je duim, waar de camera kijkt en waar je heen loopt. */
function maakLoper() {
  const achterna = maakAchterna();
  let kijk = 0;
  let vorig: number | null = null;
  const loop = (sec: number, duim: number | null) => {
    let schok = 0;
    let heen = 0;
    for (let t = 0; t < sec - 1e-6; t += BEELD_S) {
      const hoek = ((duim ?? 0) * Math.PI) / 180;
      const stand = duim === null ? { opzij: 0, vooruit: 0 } : { opzij: Math.sin(hoek), vooruit: Math.cos(hoek) };
      const { draai, stuur } = achterna.volg(BEELD_S, rechtgezet({ ...stand, rennen: false }));
      if (vorig !== null) schok = Math.max(schok, Math.abs(draai - vorig) / BEELD_S);
      [kijk, vorig] = [kijk + draai, draai];
      heen = kijk + Math.atan2(stuur.opzij, stuur.vooruit);
    }
    return { kijk: graden(kijk), heen: graden(heen), schok };
  };
  return loop;
}

test.each([90, 60, 120, 139, -90, -139])('houd je je duim op %i graden, dan blijf je draaien tot je loslaat', (duim) => {
  const loop = maakLoper();
  const kant = Math.sign(duim);
  const standen = [2, 1, 1, 1].map((sec) => loop(sec, duim).kijk * kant);
  for (const [i, stand] of standen.slice(1).entries()) expect(stand - standen[i]!).toBeGreaterThan(25);
  const klaar = loop(1, null).kijk * kant;
  expect(klaar).toBeCloseTo(standen.at(-1)!, 5);
});

test('een bocht kun je halen: haaks is een rondje van hooguit vier seconden', () => {
  const loop = maakLoper();
  const na = loop(2, 90).kijk;
  expect(loop(1, 90).kijk - na).toBeGreaterThan(90);
  expect(loop(1, 90).kijk - na).toBeLessThan(220);
});

test('duw je kort opzij en dan weer vooruit, dan ga je rechtdoor de nieuwe kant op', () => {
  const loop = maakLoper();
  const { kijk } = loop(0.9, 90);
  expect(kijk).toBeGreaterThan(60);
  expect(kijk).toBeLessThan(110);
  const later = loop(2, 0);
  expect(later.kijk).toBeCloseTo(kijk, 0);
  expect(later.heen).toBeCloseTo(later.kijk, 5);
});

test.each([0, 10, -15])('een duim die een beetje scheef staat (%i graden) loopt rechtdoor', (duim) => {
  expect(Math.abs(maakLoper()(5, duim).kijk)).toBeLessThan(1);
});

test('recht naar achteren is één keer omkeren, ook als je duim daarbij trilt', () => {
  const loop = maakLoper();
  expect(loop(2, 180).kijk).toBeCloseTo(180, 0);
  for (const duim of [170, -170, 160, -165, 175]) loop(0.3, duim);
  expect(loop(1, 180).kijk).toBeCloseTo(180, 0);
});

test('van omkeren naar opzij: je draait door en slaat niet nog eens een halve slag om', () => {
  const loop = maakLoper();
  const om = loop(1.5, 180).kijk;
  const na = loop(0.3, -140).kijk;
  expect(om - na).toBeGreaterThan(5);
  expect(om - na).toBeLessThan(45);
});

test.each([60, 90, 139])('de camera draait zonder rukken (%i graden)', (duim) => {
  expect(maakLoper()(4, duim).schok).toBeLessThan(0.9);
});
