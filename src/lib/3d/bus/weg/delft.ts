import type { Punt } from '../../spoor/spoorpad';
import type { Busstationskaart } from '../halte/delft';
import { bushaltes, type Bushalte } from '../halte/indeling';
import { ASSEN } from '../model/maten';
import type { Kant } from '../soort/typen';
import type { Busstelsel } from '../stelsel';
import { kruising, rondAf, type Wegpunt } from './bochten';
import { maakBusweg, type Busweg } from './busweg';

/** Waar een lijn vandaan komt en heen gaat, gezien vanaf het busstation. */
export type Windkant = 'noord' | 'zuid';

/**
 * De trambaan door de Westvest en de Phoenixstraat, waar de bussen over rijden: één strook naar het noorden en één naar het zuiden.
 * In meters rond het midden van het busstation, naar de rijlijnen in de landelijke dienstregeling.
 */
const NAAR_NOORD: readonly Punt[] = [
  [201.8, 163.1], [198.6, 146.7], [185.2, 122.2], [153.3, 59.4], [113.4, -16.9], [97, -48.9], [78.5, -85.4], [58, -123.1], [40.2, -157.4],
  [17.1, -198.7], [-12.7, -250.7], [-40.3, -299.7], [-74.1, -359.2], [-87.6, -381.1], [-101.4, -403.3],
];
const NAAR_ZUID: readonly Punt[] = [
  [-103.6, -399.9], [-78.1, -359.2], [-50.4, -310.8], [-15.6, -249.2], [14.1, -196.7], [36.7, -155], [55, -121], [77.6, -78.6],
  [102.2, -31.8], [110.5, -14.7], [150.5, 61.6], [184.3, 127], [195.6, 152.1], [196.7, 159],
];
interface Brug { van: Punt; naar: Punt }
/** De brug waarover ze het plein op komen, en die waarover ze weer weggaan. */
const OP: Brug = { van: [108, -23], naar: [80, -0.2] };
const AF: Brug = { van: [53, -49], naar: [84, -72] };

/** Vanaf de trambaan naar halte Bolwerk en verder, over de rechterkant van de straat. */
const NAAR_BOLWERK: readonly Wegpunt[] = [
  { op: [-101.4, -404.2], straal: 11 },
  ...([
    [-134.9, -379.9], [-153.2, -366.3], [-171.3, -352.7], [-184, -343.4], [-196.6, -333.9], [-205.9, -324.7], [-216, -317],
    [-225.4, -309.6], [-251.8, -293.6], [-265.5, -283.5], [-272.4, -277.6],
    [-280.7, -270.6], [-290.7, -263], [-305.7, -251.9], [-321, -241.5],
    [-343.7, -223.4], [-397, -185.6], [-432.6, -161.4],
  ] as const).map((op) => ({ op })),
];
const BOLWERK: Punt = [-262.9, -285.4];

const [RUIM_M, PLEIN_M, KRAP_M] = [9.5, 9, 6.5];
/** Bij het wegrijden zwaait de achterkant uit. Met deze bocht blijft hij van het vorige perron af. */
const AF_M = 8;
const richting = ({ van, naar }: Brug): Punt => [naar[0] - van[0], naar[1] - van[1]];

/** Het stuk trambaan tot de brug het plein op, of vanaf de brug het plein af. */
function strook(lijn: readonly Punt[], brug: Brug): { hoek: Punt; voor: Punt[]; na: Punt[] } {
  for (let i = 1; i < lijn.length; i++) {
    const [a, b] = [lijn[i - 1]!, lijn[i]!];
    const hoek = kruising(a, richting({ van: a, naar: b }), brug.van, richting(brug));
    const deel = ((hoek[0] - a[0]) * (b[0] - a[0]) + (hoek[1] - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2);
    if (deel >= 0 && deel <= 1) return { hoek, voor: lijn.slice(0, i), na: lijn.slice(i) };
  }
  throw new Error('De brug raakt de trambaan niet');
}

const punten = (lijn: readonly Punt[]): Wegpunt[] => lijn.map((op) => ({ op }));

/** De baan van het busperron, en waar die de bruggen kruist. */
function pleinhoeken({ neus, hoek }: Bushalte): Wegpunt[] {
  const [hier, vooruit]: [Punt, Punt] = [[neus.x, neus.z], [Math.sin(hoek), -Math.cos(hoek)]];
  return [
    { op: kruising(hier, vooruit, OP.van, richting(OP)), straal: PLEIN_M },
    { op: kruising(hier, vooruit, AF.van, richting(AF)), straal: AF_M },
  ];
}

/** Een rit langs een perron: aankomst over de trambaan, stoppen, en weer weg. Naar Rijswijk stopt hij ook bij Bolwerk. */
export interface Ritweg {
  weg: Busweg;
  /** Aan welke kant de stoep ligt, voor elke stop. */
  kanten: readonly Kant[];
  /** Naam van de halte bij elke stop na de eerste. */
  verder: readonly string[];
}

export function maakRitweg(
  kaart: Busstationskaart, stelsel: Busstelsel, letter: string, { van, naar, bolwerk }: { van: Windkant; naar: Windkant; bolwerk: boolean },
): Ritweg | null {
  const halte = bushaltes(kaart, stelsel).find((een) => een.letter === letter);
  if (!halte) return null;
  const [heen, weer] = [strook(van === 'noord' ? NAAR_ZUID : NAAR_NOORD, OP), strook(naar === 'noord' ? NAAR_NOORD : NAAR_ZUID, AF)];
  const rest = bolwerk ? [...punten(weer.na.slice(0, -1)), ...NAAR_BOLWERK] : punten(weer.na);
  const lijn = rondAf([
    ...punten(heen.voor), { op: heen.hoek, straal: van === 'noord' ? KRAP_M : RUIM_M }, ...pleinhoeken(halte),
    { op: weer.hoek, straal: naar === 'zuid' ? KRAP_M : RUIM_M }, ...rest,
  ]);
  const neus: Punt = [halte.neus.x, halte.neus.z];
  const weg = maakBusweg(lijn, bolwerk ? [neus, BOLWERK] : [neus], halte.neus.y, ASSEN.voor);
  return { weg, kanten: [1, 1], verder: bolwerk ? ['Bolwerk'] : [] };
}
