import type { RitStop } from './dienstregeling';
import { gemetenPlek, GEEN_METING, isBruikbaar, metNieuweTijden, verwerkMeting, type Meting } from './meting';
import { ritinfo, volgendeStand, type Ritinfo } from './ritmodel';

/** Na een langere pauze springt de trein naar de juiste plek in plaats van in te halen. */
const MAX_STAP_S = 3;
/** Rijdt de getoonde trein verder dan dit van de gemeten plek, dan is het beeld niet live. */
const LIVE_BINNEN_M = 1000;
/** Zo ver voor het beginstation is een gemeten trein er echt nog niet; dichterbij kan het meetfout zijn. */
const KOMT_NOG_M = 600;
/** Zo dichtbij staat de trein echt op zijn stopplek, en kunnen de deuren open. */
const BIJ_STOPPLEK_M = 3;
/** Zou de trein al zo ver weg zijn, dan moet hij vertrekken. */
const WIL_WEG_M = 4;

export interface Ritmelding extends Ritinfo {
  /** Rijdt de trein op zijn gemeten positie, of volgens de dienstregeling? */
  live: boolean;
}

/** Houdt bij waar de trein is, van beeld tot beeld. */
export function maakRitverloop(beginstops: RitStop[], begin: number) {
  let stops = beginstops;
  let metingen = GEEN_METING;
  let vorig = begin;
  let begonnen = false;
  let stand = volgendeStand(null, stops, null, begin, 0);
  /** Waar een trein die aan een perron stilstaat zou zijn als hij meteen wegreed; zo merken we dat hij weg moet. */
  let schaduw: typeof stand | null = null;
  let vertrekt = false;
  const volgende = (vanaf: typeof stand | null, nu: number, dt: number) =>
    volgendeStand(vanaf, stops, metingen.laatste, nu, dt, metingen.vertraging);

  function isLive(nu: number): boolean {
    const { laatste } = metingen;
    if (!isBruikbaar(laatste, nu) || laatste.staat !== 'loopt') return false;
    // Voor vertrek staat de trein klaar; alleen een trein die nog aankomt, volgt dan de meting.
    if (nu < stops[0]!.tijd && stand.langs >= stops[0]!.langs) return false;
    const { langs } = gemetenPlek(stops, laatste, nu);
    return langs >= 0 && Math.abs(langs - stand.langs) < LIVE_BINNEN_M;
  }

  const bijStop = () => stops.findIndex(({ langs }) => Math.abs(langs - stand.langs) < BIJ_STOPPLEK_M);
  const aanPerron = () => (stand.snelheid < 0.1 && !vertrekt ? bijStop() : -1);

  return {
    langs: () => stand.langs,
    /** Nummer van de stop waar de trein nu stilstaat; -1 onderweg. */
    aanPerron,
    /** `magWeg` zegt of de deuren dicht zijn. We vragen het pas als de trein weg wil. */
    stap(nu: number, magWeg: () => boolean = () => true) {
      begonnen = true;
      const dt = (nu - vorig) / 1000;
      vorig = nu;
      const pauze = dt > MAX_STAP_S;
      if (!pauze && aanPerron() >= 0) {
        schaduw = volgende(schaduw ?? stand, nu, dt);
        if (schaduw.langs - stand.langs < WIL_WEG_M || !magWeg()) return void (stand = { langs: stand.langs, snelheid: 0 });
        vertrekt = true;
      }
      schaduw = null;
      if (bijStop() < 0) vertrekt = false;
      const nieuw = volgende(pauze ? null : stand, nu, dt);
      // Ook na een pauze rijdt de trein nooit terug.
      stand = nieuw.langs < stand.langs ? { langs: stand.langs, snelheid: 0 } : nieuw;
    },
    /** Nieuwere verwachte tijden voor dezelfde stops. */
    zetTijden(tijden: readonly number[]) {
      stops = stops.map((stop, i) => ({ ...stop, tijd: tijden[i] ?? stop.tijd }));
      metingen = metNieuweTijden(metingen, stops);
    },
    zetMeting(gemeld: Omit<Meting, 'staat'>) {
      metingen = verwerkMeting(metingen, gemeld, stops);
      // Is er nog niets getoond, dan begint de trein meteen op de gemeten plek.
      if (!begonnen) stand = volgende(null, gemeld.moment, 0);
    },
    melding(nu: number): Ritmelding {
      const { vertrek, station, ...info } = ritinfo(stand, stops, nu);
      // Soms begint de lijn pas bij het perron; dan vertelt alleen de meting dat de trein er nog niet is.
      const ver = isBruikbaar(metingen.laatste, nu) && gemetenPlek(stops, metingen.laatste, nu).langs < stops[0]!.langs - KOMT_NOG_M;
      const komtNog = vertrek !== null && (vertrek.komtNog || ver);
      return { ...info, station: komtNog ? null : station, vertrek: vertrek && { ...vertrek, komtNog }, live: isLive(nu) };
    },
  };
}
