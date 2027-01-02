import { isOpenGrond, maakOverzicht, straatStukken, type Overzicht, type Straatkaart, type Straatstuk } from '../../navigatie';
import type { Punt } from '../../spoor/spoorpad';
import { maakVerdeler } from '../../navigatie/werk';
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

/** Ligt er zoveel meter tussen de stad en een aanbouw, dan is er toch geen weg heen, en hoeft de kaart niet over allebei. */
const LOS_M = 60;
const hangtSamen = (a: Gebied, b: Gebied) =>
  Math.max(a[0], b[0]) - Math.min(a[2], b[2]) < LOS_M && Math.max(a[1], b[1]) - Math.min(a[3], b[3]) < LOS_M;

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

/** Straat die bij een aanbouw hoort. */
const AANBOUW = new WeakSet<Straatstuk>();

/** Haalt alle straat van een aanbouw uit de lijst, en zet er de nieuwe voor in de plaats. */
const wisselAanbouw = (stukken: Straatstuk[], nieuw: readonly Straatstuk[]) => {
  const thuis = stukken.filter((stuk) => !AANBOUW.has(stuk));
  stukken.length = 0;
  for (const deel of [thuis, nieuw]) for (const stuk of deel) stukken.push(stuk);
};

/**
 * Wat er bij komt: eerst de kaart lezen, dan de straat neerleggen, en dan pas uitzoeken wat er aan elkaar vastzit. Dat laatste
 * duurt op een telefoon tientallen seconden; al die tijd zie je de weg al, dus dan moet je er ook op kunnen lopen en rijden.
 */
function maakErbij({ kaart, gebied }: Aanbouw, { gebied: thuis, vloeren, stukken, spoor, begin }: Opzet, naam: string) {
  const lezen = straatStukken(kaart, naam);
  const samen = hangtSamen(thuis, gebied) ? omhul(thuis, gebied) : gebied;
  let nieuw: readonly Straatstuk[] | null = null;
  const overzicht = metTelling(maakOverzicht(samen, () => vlakkenVan(vloeren, stukken, spoor)));
  let [klaar, ligt] = [false, false];
  return {
    overzicht, gebied: samen,
    /** Ligt deze plek in het stuk dat erbij kwam? */
    erin: (plek: Punt) => ligt && ligtErin(plek, gebied),
    klaar: () => klaar,
    /** Elk beeld een stukje, tot dit deel van de stad klaar is om mee te doen. */
    werk(ms: number) {
      const tot = performance.now() + ms;
      while (!nieuw && performance.now() < tot) {
        const { done, value } = lezen.next();
        if (!done) continue;
        nieuw = value;
        for (const stuk of value) AANBOUW.add(stuk);
        wisselAanbouw(stukken, value);
        ligt = true;
        void overzicht.meetVast([begin.x, begin.z], true).then(() => void (klaar = true));
      }
      if (nieuw) overzicht.werk(ms);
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
  let [wil, van]: [Aanbouw | null, Aanbouw | null] = [null, null];
  /** `straks` neemt het pas over van `erbij` als hij klaar is, zodat er altijd straat onder je voeten ligt. */
  type Erbij = ReturnType<typeof maakErbij> | null;
  let [erbij, straks]: [Erbij, Erbij] = [null, null];
  let nummer = 0;
  const wachtend: (() => void)[] = [];
  const nu = () => erbij ?? thuis;
  const verdeel = maakVerdeler();
  function begin() {
    if (wil === van) return;
    [van, straks] = [wil, wil && maakErbij(wil, opzet, `aanbouw${nummer++}-`)];
    if (!wil) wisselAanbouw(stukken, []);
  }
  function wissel() {
    if ((van && !straks?.klaar()) || (erbij && !erbij.overzicht.vrij())) return;
    if (!van && !erbij) return;
    [erbij, straks] = [straks, null];
  }
  /** Ligt een van beide in een buurt die nog gelezen wordt, dan wachten we daarop: anders lijkt er geen weg te zijn. */
  async function zoek(a: Punt, b: Punt) {
    const bekend = [a, b].every((plek) => ligtErin(plek, nu().gebied));
    if (!bekend && (wil !== van || straks)) await new Promise<void>((klaar) => wachtend.push(klaar));
    return nu().overzicht.zoek(a, b);
  }
  return {
    zoek,
    blokkeer: (punten: readonly Punt[]) => nu().overzicht.blokkeer(punten),
    zitVast: (plek: Punt) => nu().overzicht.zitVast(plek),
    meetVast: thuis.overzicht.meetVast,
    gebied: () => nu().gebied,
    /** Liggen hier straten? Tussen de stad en een aanbouw kan een gat zitten. */
    erin: (plek: Punt) => ligtErin(plek, gebied) || (straks?.erin(plek) ?? false) || (erbij?.erin(plek) ?? false),
    /** Null haalt de aanbouw weer weg. Dat wacht tot niemand er meer een weg zoekt. */
    breidUit: (nieuw: Aanbouw | null) => void (wil = nieuw),
    werk(ms: number, magBouwen: boolean) {
      if (magBouwen) begin();
      verdeel([thuis.overzicht.werk, (over) => straks?.werk(over), (over) => erbij?.werk(over)], ms);
      wissel();
      if (wil === van && !straks) for (const klaar of wachtend.splice(0)) klaar();
    },
  };
}
