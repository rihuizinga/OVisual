import type { Standen } from './standen';

const PAPIER_VELLEN = 40;
const DEUR_SEC = 1.4;
/** Zo lang mag een toilet op slot zitten zonder dat er iemand in is. */
const LEEG_SEC = 2;
/** Zover moet de deur open zijn voor je erdoor kunt. */
const DOORLOOP = 0.8;

/** Wat er gebeurt, voor het geluid. */
export type Gebeurtenis =
  | 'toiletdeur' | 'slot' | 'deksel' | 'spoelen' | 'papier' | 'zeep' | 'kraan' | 'droger' | 'klep' | 'verschoontafel' | 'alarmknop'
  | 'treindeurknop' | 'klaptafel' | 'leeslampje' | 'stopcontact' | 'noodrem' | 'hamer';

export type Handen = 'schoon' | 'zeep' | 'nat';

/** Wie er bij het toilet is, zodat de deur niemand raakt en niemand opgesloten raakt. */
export interface Aanwezig {
  inDeur: boolean;
  binnen: boolean;
}

interface Onderdelen {
  sleutel: (deel: string) => string;
  zet: (deel: string, doel: number, sec?: number) => void;
  stand: (deel: string) => number;
  doel: (deel: string) => number;
  /** Eén keer gebruiken; tijdens het lopen niet nog eens. */
  gebruik: (deel: Gebeurtenis, sec: number, dan?: () => void) => boolean;
  loopt: (deel: Gebeurtenis) => boolean;
  meld: (wat: Gebeurtenis) => void;
}

/** Deur en slot, en wie er in mag. */
function maakDeurslot({ zet, stand, doel, meld }: Onderdelen) {
  let leeg = 0;
  let gast: string | null = null;
  let aanwezig: Aanwezig = { inDeur: false, binnen: false };
  const opSlot = () => doel('slot') === 1;
  function schuif(open: boolean) {
    if (doel('deur') === Number(open)) return;
    zet('deur', Number(open), DEUR_SEC);
    meld('toiletdeur');
  }
  function zetSlot(op: boolean) {
    if (op === opSlot() || (op && stand('deur') > 0)) return;
    zet('slot', Number(op), 0.2);
    zet('licht', Number(op), 0.3);
    meld('slot');
  }
  return {
    opSlot, zetSlot,
    gast: () => gast,
    /** Op slot, of een reiziger is er net naar binnen. */
    bezet: () => opSlot() || gast !== null,
    deurOpen: () => stand('deur') >= DOORLOOP,
    deurDicht: () => stand('deur') === 0 && doel('deur') === 0,
    wilOpen: () => doel('deur') === 1,
    openVanBuiten: () => void (!opSlot() && gast === null && schuif(true)),
    /** Van binnen gaat hij altijd open, ook als hij op slot zit of de trein rijdt. */
    openVanBinnen() {
      zetSlot(false);
      schuif(true);
    },
    sluit: () => void (!aanwezig.inDeur && schuif(false)),
    /** Een reiziger of schoonmaker houdt het toilet bezet en de deur gaat open; false als er al iemand is. */
    neemIn(wie: string): boolean {
      if (gast === wie) return true;
      if (gast !== null || opSlot() || aanwezig.binnen) return false;
      gast = wie;
      schuif(true);
      return true;
    },
    /** Weer weg: van slot en de deur open, zodat de volgende erin kan. */
    verlaat(wie: string) {
      if (gast !== wie) return;
      gast = null;
      zetSlot(false);
      schuif(true);
    },
    volg(sec: number, nu: Aanwezig) {
      aanwezig = nu;
      if (nu.inDeur && doel('deur') === 0 && stand('deur') > 0) schuif(true);
      leeg = opSlot() && !nu.binnen && gast === null ? leeg + sec : 0;
      if (leeg > LEEG_SEC) zetSlot(false);
    },
  };
}

/** Alles wat je op, leeg of vol maakt; een schoonmaker zet het weer goed. */
function maakSpullen({ zet, doel, gebruik, meld }: Onderdelen) {
  let [vellen, inBak] = [PAPIER_VELLEN, 0];
  let handen: Handen = 'schoon';
  const zetRol = () => zet('rol', 1 - vellen / PAPIER_VELLEN);
  const klap = (deel: 'deksel' | 'verschoontafel', sec: number) => (open: boolean) => {
    zet(deel, Number(open), sec);
    meld(deel);
  };
  return {
    deksel: () => doel('deksel') === 1,
    zetDeksel: klap('deksel', 0.6),
    tafel: () => doel('verschoontafel') === 1,
    zetTafel: klap('verschoontafel', 0.9),
    spoel: () => gebruik('spoelen', 3),
    vellen: () => vellen,
    pakPapier() {
      if (vellen > 0 && gebruik('papier', 1.2, zetRol)) vellen--;
    },
    zeep: () => gebruik('zeep', 0.8, () => void (handen = 'zeep')),
    kraan: () => gebruik('kraan', 4, () => void (handen = 'nat')),
    droog: () => gebruik('droger', 4, () => void (handen = 'schoon')),
    handen: () => handen,
    gooiWeg() {
      if (inBak >= 1 || !gebruik('klep', 1)) return;
      inBak = Math.min(1, inBak + 0.125);
      zet('vulling', inBak, 0.4);
    },
    vulling: () => inBak,
    /** Papier aanvullen, bak legen, deksel dicht en tafel omhoog. */
    maakSchoon() {
      [vellen, inBak] = [PAPIER_VELLEN, 0];
      zetRol();
      zet('vulling', 0, 0.4);
      zet('deksel', 0, 0.6);
      zet('verschoontafel', 0, 0.9);
    },
  };
}

/** Eén toilet: deur, slot en alles wat je er kunt gebruiken. Onthoudt hoe het is achtergelaten tot een schoonmaker komt. */
export function maakToiletstand(naam: string, standen: Standen, meld: (wat: Gebeurtenis) => void = () => {}) {
  const sleutel = (deel: string) => `${naam}-${deel}`;
  const loopt = (deel: Gebeurtenis) => standen.loopt(sleutel(deel));
  const gebruik: Onderdelen['gebruik'] = (deel, sec, dan) => {
    if (loopt(deel)) return false;
    standen.puls(sleutel(deel), sec, dan);
    meld(deel);
    return true;
  };
  const deel: Onderdelen = {
    sleutel, loopt, gebruik, meld,
    zet: (wat, doel, sec = 0) => standen.naar(sleutel(wat), doel, sec),
    stand: (wat) => standen.van(sleutel(wat)),
    doel: (wat) => standen.doelVan(sleutel(wat)),
  };
  return {
    sleutel, loopt, ...maakDeurslot(deel), ...maakSpullen(deel),
    drukAlarm: () => gebruik('alarmknop', 6),
    alarm: () => loopt('alarmknop'),
  };
}

export type Toiletstand = ReturnType<typeof maakToiletstand>;
