import { klankenVan, soortklank, type Klanknaam } from '../klank/voorraad';
import type { Bereik } from '../mix/plaatsing';
import { richt } from '../mix/richten';
import { SOORTEN, type Soortnaam } from '../soorten/alle';
import type { Soort } from '../soorten/soort';
import type { Lusbron, Zone } from '../typen';
import { eigenschap } from './opmeters';
import { bundel, speelKort, speelLus, type Kist, type Speler } from './speler';

export interface Lusrecept {
  nodig: readonly Klanknaam[];
  bereik: Bereik;
  zone: Zone;
  belang: number;
  /** Hoe hard het van dichtbij is, van 0 tot 1. */
  luid: (sterkte: number) => number;
  maak: (kist: Kist, bron: Lusbron) => Speler;
  /** Hoogstens zoveel tegelijk, zodat drukte de rest niet verdringt. */
  hoogstens?: number;
  /** Een voertuig: de toon verandert als het langskomt, en `sterkte` is de snelheid. */
  rijdt?: boolean;
}

const HOOGSTENS = 3;
const deel = (x: number) => Math.min(1, Math.max(0, x));
/** Twee dezelfde dingen naast elkaar klinken net verschillend. */
const eigenToon = ({ wie }: Lusbron) => 0.94 + (wie === undefined ? Math.random() : eigenschap(wie, 9)) * 0.12;

const maakEffen = (naam: Soortnaam, { toeren }: Soort) => (kist: Kist, bron: Lusbron) => {
  const toon = eigenToon(bron);
  return bundel(kist.ctx, (uit) => {
    const lus = speelLus(kist, soortklank(naam), uit, 1);
    lus.tempo.value = toon;
    return [lus];
  }, ({ sterkte, nu }, [lus]) => {
    if (toeren !== undefined) richt(lus!.tempo, toon * (1 - toeren / 2 + toeren * deel(sterkte)), nu, 0.12);
  });
};

const maakSoms = (naam: Soortnaam, { stilte = [2, 8], varianten }: Soort) => (kist: Kist): Speler => {
  const uit = kist.ctx.createGain();
  const lengte = () => stilte[0] + Math.random() * (stilte[1] - stilte[0]);
  // De eerste keer niet te lang wachten: je hoort het als je er aankomt.
  let [wacht, vorige] = [Math.random() * stilte[0], -1];
  return {
    uit,
    zet({ sec, nu, sterkte }) {
      wacht -= sec;
      if (wacht > 0 || sterkte <= 0) return;
      const stap = 1 + Math.floor(Math.random() * Math.max(1, varianten - 1));
      vorige = vorige < 0 ? Math.floor(Math.random() * varianten) : (vorige + stap) % varianten;
      const duur = speelKort(kist, soortklank(naam, 0, vorige), uit, {
        begin: nu + 0.02, tempo: 0.93 + Math.random() * 0.14, volume: 0.45 + Math.random() * 0.55,
      });
      wacht = duur + lengte();
    },
    stop() {},
  };
};

/** Motor die altijd draait, en wielen die je pas hoort als het rijdt. Een fiets heeft alleen wielen. */
const maakRijdend = (naam: Soortnaam, { klanken, top = 14, toeren }: Soort) => (kist: Kist, bron: Lusbron): Speler => {
  const uit = kist.ctx.createGain();
  const toon = eigenToon(bron);
  const motor = toeren === undefined ? null : speelLus(kist, soortklank(naam), uit);
  const wielnr = motor ? 1 : 0;
  const wielen = klanken.length > wielnr ? speelLus(kist, soortklank(naam, wielnr), uit) : null;
  let [toerental, eerder] = [0, 0];
  return {
    uit,
    zet({ sec, nu, sterkte: v, doppler }) {
      const tempo = deel(v / top);
      // Optrekken geeft meer toeren dan gelijkmatig rijden.
      const trekt = sec > 0 ? deel((v - eerder) / sec / 1.2) : 0;
      eerder = v;
      toerental += (deel(0.55 * tempo + 0.45 * trekt * deel(v)) - toerental) * Math.min(1, sec * 3);
      if (motor) {
        richt(motor.volume, 0.6 + 0.4 * toerental, nu, 0.15);
        richt(motor.tempo, toon * (1 + (toeren ?? 0) * toerental) * doppler, nu, 0.12);
      }
      if (wielen) {
        richt(wielen.volume, tempo ** 0.8, nu, 0.12);
        richt(wielen.tempo, toon * (0.55 + 0.75 * tempo) * doppler, nu, 0.12);
      }
    },
    stop: (nu) => [motor, wielen].forEach((lus) => lus?.stop(nu)),
  };
};

/** Maakt van een beschreven soort een geluid dat blijft klinken. */
export function maakAlgemeen(naam: Soortnaam): Lusrecept {
  const soort = SOORTEN[naam];
  const { aard, bereik, zone, belang, volume, top = 14, toeren } = soort;
  const rijdt = aard === 'rijdend';
  const stil = toeren === undefined ? 0 : 0.45;
  return {
    nodig: klankenVan(naam), bereik, zone, belang, hoogstens: HOOGSTENS, rijdt,
    luid: rijdt ? (v) => volume * (stil + (1 - stil) * deel(v / top)) : (hoe) => volume * deel(hoe),
    maak: rijdt ? maakRijdend(naam, soort) : aard === 'soms' ? maakSoms(naam, soort) : maakEffen(naam, soort),
  };
}
