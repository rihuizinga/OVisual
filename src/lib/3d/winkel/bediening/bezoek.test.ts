import { describe, expect, it, vi } from 'vitest';
import { drukOp, rekenAfBijPersoneel } from '@/lib/winkel/scherm';
import { maakStaat } from '@/lib/winkel/test/hulp';
import { BALIE } from '@/lib/winkel/winkelstaat';
import { maakBezoek, maakIngang } from './bezoek';

const IK = 'ik';
const MAAT = { soort: 'koffie', breed: 6, diep: 6, hoog: 3 } as const;
const op = (x: number, z: number) => ({ x, y: 0, z });
const SLUIS = { half: 2, z: -1.3, ingang: [-1, 1.1], uitgang: [1, 1.1] } as const;

describe('weglopen', () => {
  function binnen(vak: string, product: string) {
    const [bijGekocht, bijMelding] = [vi.fn(), vi.fn()];
    const staat = maakStaat({ bijGekocht });
    const bezoek = maakBezoek(MAAT, staat, IK, { bijGekocht, bijMelding });
    bezoek.volg(op(0, -2));
    if (vak === BALIE) staat.neemAan(IK, product, BALIE);
    else expect(staat.pak(IK, vak)).toBe('gepakt');
    expect(rekenAfBijPersoneel(staat, staat.kassas[0]!, IK)).toBe(true);
    return { staat, bezoek, bijGekocht, bijMelding };
  }

  it.each([['v-chips', 'chips'], [BALIE, 'cappuccino']])('tijdens het betalen breekt het af (%s)', (vak, product) => {
    const { staat, bezoek, bijGekocht, bijMelding } = binnen(vak, product);
    drukOp(staat, staat.kassas[0]!, IK, 'pas');
    bezoek.volg(op(0, 1));
    staat.tik(5);
    expect(bijGekocht).not.toHaveBeenCalled();
    expect(bijMelding).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('niets afgerekend'));
    expect(staat.voorraad.aantal('v-chips')).toBe(4);
    expect(staat.kassas[0]!.vrij('ander')).toBe(true);
  });

  it('betaalde koffie krijg je mee als de wereld dichtgaat', () => {
    const { staat, bezoek, bijGekocht } = binnen(BALIE, 'cappuccino');
    drukOp(staat, staat.kassas[0]!, IK, 'pas');
    staat.tik(5);
    bijGekocht.mockClear();
    bezoek.sluit();
    bezoek.sluit();
    expect(bijGekocht).toHaveBeenCalledExactlyOnceWith(IK, ['cappuccino'], null);
  });

  it('voor het betalen legt alles terug', () => {
    const { bezoek, bijMelding } = binnen('v-chips', 'chips');
    bezoek.volg(op(0, 1));
    expect(bijMelding).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('ligt weer op het schap'));
  });
});

it('met iets onbetaalds bij de uitgang zegt personeel er één keer iets van', () => {
  const bijDienst = vi.fn();
  const staat = maakStaat({ bijDienst });
  const bezoek = maakBezoek({ ...MAAT, sluis: SLUIS }, staat, IK, {});
  staat.pak(IK, 'v-chips');
  bezoek.volg(op(0, -4));
  expect(bijDienst).not.toHaveBeenCalled();
  bezoek.volg(op(1, -1.8));
  bezoek.volg(op(1, -1.7));
  expect(bijDienst.mock.calls).toEqual([['nietBetaald', IK]]);
  bezoek.volg(op(0, -4));
  bezoek.volg(op(1, -1.8));
  expect(bijDienst).toHaveBeenCalledTimes(2);
});

describe('het poortje bij de ingang', () => {
  it('is alleen dicht voor wie onbetaalde spullen heeft', () => {
    let onbetaald = true;
    const ingang = maakIngang(SLUIS, () => onbetaald);
    ingang.zet(op(-1, -1.6), []);
    expect(ingang.open()).toBe(false);
    onbetaald = false;
    expect(ingang.open()).toBe(true);
  });

  it('gaat open voor een ander, ook als jij ervoor staat', () => {
    const ingang = maakIngang(SLUIS, () => true);
    ingang.zet(op(-1, -1.6), [op(-1, 0)]);
    expect(ingang.open()).toBe(true);
    ingang.zet(op(-1, -1.6), [op(2, -5)]);
    expect(ingang.open()).toBe(false);
  });
});
