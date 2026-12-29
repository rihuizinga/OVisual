import { maakGemengdToeval } from '@/lib/rekenen/toeval';
import { gidsUiterlijk } from '../../personage/werkkleding';
import { willekeurigUiterlijk } from '../../personage/willekeurig';
import type { Plaats, Stand } from '../../wereld/typen';
import type { Beeld } from '../beeld';
import { stap, ver } from '../plek/meten';
import type { Reiziger } from '../typen';
import { maakMeeloper, type Samen } from './meeloper';
import { drijf, naarHoek, versnel, type Pijl } from './gang';
import { maakSpoor } from './spoor';

/** De plek op de route, zoveel meter voor je; null als er geen route is. */
export type Vooruit = (meters: number) => Plaats | null;
/** Wat de gids en het groepje nu doen: op een vaste plek staan, met jou meelopen, of niets. */
export type Gidsopdracht = { soort: 'staat'; plek: Stand } | { soort: 'mee'; vooruit: Vooruit } | null;

const WIE = 7_603_000;
const [ZAAD_GIDS, ZAAD_GROEP] = [29, 57];
/** Met jou erbij een groepje van zes. */
const LEEFTIJDEN = ['volwassen', 'oud', 'volwassen', 'volwassen'] as const;
/** Onderweg: zoveel meter voor je (of achter je) en opzij. De gids loopt voorop, en midden voor je blijft het vrij. */
const PLEKKEN = [[3.2, 1], [2.3, -1.3], [1, 1.7], [0.2, -1.7], [-1.3, 1.1]] as const;
/** Bij een halte: in een halve kring om de gids, met aan jouw kant een gat voor jou. */
const [KRING, KRING_M] = [[0.85, -0.85, 1.5, -1.5], 2.1] as const;
/** Verder dan dit van een vaste plek zie je de gids toch niet staan. */
const ZIE_M = 90;
/** Op een fiets of in een auto kan niemand je bijhouden. */
const TE_HARD_MS = 9;
const LOOPT_MS = 0.3;
const DICHT_M = 0.9;
/** De plekken draaien rustig met de weg mee: zo ver kijken we vooruit, en zo traag gaat het. */
const [KOERS_M, KOERS_S] = [3, 0.9];
const KOUD = [10, 11, 0, 1, 2];

const naar = (van: Plaats, tot: Plaats) => Math.atan2(tot.x - van.x, van.z - tot.z);

/** De stadsgids en wie er nog meer meeloopt. Waar ze staan en waar de gids over praat, zegt de rondleiding. */
export function maakGids({ nr, ...samen }: Samen & { nr: number }) {
  const { wereld: { navigatie }, speler } = samen;
  const toeval = maakGemengdToeval(ZAAD_GROEP);
  const koud = KOUD.includes(new Date().getMonth());
  const gids = maakMeeloper({ nr, wie: WIE, dienst: 'gids', uiterlijk: gidsUiterlijk(maakGemengdToeval(ZAAD_GIDS)) }, samen);
  const groep = LEEFTIJDEN.map((leeftijd, i) => maakMeeloper({
    nr: nr + 1 + i, wie: WIE + 1 + i, uiterlijk: willekeurigUiterlijk(toeval, { feest: null, koud, leeftijd }),
  }, samen));
  const allen = [gids, ...groep];
  const spoor = maakSpoor();
  let [opdracht, richting, met]: [Gidsopdracht, number | null, Pijl] = [null, null, [0, 0]];
  const hoeHard = () => Math.hypot(speler.vx, speler.vz);

  function kring(plek: Stand): (Stand | null)[] {
    return [plek, ...KRING.map((kant) => {
      const wil = stap({ ...plek, hoek: plek.hoek + kant }, KRING_M);
      const kan = navigatie.stap(plek, wil.x - plek.x, wil.z - plek.z);
      return ver(kan, plek) < DICHT_M ? null : { ...kan, hoek: naar(kan, plek) };
    })];
  }

  /** Een plek voor, naast of achter je, op een weg waar je echt kunt lopen. */
  function onderweg(vooruit: Vooruit, meters: number, opzij: number): Stand {
    const ik = speler.plek;
    const op = (meters > 0 ? vooruit(meters) : spoor.achter(ik, -meters)) ?? ik;
    const midden = navigatie.vloerBij(op) ? op : ik;
    const kant = richting ?? 0;
    const kan = navigatie.stap(midden, Math.cos(kant) * opzij, Math.sin(kant) * opzij);
    return { ...kan, hoek: naar(kan, ik) };
  }

  /** Waar de weg heen gaat. Sta je stil, dan blijven de plekken waar ze zijn. */
  function volgKoers(sec: number) {
    met = versnel(met, opdracht?.soort === 'mee' ? [speler.vx, speler.vz] : [0, 0], sec);
    if (opdracht?.soort !== 'mee') return void (richting = null);
    const punt = opdracht.vooruit(KOERS_M);
    const koers = punt && ver(punt, speler.plek) > 1 ? naar(speler.plek, punt) : hoeHard() > LOOPT_MS ? naarHoek(met) : null;
    if (richting === null) richting = koers;
    else if (koers !== null && hoeHard() > LOOPT_MS) richting = drijf(richting, koers, sec, KOERS_S);
  }

  function doelen(): (Stand | null)[] {
    const { plek: ik } = speler;
    if (!opdracht || !navigatie.vloerBij(ik)) return [];
    if (opdracht.soort === 'staat') return ver(opdracht.plek, ik) > ZIE_M || !navigatie.vloerBij(opdracht.plek) ? [] : kring(opdracht.plek);
    const { vooruit } = opdracht;
    return hoeHard() > TE_HARD_MS ? [] : PLEKKEN.map(([meters, opzij]) => onderweg(vooruit, meters, opzij));
  }

  const aanwezig = (): readonly Reiziger[] => allen.filter(({ r }) => r.aanwezig).map(({ r }) => r);
  return {
    r: gids.r,
    alle: allen.map(({ r }) => r),
    /** De gids en het groepje. */
    aanwezig,
    /** Wie je kunt aanspreken. */
    spreekt: (): readonly Reiziger[] => (gids.r.aanwezig ? [gids.r] : []),
    /** Onderweg gaan ze voor jou opzij, en hoef jij niet om hen heen. */
    omstanders: () => (opdracht?.soort === 'staat' ? aanwezig().map(({ loper }) => loper) : []),
    zet: (nieuw: Gidsopdracht) => void (opdracht = nieuw),
    ververs(sec: number, beeld: Beeld) {
      spoor.volg(speler.plek);
      volgKoers(sec);
      const plekken = doelen();
      allen.forEach((wie, i) => wie.ververs(sec, beeld, plekken[i] ?? null, met));
    },
  };
}

export type Gids = ReturnType<typeof maakGids>;
