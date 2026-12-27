import { opzij, poortmaat, voorbij } from '../../navigatie/vloeren/poort';
import type { Uiterlijk } from '../../personage/uiterlijk';
import type { Plaats } from '../../wereld/typen';
import type { Delft } from '../../winkel/station/test/delfthulp';
import type { Reiziger } from '../typen';
import type { Zwartsoort } from '../zwart/typen';

const STAP_S = 0.1;
/** Zo lang mag een rij voor een poortje stilstaan; achteraan een lange rij wachten mag wel. */
const RIJ_SEC = 25;

interface Zwartgezien {
  wie: number;
  soort: Zwartsoort;
  uiterlijk: Uiterlijk;
}

/** Elke loper een eigen nummer. */
function maakNummers() {
  const lijst = new Map<object, number>();
  return {
    nummer(wie: object): number {
      if (!lijst.has(wie)) lijst.set(wie, lijst.size);
      return lijst.get(wie)!;
    },
  };
}

/** Kijkt of ieder zelf in- en uitcheckt. Alleen een zwartrijder mag zonder, en die tellen we apart. */
export function maakPoortkeuring(delft: Delft, meld: (sec: number, wat: string, r: Reiziger) => void) {
  const [vorige, wacht, door] = [new Map<number, Plaats>(), new Map<number, { nummer: number; sec: number }>(), new Map<number, number>()];
  const poortjes = delft.station.vloeren.filter(({ poort }) => poort).map((vloer) => ({ vloer, maat: poortmaat(vloer) }));
  const [checks, lopers] = [new Map<string, 'in' | 'uit'>(), maakNummers()];
  const gangen = { in: 0, uit: 0 };
  const zwart: Zwartgezien[] = [];
  // Delft heeft altijd poortjes.
  const poorten = delft.station.poorten!;
  const { gaDoor, luister } = poorten;
  // Wat het poortje zelf zegt: ingecheckt of uitgecheckt.
  let laatst: 'in' | 'uit' = 'in';
  luister((wat) => void (laatst = wat === 'uit' ? 'uit' : 'in'));
  poorten.gaDoor = (poort, wie, ik) => {
    gaDoor(poort, wie, ik);
    checks.set(`${poort.id} ${lopers.nummer(wie)}`, laatst);
  };

  /** Door elk poortje: alleen als het open is, en nooit tegen het rode kruis in. */
  function keurPoort(r: Reiziger, sec: number) {
    const { plek, poort } = r.loper;
    const van = vorige.get(r.wie) ?? plek;
    vorige.set(r.wie, plek);
    const nummer = poort ? poort.poort.rij.indexOf(poort.beurt) : -1;
    const stond = wacht.get(r.wie);
    wacht.set(r.wie, { nummer, sec: nummer >= 0 && stond?.nummer === nummer ? stond.sec + STAP_S : 0 });
    if (wacht.get(r.wie)!.sec > RIJ_SEC) meld(sec, 'staat in een rij die niet opschiet', r);
    for (const { vloer, maat } of poortjes) {
      const [a, b] = [voorbij(maat, van), voorbij(maat, plek)];
      if (Math.abs(plek.y - vloer.hoogte(maat.x, maat.z)) > 1 || Math.abs(opzij(maat, plek)) > maat.breed || a * b >= 0) continue;
      door.set(r.wie, (door.get(r.wie) ?? 0) + 1);
      if (r.zwart) {
        zwart.push({ wie: r.wie, soort: r.zwart.soort, uiterlijk: r.uiterlijk });
        continue;
      }
      // Ieder houdt zelf zijn kaart voor dit poortje, en die geldt voor één keer.
      const kaart = `${vloer.id} ${lopers.nummer(r.loper)}`;
      const check = checks.get(kaart);
      checks.delete(kaart);
      if (check) gangen[check]++;
      else meld(sec, `gaat zonder kaart door een poortje (${vloer.id})`, r);
      if (!vloer.open!()) meld(sec, `loopt door een dicht poortje (${vloer.id})`, r);
      if (b < 0 && !vloer.poort!.beide) meld(sec, `loopt tegen het kruis in (${vloer.id})`, r);
    }
  }

  return { keurPoort, door, gangen, zwart };
}
