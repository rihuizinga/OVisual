import type { Werk } from '../../../navigatie/werk';
import type { Punt } from '../../../spoor/spoorpad';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { rechthoek } from '../../basis/stelsel';
import { maakLiftknoppen } from '../../bediening/liftknoppen';
import { bouwLift, SCHACHT, type Liftplan } from '../../verticaal/lift';
import { legLiftbordes, type Omgeving } from './bordes';
import { maakVlakvraag, type Vlakvraag } from '../vlakvraag';

/** De bron geeft een punt; zo ver schuiven we de schacht om een trap of rand te ontwijken. */
const SCHUIF_LANGS = [0, 1, -1, 2, -2, 3, -3, 4.5, -4.5, 6, -6, 8, -8];
const SCHUIF_DWARS = [0, 0.6, -0.6, 1.2, -1.2, 2, -2];
/** Met een bordes erbij mag hij verder opzij, om naast een brede trap uit te komen. */
const SCHUIF_VERDER = [...SCHUIF_DWARS, 3.2, -3.2, 4.5, -4.5, 6, -6];
/** Zoveel vrije vloer is er voor de deur nodig. */
const VOOR_DEUR_M = 1.5;
const DAK_M = 2.7;

interface Liftwens {
  id: string;
  plek: Punt;
}

/** Hoe een verdieping heet op de liftknop. */
export type Verdiepingsnaam = (y: number, vloer: string) => string;

/** Hoogtes met een vlakke vloer waar je voor de deur kunt staan, van boven naar beneden. */
function verdiepingen(plaats: Bouwplaats, vraag: Vlakvraag, v: number, u: number, kant: 1 | -1): Liftplan['stops'] {
  const punt = (ver: number, opzij: number) => plaats.stelsel.naarWereld(v + kant * (SCHACHT[0] / 2 + ver), u + opzij);
  const voor = vraag.op(punt(0.7, 0)).filter(({ soort }) => soort !== 'trap' && soort !== 'lift');
  const hoogtes = voor.map((vloer) => ({ y: vloer.hoogte(...punt(0.7, 0)), vloer: vloer.id }));
  return hoogtes
    .filter(({ y }, i) => hoogtes.findIndex((ander) => Math.abs(ander.y - y) < 0.4) === i)
    .filter(({ y }) => [[0.1, 0.5], [0.1, -0.5], [VOOR_DEUR_M, 0.5], [VOOR_DEUR_M, -0.5]].every(([ver, opzij]) => {
      const vloer = vraag.bij(punt(ver!, opzij!), y, 0.1);
      return vloer && vloer.soort !== 'trap';
    }))
    .toSorted((a, b) => b.y - a.y)
    .map(({ y, vloer }) => ({ y, kant, vloer }));
}

/** Loopt er een trap door de schacht, of hangt hij half naast het perron? */
function staatVrij(plaats: Bouwplaats, vraag: Vlakvraag, v: number, u: number, stops: Liftplan['stops']): boolean {
  const [hv, hu] = [SCHACHT[0] / 2 + 0.15, SCHACHT[1] / 2 + 0.15];
  const [laag, hoog] = [stops.at(-1)!.y, stops[0]!.y];
  const punten = [-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => plaats.stelsel.naarWereld(v + a * hv, u + b * hu)));
  return punten.every((punt) => {
    const hier = vraag.op(punt);
    const inDeWeg = hier.some((vloer) => ['trap', 'lift', 'deur'].includes(vloer.soort)
      && vloer.hoogte(...punt) > laag - 0.5 && vloer.hoogte(...punt) < hoog + DAK_M);
    return !inDeWeg && stops.every(({ y }) => vraag.bij(punt, y, 0.1));
  });
}

function* zoekPlek(plaats: Bouwplaats, vraag: Vlakvraag, { id, plek }: Liftwens): Werk<Liftplan | null> {
  const [v0, u0] = plaats.stelsel.naarLokaal(plek);
  for (const du of SCHUIF_LANGS) {
    yield;
    for (const dv of SCHUIF_DWARS) {
      const [v, u] = [v0 + dv, u0 + du];
      const keuzes = ([1, -1] as const).map((kant) => verdiepingen(plaats, vraag, v, u, kant)).filter((stops) => stops.length > 1);
      const stops = keuzes.toSorted((a, b) => b.length - a.length).find((keuze) => staatVrij(plaats, vraag, v, u, keuze));
      if (stops) return { id, v, u, stops, top: stops[0]!.y + DAK_M };
    }
  }
  return null;
}

/** Past hij nergens, dan ligt er meestal maar op één verdieping vloer. Dan leggen we op de andere een bordes. */
function* zoekMetBordes(plaats: Bouwplaats, vraag: Vlakvraag, omgeving: Omgeving, { id, plek }: Liftwens): Werk<Liftplan | null> {
  const [v0, u0] = plaats.stelsel.naarLokaal(plek);
  for (const du of SCHUIF_LANGS) {
    yield;
    for (const dv of SCHUIF_VERDER) {
      const [v, u] = [v0 + dv, u0 + du];
      for (const stop of ([1, -1] as const).flatMap((kant) => verdiepingen(plaats, vraag, v, u, kant))) {
        const erbij = staatVrij(plaats, vraag, v, u, [stop]) ? yield* legLiftbordes(plaats, vraag, omgeving, id, [v, u], stop) : null;
        if (!erbij) continue;
        // Tussen de twee verdiepingen mag ook niets in de weg zitten.
        const eerst = maakVlakvraag([...vraag.rond(plek), ...erbij.vloeren]);
        if (!staatVrij(plaats, eerst, v, u, erbij.stops)) continue;
        for (const vloer of erbij.vloeren) {
          plaats.vloeren.push(vloer);
          vraag.zet(vloer);
        }
        return { id, v, u, stops: erbij.stops, top: erbij.stops[0]!.y + DAK_M };
      }
    }
  }
  return null;
}

/**
 * Zet werkende liften op de plekken uit de bron. Welke verdiepingen een lift aandoet staat daar niet bij: dat zijn de vloeren die
 * er boven elkaar liggen. Past een lift nergens, dan staat hij er niet. Geeft de schachten terug, in het stelsel van het station.
 */
export function* zetLiften(
  plaats: Bouwplaats, vraag: Vlakvraag, omgeving: Omgeving | null, wensen: readonly Liftwens[], naam: Verdiepingsnaam,
) {
  const [schachten, gemist]: [Punt[][], string[]] = [[], []];
  for (const wens of wensen) {
    const gevonden = (yield* zoekPlek(plaats, vraag, wens))
      ?? (omgeving && (yield* zoekMetBordes(plaats, vraag, omgeving, wens)));
    yield;
    if (!gevonden) {
      gemist.push(wens.id);
      continue;
    }
    const metNaam = gevonden.stops.map((stop) => ({ ...stop, naam: naam(stop.y, stop.vloer) }));
    const plan: Liftplan = { ...gevonden, stops: metNaam };
    const eerste = plaats.vloeren.length;
    const { v, u, stops } = plan;
    schachten.push(rechthoek(v - SCHACHT[0] / 2, u - SCHACHT[1] / 2, v + SCHACHT[0] / 2, u + SCHACHT[1] / 2));
    const gat = schachten.at(-1)!.map(([a, b]) => plaats.stelsel.naarWereld(a, b));
    // Alle vloeren op die hoogte krijgen de opening: stroken van de kaart liggen vaak over elkaar heen.
    const punten = [...gat, plaats.stelsel.naarWereld(v, u)];
    const vloeren = stops.flatMap(({ y }) => vraag.opHoogte(punten, y));
    for (const vloer of vloeren) vloer.gaten = [...(vloer.gaten ?? []), gat];
    bouwLift(plaats, plan);
    maakLiftknoppen(plaats, plan);
    plaats.vloeren.slice(eerste).forEach(vraag.zet);
  }
  return { schachten, gemist };
}
