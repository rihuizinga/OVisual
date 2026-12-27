import { isOpenGrond, maakOverzicht, straatStukken, type Overzicht, type Straatkaart, type Straatstuk } from '../../navigatie';
import type { Punt } from '../../spoor/spoorpad';
import type { Plaats, Vloer } from '../typen';
import type { Gebied } from './panden';

/** Een stuk stad dat er later bij komt en weer weg kan. */
export interface Aanbouw {
  kaart: Straatkaart;
  gebied: Gebied;
}

interface Opzet {
  gebied: Gebied;
  /** De straat rond het station. */
  vloeren: readonly Vloer[];
  /** Alle straten verder weg. Deze lijst groeit en krimpt mee. */
  stukken: Straatstuk[];
  /** Vlakken op straat waar treinen rijden. */
  spoor: readonly Punt[][];
  begin: Plaats;
}

const ligtErin = ([x, z]: Punt, [x1, z1, x2, z2]: Gebied) => x > x1 && x < x2 && z > z1 && z < z2;

const omhul = (a: Gebied, b: Gebied): Gebied => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];

/** Telt wie er op een antwoord wacht: zolang dat zo is, mag een overzicht niet weg. */
function metTelling(overzicht: Overzicht) {
  let vragen = 0;
  const tel = <T>(vraag: Promise<T>) => (vragen++, vraag.finally(() => void vragen--));
  return {
    ...overzicht,
    vrij: () => vragen === 0,
    zoek: (van: Punt, naar: Punt) => tel(overzicht.zoek(van, naar)),
  };
}

/** Wat er bij komt: eerst de kaart lezen, dan uitzoeken wat er aan elkaar vastzit, en dan pas meedoen. */
function maakErbij({ kaart, gebied }: Aanbouw, { gebied: thuis, vloeren, stukken, spoor, begin }: Opzet) {
  const lezen = straatStukken(kaart, 'aanbouw');
  const samen = omhul(thuis, gebied);
  let nieuw: readonly Straatstuk[] | null = null;
  const overzicht = metTelling(maakOverzicht(samen, () => vlakkenVan(vloeren, [...stukken, ...(ligt ? [] : (nieuw ?? []))], spoor)));
  let [klaar, ligt] = [false, false];
  return {
    overzicht, gebied: samen,
    /** Ligt deze plek in het stuk dat erbij kwam? */
    erin: (plek: Punt) => ligt && ligtErin(plek, gebied),
    ligt: () => ligt,
    /** Elk beeld een stukje; daarna doet dit deel van de stad mee. */
    werk(ms: number) {
      const tot = performance.now() + ms;
      while (!nieuw && performance.now() < tot) {
        const { done, value } = lezen.next();
        if (!done) continue;
        nieuw = value;
        void overzicht.meetVast([begin.x, begin.z]).then(() => void (klaar = true));
      }
      if (nieuw) overzicht.werk(ms);
      if (!klaar || ligt) return;
      ligt = true;
      for (const stuk of nieuw!) stukken.push(stuk);
    },
    haalWeg() {
      const weg = new Set(nieuw);
      if (ligt) stukken.splice(0, stukken.length, ...stukken.filter((stuk) => !weg.has(stuk)));
    },
  };
}

const vlakVan = (vloer: Vloer, stoep: boolean) =>
  ({ ringen: [vloer.vlak, ...(vloer.gaten ?? [])], stoep, open: isOpenGrond({ vloer }) });

function* vlakkenVan(vloeren: readonly Vloer[], stukken: readonly Straatstuk[], spoor: readonly Punt[][]) {
  for (const vloer of vloeren) yield vlakVan(vloer, !vloer.id.startsWith('rijbaan'));
  for (const { maak, stoep } of stukken) for (const vloer of maak()) yield vlakVan(vloer, stoep);
  for (const strook of spoor) yield { ringen: [strook], stoep: false, dicht: true };
}

/** De grove kaart van de stad, met of zonder een aanbouw. Wegen en randen kloppen altijd met wat er nu bij hoort. */
export function maakStadskaart(opzet: Opzet) {
  const { gebied, vloeren, stukken, spoor } = opzet;
  const thuis = { overzicht: metTelling(maakOverzicht(gebied, () => vlakkenVan(vloeren, stukken, spoor))), gebied };
  let [wil, erbij]: [Aanbouw | null, ReturnType<typeof maakErbij> | null] = [null, null];
  let van: Aanbouw | null = null;
  const nu = () => (erbij?.ligt() ? erbij : thuis);
  function wissel() {
    if (wil === van || (erbij && !erbij.overzicht.vrij())) return;
    erbij?.haalWeg();
    [van, erbij] = [wil, wil && maakErbij(wil, opzet)];
  }
  return {
    zoek: (a: Punt, b: Punt) => nu().overzicht.zoek(a, b),
    blokkeer: (punten: readonly Punt[]) => nu().overzicht.blokkeer(punten),
    zitVast: (plek: Punt) => nu().overzicht.zitVast(plek),
    meetVast: thuis.overzicht.meetVast,
    gebied: () => nu().gebied,
    /** Liggen hier straten? Tussen de stad en een aanbouw kan een gat zitten. */
    erin: (plek: Punt) => ligtErin(plek, gebied) || (erbij?.erin(plek) ?? false),
    /** Null haalt de aanbouw weer weg. Dat wacht tot niemand er meer een weg zoekt. */
    breidUit: (nieuw: Aanbouw | null) => void (wil = nieuw),
    werk(ms: number, magBouwen: boolean) {
      thuis.overzicht.werk(ms);
      if (magBouwen) wissel();
      erbij?.werk(ms);
    },
  };
}
