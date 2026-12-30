import type { Stuur } from '../../wereld/bediening';
import type { MetFiets } from '../../personage/beweging/fietsen';
import type { Houding, Plaats, Stand } from '../../wereld/typen';
import type { Fietsbeeld } from '../rijden/fietser';
import { vanaf } from '../rijden/plaats';
import type { Rijdbaar } from '../typen';
import type { Grepen } from '../vorm/bouwFiets';
import { maakFietsdingen, parkeer, staBij } from './handelingen';
import { maakKern, type Fietsopzet, type Kern } from './kern';

const BEWAAR_S = 5;
/** Van verder weg zie je één fiets niet meer, en door een vloer heen ook niet. */
const [ZICHT_M, VERDIEPING_M] = [60, 3];
/** Loop je zo ver weg van een uitgetrokken bovenrek, dan schuift het terug. */
const GOOT_TERUG_M = 5;

/** Naast een fiets loop je links van het stuur: zover vooruit en naar rechts. */
export const NAAST = [-0.12, -0.52] as const;

/** Jouw houding met de fiets erbij, zodat handen en voeten erop passen. */
export type Fietshouding = Houding & { fiets: MetFiets };

/** Hoe jouw personage erbij is: op het zadel, of links naast de fiets als daar ruimte is. */
function houdingBij(beeld: Fietsbeeld, rijdbaar: Rijdbaar, greep: Grepen): Fietshouding {
  const { x, y, z, hoek } = beeld;
  if (beeld.modus === 'rijden') return { x, y, z, hoek, gebaar: 'fietsen', snelheid: beeld.snelheid, fiets: { greep, aanDeHand: false } };
  const plek = ([NAAST, [-0.12, 0.52], [-1, 0]] as const).map(([v, r]) => vanaf(beeld, v, r)).find((kant) => rijdbaar(kant));
  const snelheid = Math.abs(beeld.snelheid);
  const gebaar = snelheid > 0.1 ? 'lopen' : 'staan';
  return { ...(plek ?? { x, y, z }), hoek, snelheid, gebaar, fiets: { greep, aanDeHand: true } };
}

/** Waar je heen moet om hem te vinden, met een zinnetje erbij. `null` als hij bij een ander station staat. */
function zoekFiets(kern: Kern): { doel: Stand; uitleg: string } | null {
  if (!kern.hier()) return null;
  const plek = kern.rek();
  const uitleg = plek ? `Gang ${plek.gang}, nummer ${plek.nummer}${plek.boven ? ', bovenste rek' : ''}` : 'staat op straat';
  return { doel: staBij(kern), uitleg };
}

/** De fiets komt hierheen, waar hij ook stond, en je hebt hem meteen vast. */
function haalHierheen({ nu, rek, pak, opzet: { station, stalling, rijdbaar } }: Kern, hier: Stand): boolean {
  if (!rijdbaar(hier)) return false;
  const plek = rek();
  if (plek) stalling?.stalling.reserveer(plek.id, false);
  if (plek?.boven) stalling?.stalling.trekGoot(plek.id, false);
  Object.assign(nu, { ik: hier, plaats: { station, stand: hier } });
  pak(hier);
  return true;
}

/** Eén fiets die van jou is: in het rek, op straat, aan je hand of onder je zadel. */
export function maakMijnFiets(opzet: Fietsopzet) {
  const kern = maakKern(opzet);
  const { nu, fiets, fietser, rek, hier, toonRust, volgGoot, geheugen } = kern;
  const { stalling, station, rijdbaar } = opzet;
  let [bewaard, laatst]: [number, Fietsbeeld | null] = [0, null];
  const begin = rek();
  if (begin) stalling?.stalling.reserveer(begin.id, true);
  toonRust();

  function onthoud(sec: number, { x, y, z, hoek }: Fietsbeeld) {
    bewaard += sec;
    if (bewaard < BEWAAR_S) return;
    bewaard = 0;
    nu.plaats = { station, stand: { x, y, z, hoek } };
    opzet.bewaar?.(geheugen());
  }
  function rust() {
    const { x, y, z } = fiets.groep.position;
    const ver = Math.hypot(x - nu.ik.x, z - nu.ik.z);
    fiets.groep.visible = hier() && ver < ZICHT_M && Math.abs(y - nu.ik.y) < VERDIEPING_M;
    const plek = rek();
    if (!plek?.boven) return;
    volgGoot();
    if (ver > GOOT_TERUG_M) stalling?.stalling.trekGoot(plek.id, false);
  }

  return {
    groep: fiets.groep,
    id: opzet.id,
    naam: opzet.naam,
    dingen: maakFietsdingen(kern),
    /** Stuurt de speler nu de fiets in plaats van zijn eigen benen? */
    bestuurt: () => nu.mee,
    pak: kern.pak,
    /** Haalt de fiets hierheen; geeft false als hier geen fiets kan rijden. */
    haal: (hier: Stand) => haalHierheen(kern, hier),
    modus: () => (nu.mee ? fietser.modus() : null),
    stand: fietser.stand,
    /** Opstappen zodra het mag; op de stoep blijf je eerst lopen. */
    stapOp: fietser.stapOp,
    /** Hoe hard je rijdt, en of je trapt of remt; `null` als je er niet op zit. */
    rijdend: () => (nu.mee && fietser.modus() === 'rijden' ? laatst : null),
    geheugen,
    zetLicht: fiets.zetLicht,
    /** Waar handen, voeten en zadel nu zijn; `null` als je de fiets niet bij je hebt. */
    grepen: (): Grepen | null => (nu.mee ? fiets.grepen() : null),
    zoek: () => zoekFiets(kern),
    /** Elke stap, ook als de fiets stilstaat. Geeft jouw houding terug zolang je de fiets bij je hebt. */
    ververs(sec: number, stuur: Stuur, ik: Plaats): Fietshouding | null {
      nu.ik = ik;
      if (!nu.mee) {
        rust();
        return null;
      }
      fiets.groep.visible = true;
      const beeld = (laatst = fietser.ververs(sec, stuur, rijdbaar));
      nu.ik = beeld;
      fiets.zetStand(beeld);
      onthoud(sec, beeld);
      const houding = houdingBij(beeld, rijdbaar, fiets.grepen());
      if (nu.straksNeer) parkeer(kern);
      return houding;
    },
    // Ga je weg met de fiets in je hand, dan staat hij straks precies hier.
    opruimen: () => (nu.mee && laatst && onthoud(BEWAAR_S, laatst), fiets.opruimen()),
  };
}

export type MijnFiets = ReturnType<typeof maakMijnFiets>;
