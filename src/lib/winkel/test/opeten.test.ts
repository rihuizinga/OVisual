import { describe, expect, it } from 'vitest';
import { maakAfval } from '../../3d/wereld/afval/afval';
import { maakOpeten } from '../opeten';
import { leesTas, maakTas, schrijfTas } from '../tas';

function begin(...producten: string[]) {
  const [tas, afval] = [maakTas(), maakAfval()];
  tas.stop(...producten);
  afval.zetBak({ id: 'bak', plek: { x: 0, y: 0, z: 0 }, ruimte: 10 });
  const opeten = maakOpeten({ tas, afval, wie: 'ik', plek: () => ({ x: 0, y: 0, z: 0 }) });
  const hap = (keer: number) => Array.from({ length: keer }, () => opeten.handelingen()[0]!.doe());
  return { tas, afval, opeten, hap };
}

describe('opeten', () => {
  it('gaat in happen, en daarna heb je het zakje in je hand', () => {
    const { opeten, hap, afval } = begin('broodje-kaas');
    expect(opeten.handelingen()[0]!.naam).toBe('Hap broodje kaas');
    hap(1);
    expect(opeten.vast()).toEqual({ product: 'broodje-kaas', deel: 0.75 });
    hap(3);
    expect(opeten.vast()).toEqual({ afval: 'zakje' });
    expect(afval.gooiWeg('ik', 'bak')).toBe('goed');
    expect(opeten.vast()).toBeNull();
  });

  it('doet één keer suiker in je koffie', () => {
    const { tas, opeten } = begin('croissant', 'koffie');
    const [een, ...rest] = opeten.suikeren();
    expect(rest).toEqual([]);
    expect(een!.naam).toBe('Suiker in je koffie');
    een!.doe();
    expect(opeten.suikeren()).toEqual([]);
    expect(opeten.handelingen().map(({ naam }) => naam)).toContain('Slok kop koffie met suiker');
    expect(leesTas(schrijfTas(tas.inhoud()))).toEqual(tas.inhoud());
  });

  it('geeft voor twee koffies één knop, en daarna nog een voor de tweede', () => {
    const { opeten } = begin('koffie', 'koffie', 'thee');
    const namen = () => opeten.suikeren().map(({ naam }) => naam);
    const eerst = namen();
    expect(eerst).toHaveLength(2);
    opeten.suikeren()[0]!.doe();
    expect(namen()).toEqual(expect.arrayContaining(eerst));
    opeten.suikeren()[0]!.doe();
    expect(namen()).toHaveLength(1);
  });

  it('houdt afval in de tas als je hand vol is', () => {
    const { tas, opeten, hap, afval } = begin('colablik', 'espresso');
    hap(8);
    expect(tas.inhoud().afval).toEqual(['beker']);
    afval.gooiWeg('ik', 'bak');
    opeten.neemAfval();
    expect(opeten.vast()).toEqual({ afval: 'beker' });
  });

  it('laat een appel helemaal op, en een tijdschrift met rust', () => {
    const { opeten, hap } = begin('appel', 'reisblad');
    hap(3);
    expect(opeten.vast()).toBeNull();
    expect(opeten.handelingen()).toEqual([]);
  });
});
