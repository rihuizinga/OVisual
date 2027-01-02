import type { Coordinaat } from '@/services/ov/types';
import { TAKEN, type Taak, type Trek } from './keuzes';
import { actief, type Leven, type Opdracht } from './voortgang';

/** Waar de wegwijzer je heen kan brengen. De plekken staan ook op de kaart; het spel meet met dezelfde punten of je er bent. */
export const PLEKKEN = {
  markt: { id: 'DT:Markt', naam: 'de Markt', plek: { lat: 52.011519, lng: 4.359205 } },
  kerk: { id: 'DT:Oude Kerk', naam: 'de Oude Kerk', plek: { lat: 52.012354, lng: 4.355747 } },
  beestenmarkt: { id: 'DT:Terrassen Beestenmarkt', naam: 'de Beestenmarkt', plek: { lat: 52.01143, lng: 4.361914 } },
  bieb: { id: 'uitje:Bibliotheek TU Delft', naam: 'de TU Library', plek: { lat: 52.002446, lng: 4.374528 } },
  piano: { id: 'DT:Piano spelen', naam: 'de stationspiano', plek: { lat: 52.007489, lng: 4.356314 } },
  boot: { id: 'DT:Rondvaart', naam: 'de rondvaartboot', plek: { lat: 52.01016, lng: 4.35843 } },
} as const satisfies Record<string, { id: string; naam: string; plek: Coordinaat }>;
export type Plek = typeof PLEKKEN[keyof typeof PLEKKEN];

/** Per taak: kort wat je doet, waar dat is, en hoe het moet als je er bent. Zonder plek kan het overal in Delft. */
const AANPAK: Record<Taak, readonly [kort: string, waar: keyof typeof PLEKKEN | null, hoe: string]> = {
  markt: ['De Markt', 'markt', 'Loop het plein op.'],
  kerk: ['De Oude Kerk', 'kerk', 'Loop tot vlak bij de scheve toren.'],
  plein: ['De Beestenmarkt', 'beestenmarkt', 'Loop tussen de terrassen.'],
  bieb: ['De TU Library', 'bieb', 'Ga de brede trap op en loop naar binnen.'],
  dak: ['Het grasdak', 'bieb', 'Rechts van de brede trap loop je zo het gras op.'],
  top: ['Boven in de kegel', 'bieb', 'Neem binnen de trappen in de kegel, tot de vierde verdieping.'],
  studie: ['Studeren', 'bieb', 'Loop binnen naar een stoel aan een studietafel en ga zitten.'],
  lezen: ['Rustig lezen', 'bieb', 'Blijf aan een studietafel zitten tot de tijd vol is.'],
  bank: ['De hoge bank', 'bieb', 'Zoek binnen de hoge banken met leeslampen en ga zitten.'],
  bar: ['Coffee Star', 'bieb', 'Coffee Star zit binnen, achter de houten glaspui.'],
  praat: ['Een praatje', 'piano', 'Loop op het station naar een reiziger en begin een gesprek.'],
  sociaal: ['Drie gesprekken', 'piano', 'Spreek drie reizigers aan op het station.'],
  piano: ['De stationspiano', 'piano', 'Ga op de kruk zitten en speel een toets.'],
  muziek: ['Twintig noten', 'piano', 'Ga op de kruk zitten en speel door.'],
  varen: ['De rondvaart', 'boot', 'Stap aan boord bij de steiger.'],
  fiets: ['Een stukje fietsen', null, 'Kies je fiets met de knop om te wisselen en rijd weg.'],
  tocht: ['Een fietstocht', null, 'Kies je fiets met de knop om te wisselen. Omwegen tellen mee.'],
  stap: ['Een ommetje', null, 'Ga op pad. Elke meter telt.'],
  lopen: ['Een wandeling', null, 'Ga op pad. Elke meter telt.'],
  lucht: ['Over Delft vliegen', null, 'Zoom uit of kies je bezem, dan ga je vliegen.'],
};

export const aanpak = (taak: Taak) => {
  const [kort, waar, hoe] = AANPAK[taak];
  return { kort, hoe, plek: waar && PLEKKEN[waar] };
};

/** Een teken bij elke eigenschap, zodat je ze herkent zonder te lezen. */
export const TEKENS: Record<Trek, string> = {
  Avontuurlijk: '🧭', Nieuwsgierig: '🔍', Introvert: '🎧', Extravert: '💬', Creatief: '🎨', Sportief: '🚲',
  Leergierig: '📖', Ambitieus: '🏔️', Romantisch: '🌹', Bourgondisch: '🥐', Natuurliefhebber: '🌿', Ondernemend: '💡',
};

/** Op een smalle kaart mag het langste woord hier breken, met een streepje. */
export const breekbaar = (trek: Trek) => trek.replace('liefhebber', '\u00ADliefhebber');

/**
 * De opdracht die bovenaan staat: wat je zelf koos zolang dat nog open is, en anders de missie waar je het verst mee bent. Zijn alle
 * missies klaar, dan volgen de wensen.
 */
export function nuTeDoen(leven: Leven, gekozen: string | null): Opdracht | null {
  const open = actief(leven);
  const eigen = open.find(({ id }) => id === gekozen);
  if (eigen) return eigen;
  const missies = open.filter(({ bron }) => bron === leven.doel);
  const deel = ({ aantal, taak }: Opdracht) => aantal / TAKEN[taak][1];
  return [...(missies.length ? missies : open)].sort((a, b) => deel(b) - deel(a))[0] ?? null;
}

/** Bij te veel honger of te weinig energie gaat eten of slapen voor. */
export function nood({ dag }: Leven): 'honger' | 'moe' | null {
  if (dag.honger >= 85) return 'honger';
  return dag.energie <= 15 ? 'moe' : null;
}
