import { expect, test } from 'vitest';
import { maakBordlezer } from './bordlezer';

const PLEK = { x: 0, y: 1, z: 0 };
const BORD = { naam: 'de Waag', tekst: 'De Waag.', knop: PLEK, beeld: { plek: { x: 0, y: 2, z: 1 }, naar: PLEK } };

function opzet() {
  const ik = { x: 0, y: 0, z: 1.3, hoek: 0 };
  const lezer = maakBordlezer({ stand: () => ({ ...ik }), bezig: () => 'lopen' });
  return { ik, lezer };
}

test('de camera hangt bij het bord tot je klaar bent met lezen', () => {
  const { lezer } = opzet();
  expect([lezer.camera(), lezer.dingen()]).toEqual([null, null]);
  lezer.lees(BORD);
  expect(lezer.camera()).toBe(BORD.beeld);
  expect(lezer.tekst()).toBe('De Waag.');
  lezer.dingen()![0]!.handelingen()[0]!.doe();
  expect([lezer.camera(), lezer.tekst()]).toEqual([null, null]);
});

test('loop je weg, dan gaat de camera vanzelf terug', () => {
  const { ik, lezer } = opzet();
  lezer.lees(BORD);
  ik.z += 0.5;
  expect(lezer.camera()).toBeNull();
});
