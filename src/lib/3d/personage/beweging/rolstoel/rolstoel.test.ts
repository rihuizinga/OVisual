import { describe, expect, test } from 'vitest';
import { maakDrager } from '../../kleurenblad';
import { STANDAARD, type Uiterlijk } from '../../uiterlijk';
import { BOT, BOVENARM, ONDERARM, plekOpArm } from '../../vorm/skelet';
import { maakBeweger, type Personagehouding } from '../beweger';
import { plekVan } from '../botten';
import { DUWT_OP_M, handhoek, PAKT, STOELMAAT } from './rolstoel';

const uit = new Float32Array(700);
const SEC = 1 / 60;
const mens = (rolstoel: string | null, lengte = 1.76): Uiterlijk => ({
  ...STANDAARD,
  lijf: { ...STANDAARD.lijf, lengte, leeftijd: lengte < 1.4 ? 'kind' : 'volwassen' },
  accessoires: { ...STANDAARD.accessoires, tas: { soort: 'geen', kleur: '#000000' }, ...(rolstoel && { rolstoel }) },
});
const houding = (meer: Partial<Personagehouding> = {}): Personagehouding =>
  ({ x: 0, y: 0, z: 0, hoek: 0, gebaar: 'lopen', snelheid: 1.1, ...meer });
const pols = (links: boolean) => {
  const [x, y, z] = plekOpArm(BOVENARM + ONDERARM);
  return plekVan(links ? BOT.handL : BOT.handR, links ? -x : x, y, z);
};

/** Rijdt een paar seconden en roept `kijk` elk beeld aan. */
function rijd(h: Personagehouding, u: Uiterlijk, sec: number, kijk: () => void, draai = 0) {
  const [beweger, drager] = [maakBeweger(0.3), maakDrager(u)];
  const vooruit = h.snelheid * SEC;
  for (let t = 0; t < sec; t += SEC) {
    h.x += Math.sin(h.hoek) * vooruit;
    h.z -= Math.cos(h.hoek) * vooruit;
    h.hoek += draai * SEC;
    beweger.beweeg(h, SEC, drager, uit, 0);
    if (t > 1) kijk();
  }
}

describe('in een rolstoel', () => {
  test('rolt een wiel zonder te slippen: het punt op de grond ligt stil', () => {
    const h = houding();
    let [vorig, meest] = [null as number[] | null, 0];
    rijd(h, mens('#b8332f'), 3, () => {
      // Het punt van de band dat nu onderaan zit, moet een beeld later nog op dezelfde plek zijn.
      if (vorig) {
        const [x, y, z] = plekVan(BOT.koffer, ...(vorig as [number, number, number]));
        meest = Math.max(meest, Math.hypot(x + STOELMAAT.spoor, y, z - vorigeZ));
      }
      const as = plekVan(BOT.koffer, 0, 0, 0);
      const [naarY, naarZ] = [plekVan(BOT.koffer, 0, 1, 0), plekVan(BOT.koffer, 0, 0, 1)].map(([, y]) => y - as[1]) as [number, number];
      vorig = [0, -naarY * STOELMAAT.wiel, -naarZ * STOELMAAT.wiel];
      vorigeZ = as[2];
    });
    expect(meest).toBeLessThan(0.002);
  });
  let vorigeZ = 0;

  test.each([1.55, 1.76, 1.95])('gaat de hand bij iemand van %s m met de hoepel mee zolang hij hem vast heeft', (lengte) => {
    const h = houding();
    let [vast, slipt] = [0, 0];
    const { schaal } = maakDrager(mens(null, lengte));
    let vorig: number | null = null;
    rijd(h, mens('#b8332f', lengte), 5, () => {
      const [, y, z] = pols(false);
      const as = plekVan(BOT.stok, 0, 0, 0);
      const ver = Math.hypot(y - as[1], z - as[2]);
      const hoek = Math.atan2(as[2] - z, y - as[1]);
      const raakt = Math.abs(ver - STOELMAAT.hoepel - 0.07 * schaal) < 0.002;
      if (raakt && vorig !== null && hoek > vorig) {
        vast++;
        slipt = Math.max(slipt, Math.abs(hoek - vorig - (1.1 * SEC) / STOELMAAT.wiel));
      }
      vorig = raakt ? hoek : null;
    });
    expect(vast).toBeGreaterThan(50);
    // Hooguit twee millimeter per beeld.
    expect(slipt * STOELMAAT.hoepel).toBeLessThan(0.002);
  });

  test('draaien op de plek laat de wielen tegen elkaar in gaan', () => {
    const h = houding({ snelheid: 0 });
    const kijkt = (bot: number) => {
      const [as, top] = [plekVan(bot, 0, 0, 0), plekVan(bot, 0, 1, 0)];
      return (as[2] - top[2]) * Math.cos(h.hoek) - (as[0] - top[0]) * Math.sin(h.hoek);
    };
    const [beweger, drager] = [maakBeweger(0.3), maakDrager(mens('#b8332f'))];
    beweger.beweeg(h, SEC, drager, uit, 0);
    h.hoek = 0.3;
    beweger.beweeg(h, SEC, drager, uit, 0);
    expect(kijkt(BOT.koffer)).toBeGreaterThan(0.2);
    expect(kijkt(BOT.stok)).toBeLessThan(-0.2);
  });

  test('blijven de handen op schoot als iemand geduwd wordt of stilstaat', () => {
    for (const meer of [{ geduwd: true }, { snelheid: 0, gebaar: 'staan' as const }])
      rijd(houding(meer), mens('#b8332f'), 2, () => expect(Math.abs(pols(true)[0])).toBeLessThan(0.24));
  });

  test('zit ook een kind met de voeten op de steun', () => {
    const h = houding({ geduwd: true });
    rijd(h, mens('#b8332f', 1.2), 2, () => {
      const [, y] = plekVan(BOT.voetL, -0.09, 0, 0);
      expect(y).toBeGreaterThan(0.07);
      expect(y).toBeLessThan(0.13);
    });
  });
});

test('wie duwt, houdt beide handvatten vast terwijl hij loopt', () => {
  const h = houding({ duwt: true });
  rijd(h, mens(null), 3, () => {
    for (const links of [true, false]) {
      const [x, y, z] = pols(links);
      const { x: hx, y: hy, z: hz } = STOELMAAT.handvat;
      expect(Math.hypot(x - (links ? -hx : hx), y - hy, z - (h.z - DUWT_OP_M + hz))).toBeLessThan(0.09);
    }
  });
});

test('de slag sluit zonder sprong aan', () => {
  for (const fase of [PAKT, 0.99999]) expect(handhoek(fase - 1e-5)).toBeCloseTo(handhoek((fase + 1e-5) % 1), 2);
});
