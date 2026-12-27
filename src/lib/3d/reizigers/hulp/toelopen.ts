import type { Omstander, Voortgang } from '../../navigatie';
import type { Plaats, Stand } from '../../wereld/typen';
import { blijfErbuiten, loopRoute } from '../gang/losmaken';
import { kanErlangs, tempoOp, volg, werkHoudingBij, type Loopwereld } from '../gang/lopen';
import { houdAfstand } from '../gang/ruimte';
import { stap, ver } from '../plek/meten';
import type { Reiziger } from '../typen';

/** Is de plek waar iemand heen moet zoveel opgeschoven, dan zoekt die opnieuw; hooguit zo vaak. */
const [OPGESCHOVEN_M, OPNIEUW_S] = [0.8, 0.7];
/** Zo ver voor je blijft iemand staan die iets wil vragen. */
const VOOR_JE_M = 1.35;
const KANTEN = [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, 2.6, -2.6] as const;

export interface Vraagplek {
  /** Zoveel draaien vanaf recht voor je, zoals naast het voorwiel van je fiets. */
  opzij: number;
  ver: number;
}

/** Een vrije plek voor je neus, met het gezicht naar je toe; zo zie je wie je aanspreekt. */
export function plekVoorJe(
  ik: Plaats, kijkt: number, { navigatie }: Pick<Loopwereld, 'navigatie'>,
  { opzij, ver: afstand }: Vraagplek = { opzij: 0, ver: VOOR_JE_M },
): Stand {
  const kansen = KANTEN.map((draai) => {
    const kant = draai + opzij;
    const op = stap({ ...ik, hoek: kijkt + kant }, afstand);
    const plek = navigatie.stap(ik, op.x - ik.x, op.z - ik.z);
    return { ...plek, hoek: kijkt + kant + Math.PI };
  });
  return kansen.find((plek) => ver(plek, ik) > afstand - 0.2 && Math.abs(plek.y - ik.y) < 0.3) ?? kansen[0]!;
}

/** Laat iemand ergens heen lopen, ook als dat doel zelf beweegt. Tijdens het zoeken loopt die gewoon door. */
export function maakToeloper(r: Reiziger, wereld: Loopwereld, speler: Omstander) {
  const { navigatie, drukte } = wereld;
  let doel: Plaats | null = null;
  let [sinds, beurt] = [0, 0];

  function zoek(naar: Plaats) {
    [doel, sinds] = [naar, 0];
    const mijn = ++beurt;
    const van = r.loper.plek;
    if (kanErlangs(van, naar, navigatie)) return volg(r, [van, naar]);
    navigatie.vraagRoute(van, naar, { metKaart: true }).then(
      (route) => void (route && mijn === beurt && volg(r, route)),
      () => {},
    );
  }

  return {
    stop() {
      beurt++;
      doel = null;
      r.fase = 'is er';
      r.loper.vx = r.loper.vz = 0;
    },
    /** Eén beeld verder op weg naar `naar`. */
    ververs(sec: number, naar: Plaats): Voortgang {
      sinds += sec;
      if (!doel || (sinds > OPNIEUW_S && (ver(doel, naar) > OPGESCHOVEN_M || Math.abs(doel.y - naar.y) > 0.5))) zoek(naar);
      const van = r.loper.plek;
      let voortgang: Voortgang = 'onderweg';
      if (r.fase === 'loopt') {
        r.loper.tempo = tempoOp(r, navigatie);
        voortgang = loopRoute(r.loper, sec, wereld);
        if (voortgang === 'vast') doel = null;
      }
      blijfErbuiten(r.loper, van, navigatie);
      houdAfstand(r, drukte, speler, navigatie);
      werkHoudingBij(r, van, sec, wereld);
      return voortgang;
    },
  };
}
