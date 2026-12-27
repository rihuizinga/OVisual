import * as THREE from 'three';
import { zelfdeSpoor } from '@/lib/spoor';
import type { Stopmoment, Vertrek } from '@/services/ov/types';
import { zetGloed } from '../../licht/lampen';
import type { Treinwereld } from '../treinwereld';
import type { maakHaltedienst } from './haltedienst';
import { maakHaltewacht } from './haltegeluid';
import { maakHaltetrein, type Baanplek, type Haltetrein } from './haltetrein';
import { haltesVooruit, maakAchterstand, maakSchermdienst, metVertraging, ritVan } from '../scherm/schermdienst';
import { maakMeereis, type Ritbron, type MagMee } from '../meerijden/meereis';

/** Een trein die op een spoor staat, komt of net weg is; `halte` is null zolang hij nog laadt. */
export interface Bezet {
  spoor: string;
  rit: string;
  /** Zoals je het zegt: "Intercity naar Dordrecht". */
  naam: string;
  type: string;
  halte: ReturnType<typeof maakHaltetrein> | null;
  wacht: ReturnType<typeof maakHaltewacht> | null;
  meereis: ReturnType<typeof maakMeereis>;
  haalVloerWeg: (() => void) | null;
  /** Laatst gemelde vertrektijd; na het vertrek noemt NS de trein niet meer. */
  verwacht: number;
  /** Wat het vertrekbord over deze trein zegt. */
  vertrek: Vertrek;
  /** De haltes die nog kwamen toen jij met deze trein aankwam, dit station eerst; anders null. */
  komend: readonly Stopmoment[] | null;
  /** Werkt de schermen in de trein bij, met de tijd van de wereld. */
  scherm: ((nu: number) => void) | null;
}

interface Opzet {
  rit?: Ritbron;
  magMee?: MagMee;
  bijTrein?: (trein: Haltetrein, komt: boolean) => void;
}

/** De schermen in een trein bij het station: de haltes die nog komen, met de vertraging die hij hier oploopt. */
function maakPerronscherm(plek: Bezet, stand: Haltetrein) {
  const [werkBij, achterstand] = [maakSchermdienst(stand.trein.zetScherm), maakAchterstand()];
  return (nu: number) => {
    const [plan, { komend, vertrek, verwacht }] = [plek.meereis.plan()?.stops ?? null, plek];
    const rekent = { komst: komend && Date.parse(komend[0]!.verwacht), vertrek: Date.parse((plan?.[0] ?? vertrek).verwacht) };
    const achter = achterstand(stand, nu, verwacht, rekent);
    werkBij(nu, () => {
      const stops = haltesVooruit(stand.fase, komend, plan);
      return ritVan(vertrek, stops && metVertraging(stops, achter));
    });
  };
}

/** Welke trein op welk spoor hoort; hoogstens één per spoor. `klok` is de tijd van de wereld. */
export function maakBezetting({ rit: ritbron, magMee, bijTrein }: Opzet, klok: () => number) {
  const groep = new THREE.Group();
  const bezet: Bezet[] = [];
  let lampen = 1;

  /** Haalt een trein van het spoor, maar laat hem heel: iemand anders rijdt ermee verder. */
  function geefDoor(plek: Bezet): Treinwereld | null {
    bezet.splice(bezet.indexOf(plek), 1);
    plek.haalVloerWeg?.();
    if (!plek.halte) return null;
    const { stand } = plek.halte;
    bijTrein?.(stand, false);
    groep.remove(stand.trein.groep);
    return stand.trein;
  }

  return {
    groep, bezet, geefDoor,
    haalWeg: (plek: Bezet) => geefDoor(plek)?.opruimen(),
    houdVrij(spoor: string, vertrek: Vertrek, komend: Bezet['komend'] = null): Bezet {
      const plek: Bezet = {
        spoor, rit: vertrek.rit, naam: `${vertrek.naam} naar ${vertrek.bestemming}`, type: '', halte: null, wacht: null, haalVloerWeg: null,
        vertrek, komend, scherm: null,
        verwacht: Date.parse(vertrek.verwacht), meereis: maakMeereis(vertrek, ritbron, magMee),
      };
      bezet.push(plek);
      return plek;
    },
    zetIn(plek: Bezet, trein: Treinwereld, baan: Baanplek, dienst: ReturnType<typeof maakHaltedienst>) {
      const { rit, spoor, naam, type } = plek;
      const mee = { magMee: () => plek.meereis.mag(klok()), meestand: plek.meereis.stand };
      plek.halte = maakHaltetrein({ rit, spoor, naam, type, trein, baan, dienst, ...mee });
      const { stand } = plek.halte;
      plek.scherm = maakPerronscherm(plek, stand);
      plek.wacht = maakHaltewacht(trein);
      zetGloed(trein.groep, lampen);
      groep.add(trein.groep);
      bijTrein?.(plek.halte.stand, true);
      return plek.halte;
    },
    isBezet: (nummer: string) => bezet.some(({ spoor }) => zelfdeSpoor(spoor, nummer)),
    zetLampen(sterkte: number) {
      lampen = sterkte;
      zetGloed(groep, sterkte);
    },
  };
}
