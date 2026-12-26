import type { Treinfamilie } from '../typen';

/**
 * Hoe een aandrijving zingt. Dit zijn onze eigen indrukken om soorten uit elkaar te horen; ze zijn niet gemeten of opgenomen.
 */
export interface Aandrijving {
  /** Hertz per meter per seconde: hoe snel de toon oploopt. */
  stijging: number;
  /** Tweede toon als veelvoud van de eerste. */
  boventoon: number;
  golf: OscillatorType;
  /** Vaste fluittoon van de elektronica bij het wegrijden; 0 is geen. */
  fluit: number;
  /** In zoveel stappen loopt de toon op, als schakelen; 0 is vloeiend. */
  trap: number;
  /** Volume van motor en fluit, van 0 tot 1. */
  motor: number;
  fluiten: number;
  /** Hoe snel de remmen piepen. */
  piep: number;
  /** Hoeveel herrie de wielen maken. */
  rol: number;
}

export const AANDRIJVING: Record<Treinfamilie, Aandrijving> = {
  sng: { stijging: 31, boventoon: 2, golf: 'triangle', fluit: 940, trap: 0, motor: 0.55, fluiten: 0.16, piep: 0.4, rol: 0.8 },
  slt: { stijging: 38, boventoon: 1.5, golf: 'triangle', fluit: 760, trap: 4, motor: 0.62, fluiten: 0.2, piep: 0.5, rol: 0.9 },
  flirt: { stijging: 27, boventoon: 3, golf: 'triangle', fluit: 1180, trap: 0, motor: 0.5, fluiten: 0.2, piep: 0.42, rol: 0.8 },
  icng: { stijging: 22, boventoon: 2.5, golf: 'sine', fluit: 1320, trap: 0, motor: 0.5, fluiten: 0.1, piep: 0.28, rol: 0.75 },
  icm: { stijging: 17, boventoon: 2, golf: 'sawtooth', fluit: 400, trap: 0, motor: 0.42, fluiten: 0.22, piep: 0.9, rol: 1.1 },
  virm: { stijging: 20, boventoon: 1.5, golf: 'sawtooth', fluit: 520, trap: 3, motor: 0.4, fluiten: 0.18, piep: 0.8, rol: 1.05 },
  ddz: { stijging: 14, boventoon: 3, golf: 'triangle', fluit: 610, trap: 0, motor: 0.45, fluiten: 0.12, piep: 0.7, rol: 1.1 },
  goederen: { stijging: 9, boventoon: 2, golf: 'sawtooth', fluit: 300, trap: 5, motor: 0.6, fluiten: 0.08, piep: 1, rol: 1.6 },
  onbekend: { stijging: 24, boventoon: 2, golf: 'triangle', fluit: 0, trap: 0, motor: 0.4, fluiten: 0, piep: 0.4, rol: 1 },
};

const FAMILIES: [RegExp, Treinfamilie][] = [
  [/sng/i, 'sng'], [/slt/i, 'slt'], [/flirt/i, 'flirt'], [/icng/i, 'icng'], [/icm/i, 'icm'], [/virm|v-?irm/i, 'virm'], [/ddz/i, 'ddz'],
  [/goederen|cargo/i, 'goederen'],
];

/** "SNG III" of "nsr_flirt_3" hoort bij een familie; de rest is onbekend. */
export function treinfamilie(type: string | null | undefined): Treinfamilie {
  return FAMILIES.find(([woord]) => woord.test(type ?? ''))?.[1] ?? 'onbekend';
}

const TOPSNELHEID = 39;
const deel = (x: number) => Math.min(1, Math.max(0, x));

export interface Treinklank {
  rollen: number;
  rolTempo: number;
  rolHz: number;
  stationair: number;
  motorHz: number;
  motor: number;
  fluit: number;
  piep: number;
}

/** Rekent uit hoe een trein klinkt bij deze snelheid en versnelling (meters per seconde, en per seconde kwadraat). */
export function treinklank(soort: Aandrijving, snelheid: number, versnelling: number): Treinklank {
  const v = Number.isFinite(snelheid) ? Math.abs(snelheid) : 0;
  const a = Number.isFinite(versnelling) ? versnelling : 0;
  const tempo = deel(v / TOPSNELHEID);
  const kracht = deel(Math.abs(a) / 0.5);
  const los = v > 0.05 ? 1 : 0;
  // Schakelen: de toon zakt telkens iets terug terwijl de trein sneller wordt.
  const stap = soort.trap ? 1 - 0.28 * ((v * soort.trap) / 14 % 1) * deel((14 - v) * 2) : 1;
  return {
    rollen: 2.1 * soort.rol * tempo ** 0.85,
    rolTempo: 0.65 + 0.65 * tempo,
    rolHz: 350 + 6500 * tempo,
    stationair: 0.28 - 0.1 * tempo,
    motorHz: Math.max(30, v * soort.stijging * stap + 32),
    motor: los * soort.motor * (0.12 + 0.88 * kracht) * deel(v / 1.5) * (1 - 0.65 * tempo),
    fluit: los * soort.fluiten * kracht * deel((13 - v) / 9),
    piep: a < -0.15 && v > 0.15 ? soort.piep * deel((5 - v) / 3.5) * deel(v / 0.6) : 0,
  };
}
