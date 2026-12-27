import { kiesPassend, type LosseZin, type Omgeving, type Uitwisseling } from '@/lib/gesprek';
import type { Toeval } from '@/lib/rekenen/toeval';
import type { Plaats } from '../../wereld/typen';
import { isSamen } from '../gang/gezelschap';
import type { Reiziger } from '../typen';
import type { Wolkjes } from './wolkje';

export interface Babbeltekst {
  uitwisselingen: readonly Uitwisseling[];
  losseZinnen: readonly LosseZin[];
}

/** Zo dichtbij kun je iemand verstaan; loop je verder weg, dan houdt het op. */
const [HOOR_M, WEG_M, VERDIEPING_M] = [6.5, 9, 1.5];
const [EERST_S, STILTE_S, EXTRA_S] = [5, 9, 12];
const TUSSEN_S = 0.4;
/** Meestal hoor je twee mensen met elkaar, soms iemand in zichzelf. */
const ALLEEN = 0.3;
const ONTHOUD = 25;

const ver = (a: Plaats, b: Plaats) => (Math.abs(a.y - b.y) > VERDIEPING_M ? Infinity : Math.hypot(a.x - b.x, a.z - b.z));

/** Flarden van gesprekken van mensen vlak bij je, een voor een. */
export function maakBabbels(wolkjes: Wolkjes, toeval: Toeval) {
  let bezig: { praters: readonly Reiziger[]; regels: string[] } | null = null;
  let nog = EERST_S;
  const gehad: (Uitwisseling | LosseZin)[] = [];

  function stop() {
    bezig = null;
    nog = STILTE_S + toeval() * EXTRA_S;
  }

  function kies(mensen: readonly Reiziger[], ik: Plaats, tekst: Babbeltekst, nu: (r: Reiziger) => Omgeving) {
    const bij = mensen.filter((r) => r.fase === 'is er' && ver(r.houding, ik) < HOOR_M)
      .sort((a, b) => ver(a.houding, ik) - ver(b.houding, ik));
    const samen = bij.find(({ gezelschap }) => gezelschap && isSamen(gezelschap));
    const alleen = bij.find(({ gezelschap, stap, uiterlijk }) =>
      !gezelschap && stap?.rij === undefined && uiterlijk.lijf.leeftijd !== 'kind');
    if (samen?.gezelschap && (!alleen || toeval() > ALLEEN)) {
      const deel = kiesPassend(tekst.uitwisselingen, nu(samen), gehad as Uitwisseling[], toeval);
      if (deel) return { deel, praters: samen.gezelschap.leden.slice(0, 2), regels: [...deel.regels] };
    }
    const deel = alleen && kiesPassend(tekst.losseZinnen, nu(alleen), gehad as LosseZin[], toeval);
    return deel ? { deel, praters: [alleen], regels: [deel.tekst] } : null;
  }

  function zegVolgende() {
    const { praters, regels } = bezig!;
    const tekst = regels.shift();
    if (!tekst) return stop();
    const [spreker, ander = spreker] = praters as [Reiziger, Reiziger?];
    nog = wolkjes.zeg(spreker, tekst, false) + TUSSEN_S;
    const { gezelschap } = spreker;
    if (gezelschap) Object.assign(gezelschap, { spreker: gezelschap.leden.indexOf(spreker), beurt: nog });
    bezig!.praters = [ander, spreker];
  }

  return {
    stop,
    /** Er loopt een gesprekje, ook in de stilte tussen twee zinnen. */
    bezig: () => bezig !== null,
    ververs(sec: number, mensen: readonly Reiziger[], ik: Plaats, tekst: Babbeltekst, nu: (r: Reiziger) => Omgeving) {
      if (bezig?.praters.some((r) => !r.aanwezig || r.fase !== 'is er' || ver(r.houding, ik) > WEG_M)) {
        if (!wolkjes.voorJou()) wolkjes.stil();
        return stop();
      }
      nog -= sec;
      if (nog > 0) return;
      if (bezig) return zegVolgende();
      const keuze = kies(mensen, ik, tekst, nu);
      if (!keuze) return void (nog = 2);
      gehad.push(keuze.deel);
      if (gehad.length > ONTHOUD) gehad.shift();
      bezig = keuze;
      zegVolgende();
    },
  };
}
