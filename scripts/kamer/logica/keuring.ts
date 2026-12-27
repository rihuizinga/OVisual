import type {
  Boek,
  Computer,
  Draait,
  Ernst,
  Gebeurtenis,
  Hoofdcontrole,
  Priotaak,
  Rommelsoort,
  Soort,
  Wensstand,
  Werksoort,
  Wijziging,
} from '../typen.ts';
import { MAX_BYTES, type Vers } from './vers.ts';

/**
 * Keurt wat uit de database komt. Die inhoud is niet te vertrouwen: klopt één veld niet, dan gaat alles
 * weg en blijft de kamer zoals hij was. Tekst wordt daarna bij het tekenen nog onschadelijk gemaakt.
 */
type Keur = (waarde: unknown) => boolean;

const tekst =
  (max = 600): Keur =>
  (waarde) =>
    typeof waarde === 'string' && waarde.length <= max;
const getal: Keur = (waarde) => typeof waarde === 'number' && Number.isFinite(waarde) && waarde >= -1 && waarde < 1e7;
const vlag: Keur = (waarde) => typeof waarde === 'boolean';
const tijd: Keur = (waarde) =>
  typeof waarde === 'string' && /^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(waarde) && !Number.isNaN(Date.parse(waarde));
const kenmerk: Keur = (waarde) => typeof waarde === 'string' && /^[\w.-]{0,40}$/.test(waarde);
const leegOf =
  (keur: Keur): Keur =>
  (waarde) =>
    waarde === null || keur(waarde);
const rij =
  (keur: Keur, max: number): Keur =>
  (waarde) =>
    Array.isArray(waarde) && waarde.length <= max && waarde.every(keur);
const vast =
  (...delen: Keur[]): Keur =>
  (waarde) =>
    Array.isArray(waarde) && waarde.length === delen.length && delen.every((keur, i) => keur(waarde[i]));
const isObject = (waarde: unknown): waarde is Record<string, unknown> =>
  typeof waarde === 'object' && waarde !== null && !Array.isArray(waarde);
const vorm =
  (moet: Record<string, Keur>, mag: Record<string, Keur> = {}): Keur =>
  (waarde) =>
    isObject(waarde) &&
    Object.entries(moet).every(([naam, keur]) => keur(waarde[naam])) &&
    Object.entries(mag).every(([naam, keur]) => waarde[naam] === undefined || keur(waarde[naam]));
/** Een `Record` dwingt af dat hier nooit een soort vergeten wordt. */
const een =
  <T extends string>(woorden: Record<T, 1>): Keur =>
  (waarde) =>
    typeof waarde === 'string' && Object.hasOwn(woorden, waarde);

const HANDELING = { start: 1, leest: 1, zoekt: 1, schrijft: 1, verwijdert: 1, opdracht: 1, toets: 1, bekijkt: 1, bewaart: 1 } as const;
const REST = { overlegt: 1, vraagt: 1, wacht: 1, klaar: 1, bestand: 1, commit: 1, 'beurt-om': 1 } as const;
const soort = een<Soort>({ ...HANDELING, ...REST });
const ROMMEL: Record<Rommelsoort, 1> = {
  ...{ functie: 1, regel: 1, map: 1, toets: 1, kring: 1, ongebruikt: 1 },
  ...{ type: 1, lint: 1, todo: 1, botsing: 1, dubbel: 1 },
};
const ernst = een<Ernst>({ kritiek: 1, functioneel: 1, 'technische schuld': 1, waarschuwing: 1, mogelijk: 1 });
const uitslag = vorm({ geslaagd: getal, mislukt: getal });

const gebeurtenis = vorm(
  {
    ...{ id: tekst(80), tijd, agent: tekst(80), rol: tekst(60), taak: tekst(), soort, bestanden: rij(tekst(300), 20) },
    ...{ status: een<Gebeurtenis['status']>({ loopt: 1, gelukt: 1, fout: 1, onbekend: 1 }), omschrijving: tekst() },
  },
  { git: kenmerk, toetsuitslag: uitslag },
);
const wijziging = vorm({
  ...{ pad: tekst(300), soort: een<Wijziging['soort']>({ nieuw: 1, gewijzigd: 1, verwijderd: 1 }), tijd, regels: getal, bewaard: vlag },
});
const taak = vorm(
  {
    ...{ id: tekst(80), rol: tekst(60), omschrijving: tekst(), begonnen: tijd, laatsteTeken: tijd, klaar: vlag },
    ...{ samengevoegd: leegOf(vlag), eigenCommits: getal, wijzigingen: rij(wijziging, 2000) },
  },
  { meer: getal },
);
const probleem = vorm(
  {
    ...{ id: tekst(400), soort: een(ROMMEL), ernst, bestand: tekst(300), titel: tekst(), advies: getal, rol: tekst(60) },
    ...{ eerstGezien: tijd },
  },
  { regel: getal, aantal: getal, opgelostOp: tijd, commit: kenmerk },
);
const meting = vorm(
  {
    tijd,
    bijAgents: getal,
    aantallen: (waarde) => isObject(waarde) && Object.entries(waarde).every(([naam, aantal]) => een(ROMMEL)(naam) && getal(aantal)),
  },
  { toetsen: uitslag, versie: kenmerk },
);
const boek = vast(tekst(300), een<Boek['soort']>({ code: 1, toets: 1, stijl: 1, gegevens: 1 }), getal, getal, getal);
const vertelt = tekst(500);

const priotaak = vorm({ id: tekst(80), tekst: tekst(200), stand: een<Priotaak['stand']>({ open: 1, bezig: 1, klaar: 1 }) });
const prio = rij(vorm({ rol: tekst(60), taken: rij(priotaak, 60) }), 60);

const wens = vorm(
  {
    ...{ id: tekst(80), tekst: tekst(200), rollen: rij(tekst(60), 6) },
    stand: een<Wensstand>({ gepland: 1, bezig: 1, getest: 1, samenvoegen: 1, online: 1 }),
  },
  { uitleg: tekst(300) },
);

const maat =
  (max: number, min = 0): Keur =>
  (waarde) =>
    typeof waarde === 'number' && waarde >= min && waarde <= max;
const ruimte = vorm({ gebruikt: maat(1e16), totaal: maat(1e16) });
const werksoort = een<Werksoort>({
  ...({ controles: 1, "schermfoto's maken": 1, 'app bouwen': 1 } as const),
  ...({ 'looproutes doorrekenen': 1, 'stemmen maken': 1, overig: 1 } as const),
});
const computer = vorm(
  { tijd, kernen: maat(1024, 1), belasting: maat(1e5), geheugen: ruimte, schijf: ruimte },
  { rij: maat(1e4), soorten: rij(vorm({ naam: werksoort, deel: maat(2) }), 10), uur: rij(vast(tijd, maat(1e5)), 200), uit: vlag },
);

const vers = vorm(
  {
    ...{ vorm: (waarde) => waarde === 1, gemaakt: tijd, versie: kenmerk, taken: rij(taak, 200), problemen: rij(probleem, 3000) },
    ...{
      adviezen: rij(tekst(), 500),
      laatjes: rij(vorm({ naam: tekst(60), volste: getal, boeken: rij(boek, 2000) }, { meer: getal }), 80),
    },
    verslagen: rij(
      vorm(
        { rol: tekst(60), tijd, doe: vertelt, gelukt: vertelt, lastig: vertelt, nodig: vertelt, straks: vertelt },
        { voor: een({ eigenaar: 1, collega: 1 }) },
      ),
      500,
    ),
    commits: rij(vorm({ hash: kenmerk, tijd, onderwerp: tekst() }), 2000),
    controle: leegOf(vorm({ tijd, versie: kenmerk, typefouten: leegOf(getal), lintfouten: leegOf(getal), toetsen: leegOf(uitslag) })),
    ...{ geschiedenis: rij(meting, 500), gebeurtenissen: rij(gebeurtenis, 1000) },
  },
  {
    prio,
    computer,
    eigen: rij(vorm({ rol: tekst(60), sinds: tijd, laatst: tijd }, { uit: vlag, kaal: vlag }), 60),
    nagekeken: rij(vorm({ tijd, onderwerp: tekst() }), 60),
    ingekort: vlag,
    github: vorm({ versie: kenmerk, tijd, uitslag: een<Hoofdcontrole['uitslag']>({ goed: 1, fout: 1, loopt: 1 }) }),
    tekens: vorm(
      { rollen: rij(vorm({ rol: tekst(60) }, { duw: tijd, draait: een<Draait>({ ja: 1, nee: 1, uit: 1 }) }), 60) },
      { gezien: tijd },
    ),
    overzicht: vorm({ tijd, regels: rij(tekst(400), 60) }),
    wensen: vorm({ tijd, wensen: rij(wens, 60) }),
  },
);

/** Zo ver mag de klok van een ander apparaat voorlopen. */
const SPELING = 5 * 60_000;

/** Geeft het pakketje terug als het klopt, en anders `undefined`. */
export function keur(gegevens: unknown, nu: number): Vers | undefined {
  try {
    if (!vers(gegevens) || JSON.stringify(gegevens).length > MAX_BYTES * 1.2) return undefined;
    const goed = gegevens as Vers;
    return Date.parse(goed.gemaakt) <= nu + SPELING ? goed : undefined;
  } catch {
    return undefined;
  }
}

/** Een meting die een andere computer zelf in de database zette. */
export function keurComputer(gegevens: unknown, nu: number): Computer | undefined {
  try {
    return computer(gegevens) && Date.parse((gegevens as Computer).tijd) <= nu + SPELING ? (gegevens as Computer) : undefined;
  } catch {
    return undefined;
  }
}
