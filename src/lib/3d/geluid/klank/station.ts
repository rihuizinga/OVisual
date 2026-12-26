import {
  band, laagdoor, maakGolf, maakLus, maakToeval, opPiek, opSterkte, rozeRuis, sinus, witteRuis, zacht, zonderGedreun, type Golf,
} from './dsp';

/** Brommende motor met het tikken van de treden in de kam. */
export function roltrap(rate: number): Golf {
  const toeval = maakToeval(12);
  const [roze, wit] = [rozeRuis(toeval), witteRuis(toeval)];
  const [slijpen, tik] = [band(620, rate, 0.8), band(1250, rate, 3)];
  return opSterkte(zonderGedreun(maakLus(maakGolf(5, rate, (t) => {
    const brom = sinus(50, t) * 0.12 + sinus(100, t) * 0.2 + sinus(150, t, 1) * 0.09 + sinus(300, t, 2) * 0.03;
    const trede = (t * 1.6) % 1 / 1.6;
    return brom * (0.9 + 0.1 * sinus(0.8, t)) + slijpen(roze()) * 0.7 + tik(wit()) * Math.exp(-trede / 0.02) * 0.35;
  }), rate, 0.25), rate), 0.09);
}

/** De hijsmotor van een lift, door de schacht heen. */
export function liftmotor(rate: number): Golf {
  const roze = rozeRuis(maakToeval(21));
  const dof = laagdoor(500, rate);
  return opSterkte(zonderGedreun(maakLus(maakGolf(4, rate, (t) => {
    const zweef = 1 + 0.25 * sinus(1.5, t);
    return (sinus(75, t) * 0.3 + sinus(150, t) * 0.2 + sinus(225, t) * 0.08 + sinus(450, t) * 0.03) * zweef + dof(roze()) * 0.7;
  }), rate, 0.25), rate), 0.09);
}

export function ventilatie(rate: number): Golf {
  const roze = rozeRuis(maakToeval(33));
  const [lucht, rooster] = [laagdoor(420, rate), band(850, rate, 0.7)];
  return opSterkte(zonderGedreun(maakLus(maakGolf(7, rate, (t) => {
    const ruis = roze();
    return (lucht(ruis) + rooster(ruis) * 0.25) * (0.92 + 0.08 * sinus(0.3, t)) + sinus(118, t) * 0.012;
  }), rate, 0.6), rate), 0.08);
}

interface Toon {
  hz: number;
  begin: number;
  sterkte?: number;
  uit: number;
}

/** Ronde, belachtige tonen na elkaar. */
function klokjes(rate: number, sec: number, tonen: readonly Toon[]): Golf {
  return maakGolf(sec, rate, (t) => tonen.reduce((som, { hz, begin, uit, sterkte = 1 }) => {
    const u = t - begin;
    if (u < 0) return som;
    const kleur = sinus(hz, u) + 0.28 * sinus(hz * 2, u) * Math.exp(-u / (uit * 0.5))
      + 0.1 * sinus(hz * 3.01, u) * Math.exp(-u / (uit * 0.25));
    return som + kleur * sterkte * zacht(0, 0.012, u) * Math.exp(-u / uit);
  }, 0) * zacht(sec, sec - 0.15, t));
}

/** Eigen gong van twee tonen: een kwart omlaag. Bewust anders dan die van NS. */
export function stationsgong(rate: number): Golf {
  return opPiek(klokjes(rate, 1.8, [{ hz: 587.33, begin: 0, uit: 0.5 }, { hz: 440, begin: 0.42, uit: 0.6 }]), rate, 0.4);
}

/** Eigen gong van drie zachte tonen voor in de trein. */
export function treingong(rate: number): Golf {
  return opPiek(klokjes(rate, 1.6, [
    { hz: 392, begin: 0, uit: 0.3 }, { hz: 523.25, begin: 0.22, uit: 0.3 }, { hz: 440, begin: 0.44, uit: 0.5 },
  ]), rate, 0.35);
}

export function liftbel(rate: number): Golf {
  return opPiek(klokjes(rate, 1.1, [{ hz: 830.6, begin: 0, uit: 0.32 }]), rate, 0.4);
}

/** Kort piepje als een kaart is gelezen; eigen klank. */
export function kaartpiep(rate: number): Golf {
  return opPiek(maakGolf(0.16, rate, (t) =>
    (sinus(1180, t) + 0.15 * sinus(2360, t)) * zacht(0, 0.006, t) * zacht(0.16, 0.11, t)), rate, 0.35);
}

/** Twee tonen omhoog: je bent ingecheckt. Een eigen wijsje, bewust anders dan bij NS. */
export function incheck(rate: number): Golf {
  return opPiek(klokjes(rate, 0.42, [{ hz: 784, begin: 0, uit: 0.09 }, { hz: 1174.7, begin: 0.11, uit: 0.13 }]), rate, 0.36);
}

/** Dezelfde tonen omlaag, met een staartje: je reis is klaar. */
export function uitcheck(rate: number): Golf {
  return opPiek(klokjes(rate, 0.6, [
    { hz: 1174.7, begin: 0, uit: 0.08 }, { hz: 784, begin: 0.11, uit: 0.09 }, { hz: 587.3, begin: 0.22, uit: 0.18 },
  ]), rate, 0.36);
}

/** Twee keer laag en schor: dit ging niet goed. Ook zonder te kijken meteen anders. */
export function geweigerd(rate: number): Golf {
  return opPiek(maakGolf(0.5, rate, (t) => [0, 0.23].reduce((som, begin) => {
    const u = t - begin;
    if (u < 0 || u > 0.17) return som;
    const schor = sinus(196, u) + 0.5 * sinus(392, u) + 0.35 * sinus(588, u) + 0.2 * sinus(980, u);
    return som + schor * zacht(0, 0.008, u) * zacht(0.17, 0.13, u);
  }, 0)), rate, 0.36);
}

/** Zo lang duurt het alarm van een poortje. */
export const ALARM_S = 3;
/** Om en om twee tonen, met rust ertussen. Schel genoeg om op te kijken; de scherpste boventonen laten we weg. */
export function poortalarm(rate: number): Golf {
  const [slag, toon] = [0.25, 0.2];
  return opPiek(maakGolf(ALARM_S, rate, (t) => {
    const nr = Math.floor(t / slag);
    const [u, hz] = [t - nr * slag, nr % 2 ? 988 : 1319];
    if (u > toon) return 0;
    const klank = sinus(hz, u) + 0.32 * sinus(hz * 2, u) + 0.22 * sinus(hz * 3, u);
    return klank * zacht(0, 0.012, u) * zacht(toon, toon - 0.04, u);
  }), rate, 0.4);
}

/** De deurtjes van een poortje: lucht, beweging en een doffe stop. */
export function poortje(rate: number, zaad = 0): Golf {
  const toeval = maakToeval(44 + zaad * 17);
  const ruis = witteRuis(toeval);
  const [zoef, plof] = [band(780, rate, 0.9), band(230, rate, 1.5)];
  return opPiek(maakGolf(0.55, rate, (t) => {
    const u = t - 0.36;
    return zoef(ruis()) * zacht(0, 0.1, t) * zacht(0.4, 0.28, t) * 0.5 + (u > 0 ? plof(ruis()) * Math.exp(-u / 0.03) * 2.6 : 0);
  }), rate, 0.4);
}
