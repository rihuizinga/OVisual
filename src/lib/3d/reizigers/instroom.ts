import type { Toeval } from '@/lib/rekenen/toeval';
import type { RustigeNavigatie } from '../navigatie';
import type { Plaats, Stand } from '../wereld/typen';
import type { Kleerkast } from './kleerkast';
import type { Plekken } from './plek/plekken';
import type { Stappenkiezer } from './plannen';
import { looptempo } from '../personage/beweging/aard';
import { wordReiziger } from './reiziger';
import type { Doen, Gezelschap, Reisdoel, Reiziger } from './typen';
import type { Zicht } from './plek/zicht';

/** Zoveel van de mensen vertrekken, komen aan, of zijn er even. Ben jij boven, dan is het daar levendiger. */
const VERDELING = { perron: [0.55, 0.8], hal: [0.32, 0.5] } as const;
const [MET_KIND, MET_VRIENDEN] = [0.07, 0.2];

/** Zoveel van de nieuwe mensen staan al ergens, om de hoek; de rest loopt binnen. */
const AL_BEZIG = 0.5;
const RUIM_VANAF = 0.12;
/** Ben je bij de gemeente, dan gaat zoveel van de nieuwe mensen daarheen; en zoveel zitten er al als je aankomt. */
const [NAAR_GEMEENTE, ZIT_ER_AL] = [0.6, 3];
const NIEUW_SEC = [0.5, 3] as const;

interface Opzet {
  reizigers: readonly Reiziger[];
  plekken: Plekken;
  navigatie: RustigeNavigatie;
  zicht: Zicht;
  toeval: Toeval;
  kleerkast: Kleerkast;
  sporen: () => readonly string[];
  /** Komen aankomende reizigers uit echte treinen? Dan verschijnen ze niet zomaar op het perron. */
  metTreinen: boolean;
  /** Niemand loopt: wie vertrekt, wacht meteen op zijn perron. */
  rustig: boolean;
  /** Is de speler beneden bij de treinen? */
  opPerron: () => boolean;
  kies: Stappenkiezer;
  /** De hal van de gemeente: kan er iemand bij, en is die er net? */
  gemeente: { trekt: () => boolean; isNet: () => boolean };
  /** Iemand ziet er vanaf nu anders uit. */
  bijNieuw: (r: Reiziger) => void;
}

function kiesDoel({ toeval, opPerron, gemeente }: Pick<Opzet, 'toeval' | 'opPerron' | 'gemeente'>): Reisdoel {
  if (gemeente.trekt() && toeval() < NAAR_GEMEENTE) return 'gemeente';
  const [worp, [vertrekt, komtAan]] = [toeval(), VERDELING[opPerron() ? 'perron' : 'hal']];
  if (worp < vertrekt) return 'vertrekt';
  return worp < komtAan ? 'komt aan' : 'is er even';
}

/** Wie al bezig is, heeft het begin van zijn plan achter de rug. */
function alOnderweg(plan: readonly Doen[], reisdoel: Reisdoel, { toeval, opPerron, rustig }: Opzet): Doen[] {
  const klaar = Math.floor(toeval() * (reisdoel === 'gemeente' ? 2 : opPerron() ? 4 : 2.5));
  const nog = plan.slice(Math.min(klaar, plan.length - 1));
  if (rustig && reisdoel === 'vertrekt') return nog.slice(-1);
  return nog[0] === 'naar buiten' ? [toeval() < 0.3 ? 'perron' : 'staan', ...nog] : nog;
}

/** Wie er met iemand meekomt; meestal niemand. */
function kiesMee(ruimte: number, toeval: Toeval): ('kind' | 'vriend')[] {
  const worp = toeval();
  if (worp < MET_KIND && ruimte > 0) return ['kind'];
  if (worp > MET_KIND + MET_VRIENDEN) return [];
  const aantal = toeval() < 0.65 ? 1 : 1 + Math.ceil(toeval() * 2);
  return Array.from({ length: Math.max(0, Math.min(ruimte, aantal)) }, () => 'vriend');
}

/** Een plekje bij de eerste waar nog niemand van het groepje staat, het liefst achter hem. */
function plekNaast(plek: Stand, al: readonly Reiziger[], navigatie: RustigeNavigatie): Stand {
  let [beste, meest]: [Plaats, number] = [plek, -1];
  for (const draai of [0, 0.9, -0.9, 1.8, -1.8, 2.7]) {
    const kans = navigatie.stap(plek, -Math.sin(plek.hoek + draai) * 0.75, Math.cos(plek.hoek + draai) * 0.75);
    const ruim = Math.min(...al.map(({ loper }) => Math.hypot(loper.plek.x - kans.x, loper.plek.z - kans.z)));
    if (ruim > meest + 0.05) [beste, meest] = [kans, ruim];
  }
  return { ...beste, hoek: plek.hoek };
}

/** Iemand die al in de trein zat, hoort vanaf nu bij het station. Null als er geen plaats is. */
const maakOvername = ({ reizigers, kleerkast, toeval, bijNieuw }: Opzet) =>
  ({ wie, uiterlijk }: Pick<Reiziger, 'wie' | 'uiterlijk'>, plek: Stand, spoor: string): Reiziger | null => {
    const r = reizigers.find(({ aanwezig }) => !aanwezig);
    if (!r) return null;
    wordReiziger(r, plek, { reisdoel: 'komt aan', spoor, metAnderen: false }, kleerkast, toeval);
    kleerkast.geefTerug(r.uiterlijk);
    const tempo = looptempo(uiterlijk);
    Object.assign(r, { wie, uiterlijk, haast: false, tempo, metLift: uiterlijk.accessoires.stok });
    Object.assign(r.loper, { tempo });
    bijNieuw(r);
    return r;
  };

/** Meteen op de stoel zelf: ver weg is iemand pas een paar beelden later aan de beurt. */
function zetOpStoel(r: Reiziger, { x, z }: { x: number; z: number }) {
  r.zit = 1;
  Object.assign(r.houding, { x, z, zit: true });
}

/** Brengt mensen het station in: vanaf de straat, of vanaf een perron waar net een trein was. Nooit voor je neus. */
export function maakInstroom(opzet: Opzet) {
  const { reizigers, plekken, navigatie, zicht, toeval, kleerkast, sporen, kies, bijNieuw, metTreinen, gemeente } = opzet;
  const nieuwDoel = () => kiesDoel(opzet);
  /** Zet iemand met zijn gezelschap neer. */
  function zetNeer(plek: Stand, reisdoel: Reisdoel, spoor: string, ruimte: number): Reiziger | null {
    const vrij = reizigers.filter(({ aanwezig }) => !aanwezig);
    // Naar de gemeente ga je alleen: voor een balie staan maar twee stoelen.
    const mee = reisdoel === 'gemeente' ? [] : kiesMee(Math.min(ruimte, vrij.length) - 1, toeval);
    const leden = vrij.slice(0, mee.length + 1);
    leden.forEach((r, i) => {
      const bij = i === 0 ? plek : plekNaast(plek, leden.slice(0, i), navigatie);
      wordReiziger(r, bij, { reisdoel, spoor, mee: mee[i - 1], metAnderen: mee.length > 0 && i === 0 }, kleerkast, toeval);
      bijNieuw(r);
    });
    const [eerste] = leden;
    if (!eerste) return null;
    const gezelschap: Gezelschap | null = leden.length > 1 ? { leden, spreker: 0, beurt: 0 } : null;
    for (const lid of leden) lid.gezelschap = gezelschap;
    return eerste;
  }

  function kiesBegin(reisdoel: Reisdoel, spoor: string, nr: number): Stand | null {
    if (reisdoel !== 'komt aan') return plekken.buiten(zicht);
    if (metTreinen) return null;
    const perron = plekken.perronVan(spoor);
    const plek = perron && plekken.staan(nr, perron, spoor);
    plekken.laatLos(nr);
    return plek && !zicht(plek) ? plek : null;
  }

  /** Zet iemand neer die al ergens mee bezig is, op een plek die de speler niet ziet. */
  function zetBezig(ruimte: number, ziet: Zicht = zicht, reisdoel = nieuwDoel()) {
    const nieuw = reizigers.find(({ aanwezig }) => !aanwezig);
    if (!nieuw) return;
    const spoor = plekken.spoor(sporen());
    // Eerst een plek zoeken voor iemand die er nog niet is; pas dan komt die er.
    wordReiziger(nieuw, { x: 0, y: 0, z: 0, hoek: 0 }, { reisdoel, spoor, metAnderen: false }, kleerkast, toeval);
    nieuw.plan = alOnderweg(nieuw.plan, reisdoel, opzet);
    const [stap, plan] = [kies(nieuw), nieuw.plan];
    nieuw.aanwezig = false;
    kleerkast.geefTerug(nieuw.uiterlijk);
    if (!stap || ziet(stap.doel)) return plekken.laatLos(nieuw.nr);
    const eerste = zetNeer(stap.doel, reisdoel, spoor, ruimte)!;
    const nog = Math.max(1.5, stap.duur * toeval() * (reisdoel === 'vertrekt' ? 1 : 0.3));
    Object.assign(eerste, { stap, plan, fase: 'is er', nog });
    if (stap.zitje) zetOpStoel(eerste, stap.zitje);
  }

  return {
    zetNeer,
    /** Laat buiten beeld iemand binnenkomen; lukt dat nu niet, dan later. */
    brengBinnen(ruimte: number) {
      const nieuw = reizigers.find(({ aanwezig }) => !aanwezig);
      if (!nieuw) return;
      const [reisdoel, spoor] = [nieuwDoel(), plekken.spoor(sporen())];
      const plek = kiesBegin(reisdoel, spoor, nieuw.nr);
      if (plek) zetNeer(plek, reisdoel, spoor, ruimte);
    },
    zetBezig,
    gemeente,
    neemOver: maakOvername(opzet),
    /** Bij het begin is iedereen al ergens mee bezig: de een wacht, de ander gaat zo lopen. */
    vul(aantal: number) {
      const er = () => reizigers.filter(({ aanwezig }) => aanwezig).length;
      for (let poging = 0; poging < aantal * 2 && er() < aantal; poging++) zetBezig(aantal - er(), () => false);
    },
  };
}

type Leven = { ruimVerWeg: (mensen: readonly Reiziger[]) => void };

/** Houdt het aantal mensen op peil, een voor een. */
export function maakAanvulling(instroom: ReturnType<typeof maakInstroom>, leven: Leven, toeval: Toeval, rustig: boolean) {
  let nog = 0;
  return (sec: number, er: readonly Reiziger[], tel: () => number) => {
    // Kom je bij de gemeente, dan zitten er al mensen: de stoelen verschijnen op hetzelfde moment.
    if (instroom.gemeente.isNet()) for (let i = 0; i < ZIT_ER_AL; i++) instroom.zetBezig(1, () => false, 'gemeente');
    nog -= sec;
    if (nog > 0) return;
    nog = NIEUW_SEC[0] + toeval() * NIEUW_SEC[1];
    const over = tel() - er.length;
    // Alleen plaatsmaken als het verder vol is, anders loopt het station leeg.
    if (over < tel() * RUIM_VANAF) leven.ruimVerWeg(er);
    if (over <= 0) return;
    // Bij weinig beweging loopt niemand binnen.
    if (rustig || toeval() < AL_BEZIG) instroom.zetBezig(over);
    else instroom.brengBinnen(over);
  };
}
