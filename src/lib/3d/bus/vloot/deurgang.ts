import type { Plaats, Stand } from '../../wereld/typen';
import { naarBus } from '../binnen/ligging';
import { kiesStoel } from '../binnen/stoelkeuze';
import type { RijdendeBus } from './bus';
import type { Buslink, Kaart } from './passagier';

/** Zo lang wacht de chauffeur hooguit op wie "Instappen" koos. */
const WACHT_S = 12;
/** Zo dicht bij de deur kijk je door je eigen ogen, en binnen nog hooguit zo lang nadat je bent ingecheckt. */
const [BIJ_DEUR_M, NA_S] = [2.2, 4];

/** Laat de speler ergens heen lopen. */
export type Buslopen = (plek: Stand, naam: string, na: () => void) => void;

/** Een fijne vrije stoel bij deze plek, liever niet vlak achter de wand van de chauffeur: daar zie je weinig. */
function vrijeStoel(bus: RijdendeBus, ik: Plaats): Stand | null {
  const { achterWand, lang } = bus.soort;
  const ver = (plek: Plaats) =>
    Math.hypot(plek.x - ik.x, plek.z - ik.z) + (naarBus(bus.stand(), plek).z < achterWand ? lang : 0);
  const stoel = kiesStoel(bus.zitplekken(), ver);
  return stoel ? { ...stoel.gang, hoek: stoel.hoek } : null;
}

/** Lopen door de deur. Zolang je dat doet, wacht de chauffeur op je. */
export function maakDeurgang({ checkIn, checkUit, ingecheckt }: Kaart, doorlopen: Buslink['doorlopen']) {
  let loop: Buslopen = () => {};
  /** Hoe lang de chauffeur nog wacht, en hoe lang de camera na het instappen nog bij je ogen blijft. */
  let [nogEven, nogOgen] = [0, 0];
  /** De deur waar je naar binnen gaat, gezien vanaf de bus. */
  let deur: { bus: RijdendeBus; plek: Plaats } | null = null;
  let eruit = false;
  const klaar = () => void (nogEven = 0);
  return {
    zetLoper: (nieuw: Buslopen) => void (loop = nieuw),
    bezig: () => nogEven > 0,
    ververs(sec: number) {
      nogEven = Math.max(0, nogEven - sec);
      nogOgen = Math.max(0, nogOgen - sec);
    },
    /**
     * Kijk je even door je eigen ogen? Instappen: vlak bij de deur, buiten en binnen. Uitstappen: van je plek tot je langs de stoep kijkt,
     * want dan staat de straat in beeld en niet de zijkant van de bus.
     */
    doorDeur(ik: Plaats, onderweg: boolean): boolean {
      // Blijf je onderweg staan, dan zie je jezelf meteen weer.
      if (eruit) return onderweg && nogEven > 0;
      if (!deur || (nogEven === 0 && nogOgen === 0)) return false;
      const { x, z } = naarBus(deur.bus.stand(), ik);
      return Math.hypot(x - deur.plek.x, z - deur.plek.z) < BIJ_DEUR_M;
    },
    stapIn(bus: RijdendeBus, binnen: Stand, lezer: Plaats) {
      [nogEven, eruit, deur] = [WACHT_S, false, { bus, plek: naarBus(bus.stand(), binnen) }];
      loop(binnen, `${bus.soort.naam} ${bus.vertrek.lijn}`, () => {
        klaar();
        nogOgen = NA_S;
        checkIn(lezer);
        const stoel = vrijeStoel(bus, binnen);
        if (stoel) loop(stoel, 'de stoelen', () => void (nogOgen = 0));
      });
    },
    stapUit(bus: RijdendeBus, buiten: Stand, lezer: Plaats) {
      [nogEven, nogOgen, eruit] = [WACHT_S, 0, true];
      if (ingecheckt()) checkUit(lezer);
      loop(doorlopen(bus, buiten), 'de halte', klaar);
    },
  };
}
