import type { Bedienbaar, Handeling, Plaats, Stand } from '../../wereld/typen';
import { zoekAfstap } from '../rijden/plaats';
import type { Stallingplek } from '../stalling/bouwStalling';
import { voorPlek } from '../stalling/opstelling';
import type { Kern } from './kern';
import { rekkenBij } from './rekkeuze';

/** Vanaf je plek achter de fiets reik je ook in een bovenrek nog tot het stuur. */
const BIJ_FIETS_M = 2.4;
const BIJ_REK_M = 3.5;
/** Van het midden van een goot tot het handvat aan het gangpad, en zoveel hoger zit je hand. */
const [HANDVAT_M, HOGER_M] = [0.95, 0.25];
/** Langzamer dan dit sta je stil: dan kun je afstappen of de fiets neerzetten. */
const STIL_MS = 0.3;

type Fietsding = Bedienbaar & { sta: NonNullable<Bedienbaar['sta']> };

const maak = (id: string, naam: string, gebaar: Handeling['gebaar'], doe: () => void): Handeling => ({ id, naam, gebaar, doe });

/** Waar je staat om bij de stilstaande fiets te kunnen. */
export function staBij({ rek, fiets, ruststand, opzet: { stalling, loopbaar } }: Kern): Stand {
  const plek = rek();
  if (plek && stalling) return stalling.naarWereld(voorPlek(plek, plek.boven ? 1.95 : 1.35));
  const stand = ruststand();
  // Langs een kade of muur is er maar aan één kant plaats.
  const naast = zoekAfstap({ ...stand, basis: fiets.soort.basis }, loopbaar) ?? stand;
  return { x: naast.x, y: naast.y, z: naast.z, hoek: Math.atan2(stand.x - naast.x, naast.z - stand.z) };
}

/** In een rek kun je er alleen vanuit het gangpad bij. */
const losVan = ({ rek }: Kern) => rek() === null;

/** Het handvat van een goot, ook als die naar beneden hangt. */
function handvatVan({ opzet: { stalling } }: Kern, plek: Stallingplek): Plaats {
  const { x, y, z, hoek, stijging } = stalling!.stalling.houding(plek);
  const uit = Math.cos(hoek) * Math.cos(stijging) * HANDVAT_M;
  return stalling!.naarWereld({ x, y: y - Math.sin(stijging) * HANDVAT_M + HOGER_M, z: z + uit, hoek });
}

/** De bovengoot waar je fiets in staat, zolang die niet helemaal beneden is. */
function hogeGoot({ rek, opzet: { stalling } }: Kern): Stallingplek | null {
  const plek = rek();
  return plek?.boven && stalling && stalling.stalling.gootUit(plek.id) < 1 ? plek : null;
}

function trekGoot({ klink, opzet: { stalling } }: Kern, id: string): Handeling {
  return maak(`goot ${id}`, 'Rek naar beneden trekken', 'pakken', () => {
    stalling?.stalling.trekGoot(id, true);
    klink('rek');
  });
}

/** De fiets staat ergens: eerst het slot, daarna het stuur of het handvat van het bovenrek. */
function rustHandelingen(kern: Kern): Handeling[] {
  if (kern.nu.opSlot) return [maak('open', 'Slot openmaken', 'drukken', () => kern.zetSlot(false))];
  const goot = hogeGoot(kern);
  return [goot ? trekGoot(kern, goot.id) : maak('pak', kern.opzet.vanAnder ? 'Fiets stelen' : 'Fiets pakken', 'pakken', kern.pak)];
}

/** Op de standaard, precies waar je nu bent. */
export function parkeer({ nu, fietser, zetNeer, klink, opzet: { station } }: Kern) {
  const { x, y, z, hoek } = fietser.stand();
  nu.straksNeer = false;
  zetNeer({ station, stand: { x, y, z, hoek } });
  klink('standaard');
}

/** Je hebt de fiets aan je hand: opstappen of ergens neerzetten. */
function handHandelingen(kern: Kern): Handeling[] {
  const { fietser } = kern;
  const { soort, snelheid } = fietser.stand();
  return [
    ...(soort && soort !== 'voetgebied' ? [maak('op', 'Opstappen', undefined, fietser.stapOp)] : []),
    ...(Math.abs(snelheid) < STIL_MS ? [maak('standaard', 'Neerzetten', 'pakken', () => parkeer(kern))] : []),
  ];
}

const maakBel = ({ klink }: Kern): Handeling => maak('bel', 'Bellen', undefined, () => klink('bel'));

/** Je staat stil op de fiets: afstappen, of meteen neerzetten. Dan stap je eerst af en staat hij het volgende beeld. */
function stilHandelingen({ nu, fietser }: Kern): Handeling[] {
  return [
    maak('af', 'Afstappen', undefined, fietser.neemAanDeHand),
    maak('standaard', 'Neerzetten', 'pakken', () => {
      fietser.neemAanDeHand();
      nu.straksNeer = true;
    }),
  ];
}

function handelingen(kern: Kern): Handeling[] {
  const { nu, hier, fietser, opzet } = kern;
  if (!hier()) return [];
  if (!nu.mee) return rustHandelingen(kern);
  if (fietser.modus() === 'aan de hand') return handHandelingen(kern);
  const kanAf = Math.abs(fietser.stand().snelheid) < STIL_MS && fietser.afstap(opzet.loopbaar);
  return [...(kanAf ? stilHandelingen(kern) : []), maakBel(kern)];
}

/** Bij het stuur, of bij het slot of de goot als je daar eerst iets moet doen. */
function hoofdding(kern: Kern): Fietsding {
  const { fiets, nu, hier, opzet: { id, naam } } = kern;
  return {
    id, naam, bereik: BIJ_FIETS_M,
    plek() {
      const goot = nu.mee || nu.opSlot ? null : hogeGoot(kern);
      if (goot) return handvatVan(kern, goot);
      return !nu.mee && nu.opSlot ? fiets.punten().slot : fiets.punten().stuur;
    },
    sta: () => staBij(kern), vanElkeKant: () => losVan(kern),
    handelingen: () => handelingen(kern),
    reden: () => (hier() ? null : `Je fiets staat bij station ${nu.plaats.station}`),
  };
}

const slotding = (kern: Kern): Fietsding => ({
  id: `${kern.opzet.id}-slot`, naam: 'Fietsslot', bereik: BIJ_FIETS_M,
  plek: () => kern.fiets.punten().slot,
  sta: () => staBij(kern), vanElkeKant: () => losVan(kern),
  handelingen() {
    if (kern.nu.mee) return [];
    return kern.nu.opSlot ? rustHandelingen(kern) : [maak('slot', 'Op slot zetten', 'drukken', () => kern.zetSlot(true))];
  },
  // Wie zijn fiets net heeft weggezet, wil hem op slot doen.
  eerst: () => kern.nu.netNeergezet,
});

const belding = (kern: Kern): Bedienbaar => ({
  id: `${kern.opzet.id}-bel`, naam: 'Fietsbel', bereik: BIJ_FIETS_M,
  plek: () => kern.fiets.punten().stuur,
  handelingen: () => [maakBel(kern)],
});

/** Een vrij rek waar je met je fiets voor staat. */
const rekding = (kern: Kern, plek: Stallingplek): Bedienbaar => ({
  id: `rek-${plek.id}`, naam: `Rek ${plek.id}`, bereik: BIJ_REK_M,
  plek: () => handvatVan(kern, plek),
  // Een laag rek is het makkelijkst, tenzij je de goot al naar je toe trok.
  eerst: () => !plek.boven || kern.opzet.stalling!.stalling.gootUit(plek.id) > 0,
  handelingen() {
    const uit = plek.boven ? kern.opzet.stalling!.stalling.gootUit(plek.id) : 1;
    if (!kern.nu.mee || (uit > 0 && uit < 1)) return [];
    return [uit === 0 ? trekGoot(kern, plek.id) : maak(`rek ${plek.id}`, 'Fiets hierin zetten', 'pakken', () => kern.zetInRek(plek.id))];
  },
});

/** Wat je nu met je fiets kunt, elk op zijn eigen plek: slot, stuur, bel of een vrij rek. */
export function maakFietsdingen(kern: Kern) {
  const { nu, hier, fietser, opzet: { stalling, vanAnder } } = kern;
  const [hoofd, slot, bel] = [hoofdding(kern), slotding(kern), belding(kern)];
  return (): Bedienbaar[] => {
    if (!nu.mee) return hier() && !nu.opSlot && !vanAnder ? [hoofd, slot] : [hoofd];
    // Onderweg alleen de bel. Sta je stil, dan komt afstappen erbij, ook als je net nog belde.
    if (fietser.modus() === 'rijden') return [Math.abs(fietser.stand().snelheid) < STIL_MS ? hoofd : bel];
    const rekken = rekkenBij(stalling, nu.ik).map((plek) => rekding(kern, plek));
    // In het gangpad zet je hem in een rek, niet in de weg.
    return rekken.length > 0 ? rekken : [hoofd];
  };
}
