import type { Punt } from '../../../spoor/spoorpad';
import type { Bord, Drager } from '../typen';
import { isBruikbaar, leesBeeld, type Bronbord } from './leesBord';
import { leesOnderbord } from './onderbord';
import { kijktMetPijl, kijktNaar, verschil } from './richting';
import { zoekPlek, type Magstaan } from './zoekPlek';

export interface Buurt {
  mag: Magstaan;
  /** Kun je er lopen? Ook op de rijbaan, maar niet in het water of door een muur. */
  begaanbaar: Magstaan;
  /** Lantaarns die er al staan. */
  lantaarns: readonly Punt[];
  /** Bomen en banken: daar komt geen paal doorheen. */
  bezet: readonly Punt[];
  /** De lijn van een weg, bij het nummer dat het bord noemt. */
  wegen: ReadonlyMap<number, readonly Punt[]>;
}

export interface Paal {
  plek: Punt;
  aan: Drager;
  borden: Bord[];
}

/** In Delft liggen borden aan één paal binnen 60 centimeter van elkaar op de kaart, en de volgende paal staat pas meters verder. */
const SAMEN_M = 0.6;
const LANTAARN_M = 1;
/** Kijken twee borden bijna dezelfde kant op, dan hangen ze recht onder elkaar. */
const GELIJK = 35;
/** Eenrichtingsweg naar links of rechts: die pijl moet een straat in wijzen. */
const PIJLBORD = /^C4\/([LR])/;
const HOOGSTENS = 3;
/** Van boven naar beneden: eerst wat voor iedereen geldt, onderaan het parkeren. */
const VOLGORDE = 'BJACDFGLE';

/** Zoveel ruimte moet er aan een van beide kanten zijn om erlangs te kunnen. */
const LANGS_M = 1.05;

const afstand = (a: Punt, b: Punt) => Math.hypot(a[0] - b[0], a[1] - b[1]);

function groepeer(borden: readonly { plek: Punt; bron: Bronbord }[]) {
  const groepen: { plek: Punt; bron: Bronbord }[][] = [];
  for (const bord of borden) {
    const bij = groepen.filter((groep) => groep.some(({ plek }) => afstand(plek, bord.plek) <= SAMEN_M));
    for (const groep of bij) groepen.splice(groepen.indexOf(groep), 1);
    groepen.push([...bij.flat(), bord]);
  }
  return groepen;
}

/** De borden van één paal, zonder dubbele en met een gelijke richting voor wat onder elkaar hangt. */
function hangOp(groep: readonly { plek: Punt; bron: Bronbord }[], { wegen }: Buurt): Bord[] {
  const uit: Bord[] = [];
  const gesorteerd = [...groep].sort((a, b) =>
    VOLGORDE.indexOf(a.bron.properties.rvvCode[0]!) - VOLGORDE.indexOf(b.bron.properties.rvvCode[0]!));
  for (const { plek, bron: { properties: p } } of gesorteerd) {
    const beeld = leesBeeld(p)!;
    const recht = kijktNaar(p.bearing, plek, wegen.get(p.roadSectionId ?? -1));
    const pijl = PIJLBORD.exec(beeld)?.[1];
    const eigen = pijl ? kijktMetPijl(recht, p.bearing, pijl === 'R' ? 90 : -90, plek, wegen.values()) : recht;
    const kant = uit.map(([, richting]) => richting).find((richting) => verschil(richting, eigen) <= GELIJK) ?? eigen;
    const tekst = leesOnderbord(p.textSigns);
    const zelfde = uit.filter(([, richting]) => richting === kant);
    if (zelfde.length >= HOOGSTENS || zelfde.some(([ander, , onder]) => ander === beeld && onder === tekst)) continue;
    uit.push(tekst ? [beeld, kant, tekst] : [beeld, kant]);
  }
  return uit;
}

/** Zou een paal hier de enige weg afsluiten? */
const sluitAf = ([x, z]: Punt, begaanbaar: Magstaan) => [0, 1, 2, 3].some((i) => {
  const [dx, dz] = [Math.cos((i * Math.PI) / 4) * LANGS_M, Math.sin((i * Math.PI) / 4) * LANGS_M];
  return !begaanbaar([x + dx, z + dz]) && !begaanbaar([x - dx, z - dz]);
});

/** Zet borden aan palen of aan een lantaarn die er al staat. Wat nergens kan staan, valt weg. */
export function maakPalen(borden: readonly Bronbord[], naar: (punt: readonly [number, number]) => Punt, buurt: Buurt): Paal[] {
  const opStraat = borden.filter(isBruikbaar).map((bron) => {
    const [lng, lat] = bron.geometry.coordinates as [number, number];
    return { bron, plek: naar([lat, lng]) };
  });
  const palen: Paal[] = [];
  const staat: Punt[] = [];
  for (const groep of groepeer(opStraat)) {
    const midden: Punt = [
      groep.reduce((som, { plek }) => som + plek[0], 0) / groep.length, groep.reduce((som, { plek }) => som + plek[1], 0) / groep.length,
    ];
    const lantaarn = buurt.lantaarns.map((plek) => ({ plek, ver: afstand(plek, midden) }))
      .filter(({ ver }) => ver <= LANTAARN_M).sort((a, b) => a.ver - b.ver)[0];
    const plek = lantaarn?.plek ?? zoekPlek(midden, buurt.mag, [...buurt.bezet, ...buurt.lantaarns, ...staat]);
    if (!plek) continue;
    staat.push(plek);
    palen.push({ plek, aan: lantaarn ? 'lantaarn' : sluitAf(plek, buurt.begaanbaar) ? 'smal' : 'paal', borden: hangOp(groep, buurt) });
  }
  return palen;
}
