import { AANLIGGEN, Bouwsel } from '../vorm/bouwsel';
import { LIJF, ROMP } from '../vorm/lijf';
import { BOT, RUGZAKPLEK, weegRomp, type Weger } from '../vorm/skelet';
import { DEEL, STOF } from '../vorm/stof';
import { streng } from '../vorm/streng';
import { glij, meng, smelt, tast, type V3, type Veld } from '../vorm/veld';
import { opStof, zuil } from './snit';
import { blok } from './spullen';

const OVER_JAS: Veld = smelt(
  0.04,
  (x, y, z) => ROMP(x, y, z) - 0.031,
  zuil(() => [0.172, 0.123], 1.24),
);

/** Band over de schouder, strak langs borst en rug. */
function schouderband(bouw: Bouwsel, x: number, voor: number, achter: number, deel: number, dwars = 0) {
  const lijn = (u: number, v: number): V3 => {
    const breed = (u - 0.5) * 0.042;
    // Van onder aan de voorkant over de schouder naar de rug.
    const y = v < 0.5 ? voor + (1.36 - voor) * Math.min(1, v / 0.3) : achter + (1.36 - achter) * Math.min(1, (1 - v) / 0.3);
    const r: V3 =
      v > 0.3 && v < 0.7 ? [0, Math.sin(((v - 0.3) / 0.4) * Math.PI), -Math.cos(((v - 0.3) / 0.4) * Math.PI)] : [0, 0, v < 0.5 ? -1 : 1];
    const laag = v < 0.5 ? glij(1.4, voor, y) : glij(1.4, achter, y);
    const breeduit = x + breed + (dwars || 0.045 * laag) * (dwars ? laag : 1);
    const px = Math.min(0.175 + breed, Math.max(-0.16, breeduit));
    const t = tast(OVER_JAS, [px, Math.min(y, 1.36), 0.01], r, 0.4) + 0.009 + (u === 0 || u === 1 ? -0.006 : 0.002);
    const plek: V3 = [px, Math.min(y, 1.36) + r[1] * t, 0.01 + r[2] * t];
    // Een schoudertas hangt er echt aan: de uiteinden lopen door tot op de tas.
    const naarTas = dwars ? glij(0.13, 0, Math.min(v, 1 - v)) : 0;
    const eind: V3 = [0.24 + breed * 0.7, 1.01, v < 0.5 ? 0.045 : 0.225];
    return [meng(plek[0], eind[0], naarTas), meng(plek[1], eind[1], naarTas), meng(plek[2], eind[2], naarTas)];
  };
  bouw.lap(
    { kolommen: 4, rijen: 30, punt: lijn, plat: true },
    { stof: STOF.tas, weeg: weegRomp, deel, beide: dwars === 0, wapper: () => AANLIGGEN.band },
  );
}

export function rugzak(): Bouwsel {
  const bouw = new Bouwsel();
  const weeg: Weger = () => [[BOT.rugzak, 1]];
  blok(bouw, { midden: RUGZAKPLEK, maat: [0.138, 0.205, 0.082], rond: 0.055, stof: STOF.tas, weeg, fijn: 24 });
  blok(bouw, { midden: [0, 1.125, 0.288], maat: [0.105, 0.1, 0.032], rond: 0.024, stof: STOF.tas, weeg, fijn: 18 });
  blok(bouw, { midden: [0, 1.232, 0.297], maat: [0.095, 0.004, 0.007], rond: 0.003, stof: STOF.donker, weeg, fijn: 8 });
  streng(
    bouw,
    (t) => [-0.032 + 0.064 * t, 1.4 + 0.032 * Math.sin(t * Math.PI), 0.165],
    () => 0.0065,
    [6, 8],
    { stof: STOF.donker, weeg },
  );
  schouderband(bouw, 0.108, 1.12, 1.1, DEEL.altijd);
  // Onder de arm door terug naar de rugzak.
  const onderdoor = (u: number, v: number): V3 =>
    opStof(OVER_JAS, meng(0.15, 0.4, v), meng(1.14, 1.08, v) + (u - 0.5) * meng(0.04, 0.026, glij(0, 0.2, v)), 0.009);
  bouw.lap(
    { kolommen: 2, rijen: 12, punt: onderdoor, plat: true },
    { stof: STOF.tas, weeg: weegRomp, beide: true, wapper: () => AANLIGGEN.band },
  );
  return bouw;
}

/** Iets achter de heup: daar hangt hij niet in de weg van een arm die langs het lijf zwaait. */
const ACHTER_HEUP = 0.135;

export function schoudertas(): Bouwsel {
  const bouw = new Bouwsel();
  const weeg: Weger = () => [[BOT.bekken, 1]];
  blok(bouw, { midden: [0.25, 0.93, ACHTER_HEUP], maat: [0.042, 0.105, 0.118], rond: 0.03, stof: STOF.tas, weeg, fijn: 20 });
  blok(bouw, { midden: [0.28, 0.965, ACHTER_HEUP], maat: [0.022, 0.072, 0.121], rond: 0.016, stof: STOF.tas, weeg, fijn: 18 });
  blok(bouw, { midden: [0.303, 0.91, ACHTER_HEUP], maat: [0.005, 0.013, 0.013], rond: 0.004, stof: STOF.metaal, weeg, fijn: 8 });
  schouderband(bouw, -0.1, 1.0, 1.0, DEEL.altijd, 0.31);
  return bouw;
}

/** Slappe tas van katoen aan een schouder, met twee hengsels. */
export function draagtas(): Bouwsel {
  const bouw = new Bouwsel();
  const weeg: Weger = () => [[BOT.bekken, 1]];
  blok(bouw, { midden: [0.25, 0.9, ACHTER_HEUP], maat: [0.034, 0.165, 0.128], rond: 0.028, stof: STOF.tas, weeg, fijn: 22 });
  blok(bouw, { midden: [0.25, 1.062, ACHTER_HEUP], maat: [0.029, 0.005, 0.118], rond: 0.004, stof: STOF.donker, weeg, fijn: 12 });
  schouderband(bouw, 0.135, 1.06, 1.06, DEEL.altijd, 0.035);
  return bouw;
}

/** Heuptas: een riem om het middel met een bol vak op de buik. */
export function heuptas(): Bouwsel {
  const bouw = new Bouwsel();
  const opties = { weeg: weegRomp, buurt: LIJF, wapper: () => AANLIGGEN.band };
  const riem = (u: number, v: number): V3 => opStof(OVER_JAS, u, meng(1.045, 1.015, v), 0.008);
  bouw.lap({ kolommen: 40, rijen: 2, punt: riem }, { ...opties, stof: STOF.donker });
  // Op een ronde buik schuift het vak naar voren; het zwelt niet mee.
  const voor = { ...opties, wapper: () => AANLIGGEN.slip };
  const plat = (t: number) => 1 - Math.abs(2 * t - 1) ** 4;
  const vak = (u: number, v: number): V3 => {
    const bol = Math.sqrt(Math.max(0, plat(u) * plat(v)));
    const smal = 0.11 * (1 - 0.18 * v);
    return opStof(OVER_JAS, (u - 0.5) * 2 * smal, meng(1.09, 0.965, v), 0.004 + 0.052 * bol);
  };
  bouw.lap({ kolommen: 22, rijen: 14, punt: vak, plat: true }, { ...voor, stof: STOF.tas });
  const rits = (u: number, v: number): V3 => {
    const [x, y, z] = vak(0.12 + 0.76 * u, 0.2 + 0.05 * v);
    return [x, y, z - 0.0025];
  };
  bouw.lap({ kolommen: 14, rijen: 1, punt: rits, plat: true }, { ...voor, stof: STOF.metaal });
  return bouw;
}
