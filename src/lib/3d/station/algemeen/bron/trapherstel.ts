import type { Plattegrond } from '@/services/ov/types';
import { hoogteOpTrap } from '../../../navigatie/vloeren/hoogte';
import { isTrein, perronniveauVan, type Stationsvloeren } from '../../../navigatie/vloeren/vloerenVanPlattegrond';
import type { Punt } from '../../../spoor/spoorpad';
import { maakTerugprojectie, type Projectie } from '../../../spoor/wereld';
import type { Stelsel } from '../../basis/stelsel';
import { ligtBinnen } from '../../basis/vlakzoeker';
import { maakVlakvraag } from '../vlakvraag';
import { legOmweg } from '../voorhal/omweg';
import type { Voorhal } from '../voorhal/voorhallen';

type Looppad = NonNullable<Plattegrond['paden']>[number];
type Kaartpunt = Looppad['punten'][number];

/** Meters vooruit per meter omhoog, zoals bij een gewone stationstrap. */
const VLAK_PER_HOOG = 1.8;
/** Korter dan dit is het op de kaart geen trap maar een streepje. */
const KORTST_M = 3;
/** Ligt een trap half naast het perron, dan schuift hij hooguit zoveel opzij. */
const SCHUIF_M = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6, 2, -2];
const HALF_M = 1.3;
/** Aan minstens één kant van de trap blijft zoveel perron over, gemeten vanaf het midden van de trap. */
const ERLANGS_M = 2.1;
/** Een trap van de straat en het pad ernaast mogen zoveel in hoogte verschillen; dan is de helling naar het perron de oorzaak. */
const DREMPEL_M = [0.3, 1.1] as const;

const heel = (niveau: number) => Number.isInteger(niveau);
const sleutel = ([lat, lng, niveau]: Kaartpunt) => `${lat}/${lng}/${niveau}`;

/**
 * De bron knipt soms een schuin pad af, halverwege twee verdiepingen. Zo'n stuk houdt midden in de grond op. We halen het weg, en ook
 * wat daardoor zelf los komt te hangen.
 */
export function zonderLosseHellingen(paden: readonly Looppad[]): Looppad[] {
  let over = [...paden];
  for (;;) {
    const aantal = new Map<string, number>();
    // Een pad mag ook halverwege een ander pad beginnen, dus alle punten tellen mee.
    for (const naam of over.flatMap(({ punten }) => punten.map(sleutel))) aantal.set(naam, (aantal.get(naam) ?? 0) + 1);
    const los = (punt: Kaartpunt) => !heel(punt[2]) && aantal.get(sleutel(punt)) === 1;
    const blijft = over.filter(({ punten }) => !los(punten[0]!) && !los(punten.at(-1)!));
    if (blijft.length === over.length) return over;
    over = blijft;
  }
}

type Terug = ReturnType<typeof maakTerugprojectie>;

interface Perrontrap {
  ander: Kaartpunt;
  van: Punt;
  tot: Punt;
  lang: number;
  hoog: number;
}

/** Een trap tussen het perron en een andere verdieping, met zijn lengte op de kaart. */
function meetTrap({ soort, punten }: Looppad, naar: Projectie, niveau: number): Perrontrap | null {
  const einden = [punten[0]!, punten.at(-1)!] as const;
  const [perron, ander] = einden[0][2] === niveau ? einden : [einden[1], einden[0]];
  if (soort !== 'trap' || perron[2] !== niveau || !heel(ander[2]) || ander[2] === niveau) return null;
  const [van, tot] = [naar([ander[0], ander[1]]), naar([perron[0], perron[1]])];
  const hoog = Math.abs(hoogteOpTrap(niveau, niveau) - hoogteOpTrap(ander[2], niveau));
  return { ander, van, tot, hoog, lang: Math.hypot(tot[0] - van[0], tot[1] - van[1]) };
}

/**
 * Een trap die op de kaart te kort is voor zijn hoogte, loopt bij ons verder door over het perron. Waar hij begint en welke kant hij op
 * gaat komt uit de bron; de lengte is een schatting. Past hij niet op het perron, dan blijft hij zoals hij was.
 */
function verleng({ ander, van, tot, lang, hoog }: Perrontrap, perrons: readonly Punt[][], niveau: number, terug: Terug): Looppad | null {
  if (lang < KORTST_M || lang >= hoog) return null;
  const deel = (hoog * VLAK_PER_HOOG) / lang;
  const [dx, dz] = [tot[0] - van[0], tot[1] - van[1]];
  const punt = (t: number, opzij: number): Punt => [van[0] + dx * t - (dz / lang) * opzij, van[1] + dz * t + (dx / lang) * opzij];
  const delen = [0, 0.25, 0.5, 0.75, 1].map((k) => 1 + (deel + 1 / lang - 1) * k);
  const past = (opzij: number) => perrons.some((vlak) => delen.every((t) => ligtBinnen(punt(t, opzij), vlak)));
  const schuif = SCHUIF_M.find((opzij) =>
    past(opzij - HALF_M) && past(opzij + HALF_M) && (past(opzij - ERLANGS_M) || past(opzij + ERLANGS_M)));
  if (schuif === undefined) return null;
  const kaartpunt = (t: number, hoogte: number): Kaartpunt => {
    const { lat, lng } = terug(punt(t, schuif));
    return [lat, lng, hoogte];
  };
  return { soort: 'trap', punten: [kaartpunt(0, ander[2]), kaartpunt(deel, niveau)] };
}

/** Maakt de paden van de kaart beloopbaar. `verlengd` zijn de voeten van trappen die we langer maakten. */
export function herstelPaden(
  plattegrond: Plattegrond, naar: Projectie, gebouw?: { voorhal: Voorhal; stelsel: Stelsel },
): { plattegrond: Plattegrond; verlengd: Punt[] } {
  const verlengd: Punt[] = [];
  const terug = maakTerugprojectie(plattegrond.station);
  const niveau = perronniveauVan(plattegrond);
  const perrons = plattegrond.perrons.filter(isTrein).map(({ vlak }) => vlak.map(naar));
  const heelPaden = zonderLosseHellingen(plattegrond.paden ?? []);
  const over = gebouw ? legOmweg(heelPaden, gebouw.voorhal, ([lat, lng]) => gebouw.stelsel.naarLokaal(naar([lat, lng])), (punt) => {
    const { lat, lng } = terug(gebouw.stelsel.naarWereld(...punt));
    return [lat, lng];
  }) : heelPaden;
  const maten = over.map((pad) => meetTrap(pad, naar, niveau));
  // Heeft een perron al een trap die klopt, dan verzinnen we er niets bij.
  const zonder = perrons.filter((vlak) => !maten.some((trap) => trap && trap.lang >= trap.hoog && ligtBinnen(trap.tot, vlak)));
  const voet = ({ punten }: Looppad): Punt => {
    const [lat, lng] = punten.toSorted((a, b) => a[2] - b[2])[0]!;
    return naar([lat, lng]);
  };
  const paden = over.map((pad, i) => {
    const langer = maten[i] ? verleng(maten[i], zonder, niveau, terug) : null;
    if (langer || (pad.soort === 'trap' && !heelPaden.includes(pad))) verlengd.push(voet(langer ?? pad));
    return langer ?? pad;
  });
  return { plattegrond: { ...plattegrond, paden }, verlengd };
}

/** Naast een perron op straathoogte loopt het pad al omhoog. Een trap die daar uitkomt, eindigt op de hoogte van dat pad. */
export function sluitTrappenAan({ trappen, vloeren }: Stationsvloeren): void {
  const vraag = maakVlakvraag(vloeren.filter(({ soort }) => soort === 'gang' || soort === 'straat'));
  trappen.forEach((trap, i) => {
    const [onder, boven] = [trap.lijn[0]!, trap.lijn.at(-1)!];
    const stap = vraag.op([boven[0], boven[2]]).map(({ hoogte }) => hoogte(boven[0], boven[2]) - boven[1])
      .find((verschil) => verschil > DREMPEL_M[0] && verschil < DREMPEL_M[1]);
    if (stap === undefined || boven[1] - onder[1] < 2) return;
    const rek = (y: number) => onder[1] + ((y - onder[1]) * (boven[1] + stap - onder[1])) / (boven[1] - onder[1]);
    for (const vloer of vloeren) {
      if (!vloer.id.startsWith(`trap:${i}:`)) continue;
      const { hoogte } = vloer;
      vloer.hoogte = (x, z) => rek(hoogte(x, z));
    }
    trap.lijn = trap.lijn.map(([x, y, z]) => [x, rek(y), z]);
  });
}
