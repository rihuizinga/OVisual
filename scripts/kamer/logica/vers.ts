import type {
  Boek,
  Computer,
  Controle,
  Gebeurtenis,
  Hoofdcontrole,
  Laatje,
  Meting,
  Nakijkwerk,
  Overzicht,
  Prio,
  Probleem,
  Stand,
  Taak,
  Tekens,
  Verhuisd,
  Verslag,
  Wensenlijst,
} from '../typen.ts';
import { kortLaatje, kortProblemen, kortTaak, laatsteTaken, laatsteVerslagen } from './inkorten.ts';

/** Eén document in de database mag 256 KiB zijn (262.144 bytes); dit houdt daar een tiende van over. */
export const MAX_BYTES = 235_000;
/** Zo lang mag een stand oud zijn om nog "live" te heten. */
export const LIVE_TOT = 4 * 60_000;
const [MAX_ONTHOUDEN, METINGEN] = [8000, 20];

/** Pad, soort, regels, aantal commits en de plek van de laatste commit in de lijst (-1: geen). */
export type KortBoek = [string, Boek['soort'], number, number, number];
type KortProbleem = Omit<Probleem, 'advies'> & { advies: number };

/** Alleen wat verandert. De pagina zelf bewaart de geschiedenis en voegt dit eraan toe. */
export interface Vers {
  vorm: 1;
  gemaakt: string;
  versie: string;
  taken: Taak[];
  verslagen: Verslag[];
  /** Ontbreekt in pakketjes van voor de prioriteiten. */
  prio?: Prio[];
  overzicht?: Overzicht;
  wensen?: Wensenlijst;
  computer?: Computer;
  eigen?: Verhuisd[];
  nagekeken?: Nakijkwerk[];
  github?: Hoofdcontrole;
  tekens?: Tekens;
  /** Lijsten zijn ingekort; de aantallen niet. */
  ingekort?: boolean;
  problemen: KortProbleem[];
  adviezen: string[];
  laatjes: { naam: string; volste: number; meer?: number; boeken: KortBoek[] }[];
  commits: NonNullable<Boek['commit']>[];
  controle: Controle | null;
  geschiedenis: Meting[];
  gebeurtenissen: Gebeurtenis[];
}

export const bytes = (inhoud: unknown) => new TextEncoder().encode(JSON.stringify(inhoud)).length;

/** Zet elke waarde één keer in een lijst en geeft de plek terug. */
function maakLijst<T>(sleutel: (waarde: T) => string) {
  const plekken = new Map<string, number>();
  const waarden: T[] = [];
  const plek = (waarde: T): number => {
    const naam = sleutel(waarde);
    if (!plekken.has(naam)) plekken.set(naam, waarden.push(waarde) - 1);
    return plekken.get(naam)!;
  };
  return { waarden, plek };
}

/** Hoeveel er meegaat. `boeken`, `bestanden`, `verslagen` en `los` tellen per laatje, taak, rol en soort probleem. */
interface Maat {
  gebeurtenissen: number;
  opgelost: number;
  verslagen: number;
  bestanden: number;
  boeken: number;
  los: number;
}
const ALLES = 100_000;
const RUIM: Maat = { gebeurtenissen: 150, opgelost: 40, verslagen: 4, bestanden: 60, boeken: 2000, los: ALLES };
/**
 * Wat er weg mag, in deze volgorde en telkens tot deze ondergrens: eerst wat af is, dan lange bestandslijsten, dan
 * ouder nieuws. Pas als het echt niet anders kan, worden problemen gebundeld; de aantallen blijven altijd kloppen.
 */
const INKORTEN: [keyof Maat, number][] = [
  ['opgelost', 5],
  ['boeken', 15],
  ['bestanden', 15],
  ['verslagen', 2],
  ['gebeurtenissen', 60],
  ['boeken', 5],
  ['bestanden', 3],
  ['opgelost', 0],
  ['verslagen', 1],
  ['los', 10],
  ['gebeurtenissen', 20],
  ['los', 3],
  ['boeken', 0],
  ['bestanden', 0],
  ['los', 0],
  ['gebeurtenissen', 10],
];

/** De pagina keurt meer dan 200 taken af. */
const MAX_TAKEN = 190;
const nieuwsteTaken = (taken: Taak[]) =>
  taken.length <= MAX_TAKEN ? taken : taken.toSorted((a, b) => a.laatsteTeken.localeCompare(b.laatsteTeken)).slice(-MAX_TAKEN);

/** Staat er ergens een lijst die korter is dan in het echt? Oud nieuws telt niet: dat kent de pagina meestal al. */
const kortIn = ({ taken, laatjes, problemen }: Stand, { bestanden, boeken, los }: Pick<Maat, 'bestanden' | 'boeken' | 'los'>): boolean =>
  laatjes.some((laatje) => laatje.boeken.length > boeken) ||
  (bestanden < RUIM.bestanden &&
    taken.some(({ klaar, samengevoegd, wijzigingen: w }) => !klaar && !samengevoegd && w.length > bestanden)) ||
  kortProblemen(problemen, 0, los).some(({ id }) => id.startsWith('bundel:'));

function pak(stand: Stand, { gebeurtenissen, opgelost, verslagen, bestanden, boeken, los }: Maat): Vers {
  const advies = maakLijst<string>((tekst) => tekst);
  const commit = maakLijst<NonNullable<Boek['commit']>>(({ hash }) => hash);
  return {
    vorm: 1,
    gemaakt: stand.gemaakt,
    versie: stand.versie,
    taken: nieuwsteTaken(stand.taken).map((taak) => kortTaak(taak, bestanden)),
    verslagen: laatsteVerslagen(stand.verslagen, verslagen),
    prio: stand.prio,
    ...(stand.overzicht && { overzicht: stand.overzicht }),
    ...(stand.wensen && { wensen: stand.wensen }),
    ...(stand.nagekeken && { nagekeken: stand.nagekeken }),
    ...(stand.github && { github: stand.github }),
    ...(stand.tekens && { tekens: stand.tekens }),
    ...(stand.computer && { computer: stand.computer }),
    ...(stand.eigen && { eigen: stand.eigen }),
    ...(kortIn(stand, { bestanden, boeken, los }) && { ingekort: true }),
    problemen: kortProblemen(stand.problemen, opgelost, los).map((p) => ({ ...p, advies: advies.plek(p.advies) })),
    adviezen: advies.waarden,
    laatjes: stand.laatjes
      .map((laatje) => kortLaatje(laatje, boeken))
      .map(({ naam, volste, meer, boeken: over }) => ({
        ...{ naam, volste, ...(meer && { meer }) },
        boeken: over.map((b): KortBoek => [b.pad, b.soort, b.regels, b.commits, b.commit ? commit.plek(b.commit) : -1]),
      })),
    commits: commit.waarden,
    controle: stand.controle,
    geschiedenis: stand.geschiedenis.slice(-METINGEN),
    gebeurtenissen: stand.gebeurtenissen.slice(-gebeurtenissen),
  };
}

/** De grootste waarde waarbij het nog past. Zo gaat er nooit meer weg dan nodig is. */
function ruimste(laag: number, hoog: number, past: (waarde: number) => boolean): number {
  while (hoog - laag > 1) {
    const midden = Math.floor((laag + hoog) / 2);
    if (past(midden)) laag = midden;
    else hoog = midden;
  }
  return laag;
}

/**
 * Maakt van een al opgeschoonde stand het kleine pakketje. Dit mislukt nooit, want dan staat de hele kamer stil.
 * Wie er werkt, het nieuwste verslag van iedereen, wensen, prioriteiten en computers gaan altijd mee.
 */
export function maakVers(stand: Stand, max = MAX_BYTES): Vers {
  const past = (maat: Maat) => bytes(pak(stand, maat)) <= max;
  let maat = RUIM;
  if (past(maat)) return pak(stand, maat);
  for (const [wat, minst] of INKORTEN) {
    const krap = { ...maat, [wat]: minst };
    if (past(krap)) return pak(stand, { ...maat, [wat]: ruimste(minst, maat[wat], (waarde) => past({ ...maat, [wat]: waarde })) });
    maat = krap;
  }
  return pak({ ...stand, taken: laatsteTaken(stand.taken), geschiedenis: stand.geschiedenis.slice(-1), laatjes: [] }, maat);
}

function maakLaatjes(oud: Laatje[], { laatjes, commits }: Vers): Laatje[] {
  const bekend = new Map(oud.flatMap(({ boeken }) => boeken.map((boek) => [boek.pad, boek] as const)));
  return laatjes.map(({ naam, volste, meer, boeken }) => ({
    ...{ naam, volste, meer },
    uitleg: oud.find((laatje) => laatje.naam === naam)?.uitleg ?? '',
    boeken: boeken.map(([pad, soort, regels, aantal, plek]): Boek => {
      const { importeert, gebruiktDoor, toets } = bekend.get(pad) ?? { importeert: null, gebruiktDoor: null };
      return { pad, soort, regels, commits: aantal, commit: commits[plek], importeert, gebruiktDoor, toets };
    }),
  }));
}

/** Nieuwer wint per sleutel; niets komt dubbel. */
function bijElkaar<T>(oud: T[], nieuw: T[], sleutel: (deel: T) => string, tijd: (deel: T) => string): T[] {
  const alles = new Map([...oud, ...nieuw].map((deel) => [sleutel(deel), deel]));
  return [...alles.values()].sort((a, b) => tijd(a).localeCompare(tijd(b)));
}
const opTijd = ({ tijd }: { tijd: string }) => tijd;

/** Voegt nieuws toe aan wat de pagina al wist. Is het niet nieuwer, dan blijft alles zoals het was. */
export function voegSamen(oud: Stand, vers: Vers): Stand {
  if (Date.parse(vers.gemaakt) <= Date.parse(oud.gemaakt)) return oud;
  const problemen = vers.problemen.map((p): Probleem => ({ ...p, advies: vers.adviezen[p.advies] ?? '' }));
  return {
    ...oud,
    gemaakt: vers.gemaakt,
    versie: vers.versie,
    taken: vers.taken,
    controle: vers.controle,
    prio: vers.prio ?? oud.prio,
    overzicht: vers.overzicht ?? oud.overzicht,
    wensen: vers.wensen ?? oud.wensen,
    computer: vers.computer ?? oud.computer,
    eigen: vers.eigen ?? oud.eigen,
    nagekeken: vers.nagekeken ?? oud.nagekeken,
    // Geen uitslag is ook nieuws: een oude mag niet blijven staan.
    github: vers.github,
    tekens: vers.tekens ?? oud.tekens,
    ingekort: vers.ingekort,
    laatjes: vers.laatjes.length ? maakLaatjes(oud.laatjes, vers) : oud.laatjes,
    // Wat open staat, bepaalt de nieuwe meting. Wat eerder is opgelost, blijft voor het terugkijken.
    problemen: bijElkaar(
      oud.problemen.filter(({ opgelostOp }) => opgelostOp),
      problemen,
      ({ id, eerstGezien }) => `${id}|${eerstGezien}`,
      ({ eerstGezien }) => eerstGezien,
    ),
    verslagen: bijElkaar(oud.verslagen, vers.verslagen, ({ rol, tijd, doe }) => `${rol}|${tijd}|${doe}`, opTijd),
    geschiedenis: bijElkaar(oud.geschiedenis, vers.geschiedenis, ({ tijd, versie }) => `${tijd}|${versie}`, opTijd),
    gebeurtenissen: bijElkaar(oud.gebeurtenissen, vers.gebeurtenissen, ({ id }) => id, opTijd).slice(-MAX_ONTHOUDEN),
  };
}
