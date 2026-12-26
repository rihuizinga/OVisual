import { expect, test } from 'vitest';
import { maakNepAudio } from '../nepAudio';
import { SOORTEN } from '../soorten/alle';
import { piek, rms, type Golf } from './dsp';
import { KLANKNAMEN, maakKlank, maakVoorraad, recept, type Klanknaam } from './voorraad';

test.each(KLANKNAMEN)('%s is hoorbaar, klopt overal en klipt niet', (naam) => {
  const golf = maakKlank(naam);
  expect(golf.every(Number.isFinite)).toBe(true);
  expect(piek(golf)).toBeLessThan(0.96);
  expect(rms(golf)).toBeGreaterThan(0.01);
  const midden = golf.reduce((som, x) => som + x, 0) / golf.length;
  expect(Math.abs(midden)).toBeLessThan(0.01);
});

test('lussen hebben geen naad en korte klanken beginnen en eindigen stil', () => {
  for (const naam of KLANKNAMEN) {
    const golf = maakKlank(naam);
    if (recept(naam).lus) {
      let stap = 0;
      for (let i = 1; i < golf.length; i++) stap = Math.max(stap, Math.abs(golf[i]! - golf[i - 1]!));
      expect(Math.abs(golf[0]! - golf.at(-1)!), naam).toBeLessThanOrEqual(stap);
    } else {
      expect(Math.abs(golf[0]!), naam).toBeLessThan(0.01);
      expect(Math.abs(golf.at(-1)!), naam).toBeLessThan(0.01);
    }
  }
});

test('rekent pas uit wat gevraagd wordt, op de achtergrond, en zelf als dat stopt', () => {
  const { ctx } = maakNepAudio();
  const gevraagd: Klanknaam[] = [];
  let werkt = true;
  const klaar = () => (werkt ? gevraagd.splice(0).map((naam): [Klanknaam, Golf] => [naam, maakKlank(naam)]) : []);
  const voorraad = maakVoorraad(ctx, { werkt: () => werkt, vraag: (naam) => gevraagd.push(naam), klaar });
  expect(voorraad.heeft(['liftbel/0/0'])).toBe(false);
  voorraad.heeft(['liftbel/0/0']);
  expect(gevraagd).toEqual(['liftbel/0/0']);
  voorraad.werk();
  expect(voorraad.heeft(['liftbel/0/0'])).toBe(true);
  werkt = false;
  expect(voorraad.heeft(['poortje/0/0'])).toBe(false);
  voorraad.werk();
  expect(voorraad.heeft(['poortje/0/0'])).toBe(true);
});

test('bewaart nooit meer dan mag; wat het langst niet klonk gaat eruit', () => {
  const { ctx } = maakNepAudio();
  const voorraad = maakVoorraad(ctx, null, 60_000);
  voorraad.haal('knop/0/0');
  voorraad.haal('scanner/0/0');
  voorraad.haal('knop/0/0');
  voorraad.haal('leeslamp/0/0');
  voorraad.haal('slot/0/0');
  expect(voorraad.bytes()).toBeLessThanOrEqual(60_000);
  expect(voorraad.heeft(['scanner/0/0'])).toBe(false);
  expect(voorraad.heeft(['slot/0/0'])).toBe(true);
});

test('elke uitvoering is echt anders', () => {
  for (const [naam, { varianten }] of Object.entries(SOORTEN)) {
    if (varianten < 2) continue;
    const [een, twee] = [0, 1].map((nr) => maakKlank(`${naam}/0/${nr}` as Klanknaam));
    expect(een!.some((x, i) => Math.abs(x - (twee![i] ?? 0)) > 0.02), naam).toBe(true);
  }
});
