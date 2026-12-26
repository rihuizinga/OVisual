import type { Klanknaam } from '../klank/voorraad';
import type { Bereik } from '../mix/plaatsing';
import { richt, zetVast } from '../mix/richten';
import type { Treinfamilie } from '../typen';
import { maakOpMeters } from './opmeters';
import { speelKort, speelLus, type Kist, type Klankstand, type Speler } from './speler';
import { AANDRIJVING, treinklank } from './treinsoort';

export const TREIN_NODIG: readonly Klanknaam[] = ['rollen', 'stationair', 'rempiep'];
export const TREIN_BEREIK: Bereik = { dichtbij: 5, ver: 420 };
const MOTORVOLUME = 0.11;
/** Afstand tussen draaistellen en lassen, afgewisseld zodat het niet mechanisch klinkt. */
const KLAP_M = [17, 9, 21, 8, 31];

function maakToon({ ctx }: Kist, golf: OscillatorType, naar: AudioNode) {
  const [toon, sterkte] = [ctx.createOscillator(), ctx.createGain()];
  toon.type = golf;
  toon.frequency.automationRate = 'k-rate';
  zetVast(toon.frequency, 40);
  zetVast(sterkte.gain, 0);
  toon.connect(sterkte).connect(naar);
  toon.onended = () => sterkte.disconnect();
  toon.start();
  return { hz: toon.frequency, volume: sterkte.gain, stop: (nu: number) => toon.stop(nu) };
}

function maakKlappen(kist: Kist, naar: AudioNode) {
  let nummer = 0;
  return maakOpMeters(() => KLAP_M[nummer++ % KLAP_M.length]!, (begin, v) => {
    speelKort(kist, 'lasklap', naar, { begin, volume: Math.min(0.55, 0.12 + v / 55), tempo: Math.min(1.7, 0.75 + v / 40) });
  }, 6);
}

/** Lucht uit de remmen: als hij tot stilstand komt, en zachter als hij ze weer loslaat. */
function maakRemlucht(kist: Kist, naar: AudioNode) {
  let reed: boolean | null = null;
  return ({ nu, sterkte: v }: Klankstand) => {
    const rijdt = reed ? v > 0.05 : v > 0.2;
    if (reed !== null && reed !== rijdt) {
      speelKort(kist, 'remlucht', naar, { begin: nu + 0.02, volume: rijdt ? 0.4 : 0.8, tempo: rijdt ? 1.25 : 1 });
    }
    reed = rijdt;
  };
}

/** Eén trein: rollen, motor, elektronica, remmen, lassen en het zoemen als hij stilstaat. `sterkte` is de snelheid. */
export function maakTreinspeler(kist: Kist, familie: Treinfamilie): Speler {
  const soort = AANDRIJVING[familie];
  const [uit, dof] = [kist.ctx.createGain(), kist.ctx.createBiquadFilter()];
  dof.type = 'lowpass';
  dof.frequency.automationRate = 'k-rate';
  zetVast(dof.frequency, 400);
  dof.connect(uit);
  const zacht = kist.ctx.createBiquadFilter();
  zacht.type = 'lowpass';
  zacht.frequency.value = 1500;
  zacht.connect(uit);
  const [rol, stil, piep] = [speelLus(kist, 'rollen', dof), speelLus(kist, 'stationair', uit), speelLus(kist, 'rempiep', uit)];
  const [motor, boven, fluit] = [maakToon(kist, soort.golf, zacht), maakToon(kist, 'sine', zacht), maakToon(kist, 'sine', uit)];
  const [klap, lucht] = [maakKlappen(kist, uit), maakRemlucht(kist, uit)];
  let vorige: number | null = null;
  let versnelling = 0;

  return {
    uit,
    zet(stand) {
      const { sec, nu, sterkte: v, doppler } = stand;
      if (sec > 0 && vorige !== null) versnelling += ((v - vorige) / sec - versnelling) * Math.min(1, sec * 4);
      vorige = v;
      const klank = treinklank(soort, v, versnelling);
      richt(rol.volume, klank.rollen, nu, 0.1);
      richt(rol.tempo, klank.rolTempo * doppler, nu, 0.1);
      richt(dof.frequency, klank.rolHz, nu, 0.1);
      richt(stil.volume, klank.stationair, nu, 0.2);
      richt(piep.volume, klank.piep, nu, 0.12);
      richt(motor.hz, klank.motorHz * doppler, nu, 0.06);
      richt(boven.hz, klank.motorHz * soort.boventoon * doppler, nu, 0.06);
      richt(fluit.hz, Math.max(40, soort.fluit * doppler), nu, 0.06);
      richt(motor.volume, klank.motor * MOTORVOLUME, nu, 0.15);
      richt(boven.volume, klank.motor * MOTORVOLUME * 0.45, nu, 0.15);
      richt(fluit.volume, klank.fluit * MOTORVOLUME, nu, 0.15);
      klap(stand);
      lucht(stand);
    },
    stop: (nu) => [rol, stil, piep, motor, boven, fluit].forEach((deel) => deel.stop(nu)),
  };
}
