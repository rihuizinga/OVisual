import type { Boek, Controle, Gebeurtenis, Laatje, Meting, Overzicht, Prio, Probleem, Stand, Taak, Verslag } from '../typen.ts';

/** Meer past er niet in één document van de database; dit houdt ruimte over. */
export const MAX_BYTES = 200_000;
/** Zo lang mag een stand oud zijn om nog "live" te heten. */
export const LIVE_TOT = 4 * 60_000;
const [MAX_GEBEURTENISSEN, MAX_ONTHOUDEN, OPGELOST, METINGEN, PER_ROL] = [150, 8000, 40, 20, 4];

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
  problemen: KortProbleem[];
  adviezen: string[];
  laatjes: { naam: string; volste: number; boeken: KortBoek[] }[];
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

function kiesProblemen(problemen: Probleem[], opgelost: number): Probleem[] {
  const klaar = problemen.filter(({ opgelostOp }) => opgelostOp).sort((a, b) => a.opgelostOp!.localeCompare(b.opgelostOp!));
  return [...problemen.filter(({ opgelostOp }) => !opgelostOp), ...klaar.slice(Math.max(0, klaar.length - opgelost))];
}

const laatsteVerslagen = (verslagen: Verslag[], aantal: number) =>
  [...Map.groupBy(verslagen, ({ rol }) => rol).values()].flatMap((eigen) => eigen.slice(-aantal));

/** Maakt van een al opgeschoonde stand het kleine pakketje. Past het niet, dan gaat oude informatie er het eerst uit. */
export function maakVers(stand: Stand, max = MAX_BYTES): Vers {
  const advies = maakLijst<string>((tekst) => tekst);
  const commit = maakLijst<NonNullable<Boek['commit']>>(({ hash }) => hash);
  const maak = (gebeurtenissen: number, opgelost: number, verslagen: number): Vers => ({
    vorm: 1,
    gemaakt: stand.gemaakt,
    versie: stand.versie,
    taken: stand.taken,
    verslagen: laatsteVerslagen(stand.verslagen, verslagen),
    prio: stand.prio,
    ...(stand.overzicht && { overzicht: stand.overzicht }),
    problemen: kiesProblemen(stand.problemen, opgelost).map((p) => ({ ...p, advies: advies.plek(p.advies) })),
    adviezen: advies.waarden,
    laatjes: stand.laatjes.map(({ naam, volste, boeken }) => ({
      naam,
      volste,
      boeken: boeken.map((b): KortBoek => [b.pad, b.soort, b.regels, b.commits, b.commit ? commit.plek(b.commit) : -1]),
    })),
    commits: commit.waarden,
    controle: stand.controle,
    geschiedenis: stand.geschiedenis.slice(-METINGEN),
    gebeurtenissen: stand.gebeurtenissen.slice(-gebeurtenissen),
  });
  const pogingen = [[MAX_GEBEURTENISSEN, OPGELOST, PER_ROL] as const, [80, 10, 2] as const, [40, 0, 1] as const];
  const vers = pogingen.map((poging) => maak(...poging)).find((poging) => bytes(poging) <= max);
  if (!vers) throw new Error(`De stand past niet in ${max} bytes, ook niet zonder oude informatie.`);
  return vers;
}

function maakLaatjes(oud: Laatje[], { laatjes, commits }: Vers): Laatje[] {
  const bekend = new Map(oud.flatMap(({ boeken }) => boeken.map((boek) => [boek.pad, boek] as const)));
  return laatjes.map(({ naam, volste, boeken }) => ({
    naam,
    volste,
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
    laatjes: maakLaatjes(oud.laatjes, vers),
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
