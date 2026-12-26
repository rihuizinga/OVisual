import { expect, it } from 'vitest';
import { maakCellen } from '../cellen';
import { maakLooppunten, type Looppunt } from '../looppunten';
import { maakStaan } from '../staan';
import { maakVloergraaf } from '../vloergraaf';
import { voltooi } from '../werk';
import { vierkant, vloer } from './hulp';

/** Een hal met een hek dwars erdoor, en een gang eronderlangs om het hek heen. */
function maakHal() {
  const cellen = maakCellen<Looppunt>();
  cellen.voegVloerToe(vloer('hal', 'hal', vierkant(0, 0, 20, 10)), false);
  cellen.voegVloerToe(vloer('gang', 'hal', vierkant(0, -4, 20, 0)), false);
  const haalHekWeg = cellen.voegHindernisToe({ vlak: vierkant(10.4, 0, 10.6, 10), van: 0, tot: 1.2 });
  const punten = maakLooppunten(cellen, maakStaan(cellen));
  const graaf = maakVloergraaf(cellen, punten);
  const [van, naar] = [punten.bij(4, 7)[0]!, punten.bij(15, 7)[0]!];
  const weg = (a: Looppunt, b: Looppunt) => voltooi(graaf.zoekVloeren(a, b, () => 1))?.map(({ deel }) => deel.vloer.id);
  const gang = punten.bij(9, -2)[0]!;
  const vanGang = () => [weg(gang, van), weg(gang, naar)];
  const verdeel = () => voltooi(graaf.verdeel(van.deel));
  return { vanGang, vloeren: () => weg(van, naar), terug: () => weg(naar, van), haalHekWeg, verdeel };
}

it('leert dat een hal door een hek in tweeën ligt, en kiest dan de gang', () => {
  const { vloeren, verdeel, haalHekWeg } = maakHal();
  expect(vloeren()).toEqual(['hal']);
  verdeel();
  expect(vloeren()).toEqual(['hal', 'gang', 'hal']);
  haalHekWeg();
  expect(vloeren()).toEqual(['hal']);
});

it('weet ook na het leren nog dat je aan beide kanten van het hek op de gang komt', () => {
  const { verdeel, vloeren, terug, vanGang } = maakHal();
  const beide = [['gang', 'hal'], ['gang', 'hal']];
  expect(vanGang()).toEqual(beide);
  verdeel();
  expect(vanGang()).toEqual(beide);
  expect([vloeren(), terug()]).toEqual([['hal', 'gang', 'hal'], ['hal', 'gang', 'hal']]);
});
