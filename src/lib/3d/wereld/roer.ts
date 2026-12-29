import type { Stuur } from './bediening';
import { maakAchterna } from './camera/achterna';
import { begrens } from './zoom';

/** Draaisnelheid als je helemaal opzij stuurt, en bij omkeren, in radialen per seconde. */
const [DRAAI, KEER] = [1.7, 9];
/** Zo vlug keert een rolstoel om. Sneller dan de stoel kan draaien, en hij blijft halverwege steken. */
const KEER_STOEL = 3.2;

/** Te voet stap je alle kanten op; een rolstoel en wie vliegt, maken een bocht. */
export type Stuurwijze = 'voet' | 'stoel' | 'lucht';

/** Zo snel komt een bocht op gang: vlot, maar een trillende duim zie je niet terug. */
const OP_GANG = 10;
/** Een duim gaat nooit kaarsrecht omhoog: tot hier blijf je rechtdoor gaan, en de bocht wordt daarna rustig scherper. */
const [RECHTDOOR, HAAKS] = [0.22, 1.55];
/** Schuiner dan dit wil je omkeren in plaats van draaien, als je dat stevig doet en even volhoudt. */
const ACHTERUIT = 2.5;
const [STEVIG, VOLHOUDEN_S] = [0.75, 0.22];
/** In een scherpe bocht ren je minder hard, zodat je hem ook haalt. */
const BOCHTVAART = 0.35;

const zacht = (van: number, tot: number, x: number) => {
  const t = begrens((x - van) / (tot - van), 0, 1);
  return t * t * (3 - 2 * t);
};

export interface Koers {
  /** Zoveel draai je nu, in radialen; camera en personage samen. */
  draai: number;
  /** Wat er overblijft: rechtdoor, met een kracht van 0 tot 1. Te voet ook opzij en achteruit. */
  stuur: Stuur;
}

/** Zo scheef mag je duim staan en toch loop je kaarsrecht vooruit of achteruit; daarna loopt het gelijk op tot de echte hoek. */
const [SCHEEF, ECHT] = [0.14, 0.5];

/** Te voet ga je meteen de kant op die je duwt, ook opzij en achteruit. Alleen een duim die net scheef staat, zetten we recht. */
export function rechtgezet({ opzij, vooruit, rennen }: Stuur): Stuur {
  const [kracht, hoek] = [Math.min(1, Math.hypot(opzij, vooruit)), Math.atan2(opzij, Math.abs(vooruit))];
  const schuin = Math.abs(hoek);
  if (kracht === 0 || schuin >= ECHT) return { opzij, vooruit, rennen };
  const recht = Math.sign(hoek) * (Math.max(0, schuin - SCHEEF) / (ECHT - SCHEEF)) * ECHT;
  return { opzij: Math.sin(recht) * kracht, vooruit: Math.sign(vooruit) * Math.cos(recht) * kracht, rennen };
}

/**
 * Maakt van duim of toetsen een draai en een vaart, voor vliegen en voor een rolstoel.
 * Je kijkt altijd vooruit en de camera zit er recht achter:
 * opzij is een bocht, en achteruit is één keer omkeren en doorrennen.
 */
export function maakRoer() {
  const achterna = maakAchterna();
  let vaart = 0;
  let nogOm = 0;
  let achteruit = false;
  /** Zo lang trek je al naar achteren. */
  let trekt = 0;

  return (sec: number, { opzij, vooruit, rennen }: Stuur, hoe: Stuurwijze = 'lucht'): Koers => {
    if (hoe === 'voet') {
      [vaart, nogOm, achteruit, trekt] = [0, 0, false, 0];
      return achterna.volg(sec, rechtgezet({ opzij, vooruit, rennen }));
    }
    achterna.vergeet();
    const kracht = Math.min(1, Math.hypot(opzij, vooruit));
    const hoek = Math.atan2(opzij, vooruit);
    const schuin = kracht > 0 ? Math.abs(hoek) : 0;
    const naarAchteren = schuin > ACHTERUIT;
    trekt = naarAchteren && kracht > STEVIG ? trekt + sec : 0;
    if (trekt >= VOLHOUDEN_S && !achteruit) {
      achteruit = true;
      nogOm = (hoek < 0 ? -1 : 1) * Math.PI;
    }
    if (!naarAchteren) achteruit = false;
    if (!achteruit) nogOm = 0;

    const keert = (hoe === 'stoel' ? KEER_STOEL : KEER) * sec;
    const om = begrens(nogOm, -keert, keert);
    nogOm -= om;
    // Zolang niet zeker is dat je wilt omkeren, blijf je staan: liever even wachten dan per ongeluk de andere kant op.
    const twijfel = naarAchteren && !achteruit;
    const bocht = naarAchteren ? 0 : Math.sign(hoek) * DRAAI * zacht(RECHTDOOR, HAAKS, schuin) * kracht;
    // Loslaten stopt de bocht meteen.
    vaart = kracht === 0 || naarAchteren ? 0 : vaart + (bocht - vaart) * (1 - Math.exp(-sec * OP_GANG));
    const door = achteruit ? Number(Math.abs(nogOm) < 0.4) : 1 - (1 - BOCHTVAART) * zacht(0.5, 1.4, schuin);
    // Tijdens het omkeren blijf je sturen, anders telt het als loslaten.
    return { draai: om + vaart * sec, stuur: { opzij: 0, vooruit: twijfel ? 0 : kracht * Math.max(door, 0.05), rennen } };
  };
}
