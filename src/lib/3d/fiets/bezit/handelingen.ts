import type { Bedienbaar, Handeling } from '../../wereld/typen';
import { vanaf } from '../rijden/plaats';
import { voorPlek } from '../stalling/opstelling';
import type { Kern } from './kern';
import { rekkenBij } from './rekkeuze';

const BIJ_FIETS_M = 1.6;
const maak = (id: string, naam: string, gebaar: Handeling['gebaar'], doe: () => void): Handeling => ({ id, naam, gebaar, doe });

/** De fiets staat ergens: slot, rek en meenemen. */
function rustHandelingen({ nu, rek, klink, zetSlot, pak, opzet: { stalling } }: Kern): Handeling[] {
  if (nu.opSlot) return [maak('open', 'Slot openmaken', 'drukken', () => zetSlot(false))];
  const plek = rek();
  const slot = maak('slot', 'Op slot zetten', 'drukken', () => zetSlot(true));
  if (!plek?.boven || !stalling || stalling.stalling.gootUit(plek.id) === 1) return [maak('pak', 'Fiets pakken', 'pakken', pak), slot];
  const trek = () => {
    stalling.stalling.trekGoot(plek.id, true);
    klink('rek');
  };
  return [maak('goot', 'Rek naar beneden trekken', 'pakken', trek), slot];
}

/** Je hebt de fiets aan je hand: opstappen of ergens neerzetten. */
function handHandelingen({ nu, fietser, klink, zetNeer, zetInRek, opzet: { station, stalling } }: Kern): Handeling[] {
  const { soort, x, y, z, hoek, snelheid } = fietser.stand();
  const rekken = rekkenBij(stalling, nu.ik).map(({ plek: { id }, naarBeneden }) => (naarBeneden
    ? maak(`goot ${id}`, 'Bovenrek naar beneden trekken', 'pakken', () => stalling?.stalling.trekGoot(id, true))
    : maak(`rek ${id}`, `In het rek zetten (${id})`, 'pakken', () => zetInRek(id))));
  const parkeer = maak('standaard', 'Op de standaard zetten', 'pakken', () => {
    zetNeer({ station, stand: { x, y, z, hoek } });
    klink('standaard');
  });
  return [
    ...(soort && soort !== 'voetgebied' ? [maak('op', 'Opstappen', undefined, fietser.stapOp)] : []),
    ...rekken,
    ...(Math.abs(snelheid) < 0.3 ? [parkeer] : []),
  ];
}

function handelingen(kern: Kern): Handeling[] {
  const { nu, hier, fietser, klink, opzet } = kern;
  if (!hier()) return [];
  if (!nu.mee) return rustHandelingen(kern);
  const bel = maak('bel', 'Bellen', undefined, () => klink('bel'));
  if (fietser.modus() === 'aan de hand') return [...handHandelingen(kern), bel];
  return [bel, ...(fietser.afstap(opzet.loopbaar) ? [maak('af', 'Afstappen', undefined, fietser.neemAanDeHand)] : [])];
}

/** De knoppen bij je fiets, altijd alleen wat nu kan. */
export function maakFietsding(kern: Kern): Bedienbaar & { sta: NonNullable<Bedienbaar['sta']> } {
  const { fiets: { groep }, rek, ruststand, hier, nu, opzet: { id, naam, stalling, loopbaar } } = kern;
  return {
    id, naam, bereik: BIJ_FIETS_M,
    plek: () => ({ x: groep.position.x, y: groep.position.y + 0.9, z: groep.position.z }),
    sta() {
      const plek = rek();
      if (plek && stalling) return stalling.naarWereld(voorPlek(plek, plek.boven ? 1.95 : 1.35));
      const stand = ruststand();
      const naast = vanaf(stand, 0, -0.6);
      return { ...(loopbaar(naast) ?? naast), hoek: stand.hoek + Math.PI / 2 };
    },
    handelingen: () => handelingen(kern),
    reden: () => (hier() ? null : `Je fiets staat bij station ${nu.plaats.station}`),
  };
}
