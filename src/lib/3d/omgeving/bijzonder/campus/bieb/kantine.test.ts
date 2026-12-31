import { expect, test } from 'vitest';
import { maakTas } from '@/lib/winkel/tas';
import { maakNavigatie } from '../../../../navigatie/maakNavigatie';
import { voegBibliotheekToe } from '../hindernissen';
import { HOEK } from '../maten';
import { maakKantine } from './kantine';

test.each(['broodje-kaas', 'koffie', 'appelflap'])('bestel, betaal en proef %s in de kantine', (product) => {
  const tas = maakTas();
  const niets = () => undefined;
  const bar = maakKantine([0, 0], { tas, neemAfval: niets, bijMelding: niets, bijKlank: niets });
  const toonbank = bar.bedienbaar[0]!;
  const ik = toonbank.sta!();
  const nav = maakNavigatie();
  const bieb = voegBibliotheekToe(HOEK, nav)!;
  expect(nav.vloerBij(ik)?.id).toBe('bieb:hal');
  expect(nav.botst(ik, 0.3)).toBe(false);
  const wacht = (sec: number) => {
    for (let i = 0; i < sec * 10; i++) bar.ververs(ik, 0.1);
  };
  const vind = (id: string) => toonbank.handelingen().find((actie) => actie.id === id);
  const kies = (id: string, sec = 1) => {
    expect(vind(id)).toBeDefined();
    vind(id)!.doe();
    wacht(sec);
  };
  wacht(1);
  if (!vind('bestel-' + product)) kies('meer');
  kies('bestel-' + product);
  kies('afrekenen');
  for (const id of ['tas-nee', 'pas']) if (vind(id)) kies(id, 3);
  wacht(15);
  kies('pak');
  const gekocht = tas.inhoud().dingen[0]!;
  expect(gekocht.product).toBe(product);
  expect(tas.neemHap(gekocht.id)).not.toBeNull();
  bar.opruimen();
  bieb.weghalen();
});
