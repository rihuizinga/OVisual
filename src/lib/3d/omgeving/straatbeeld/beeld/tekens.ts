/** Streek van een teken in een vak van 100 bij 100: gevuld, of met `lijn` als dikte van de pen. */
export interface Streek {
  d: string;
  lijn?: number;
}
type Teken = readonly Streek[];

const rond = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const vak = (x: number, y: number, b: number, h: number) => `M${x} ${y}h${b}v${h}h${-b}z`;

/** Onderstel van een bus of tram: ramen en deuren zijn uitgespaard. */
const bak = (ramen: readonly number[]) =>
  `M6 28q0-6 6-6h76q6 0 6 6v42h-88z${ramen.map((x) => `M${x} 30v18h12v-18z`).join('')}`;

/** Nagetekend naar de borden uit het RVV 1990. Fietsen en voertuigen kijken naar links of rechts zoals op het echte bord. */
export const TEKENS = {
  fiets: [
    { d: `${rond(24, 64, 17)}${rond(76, 64, 17)}`, lijn: 5 },
    { d: 'M24 64L38 36H66L52 64H24M52 64L36 30M29 28H43M76 64L63 26H74', lijn: 5 },
  ],
  brommer: [
    { d: `${rond(22, 68, 13)}${rond(78, 68, 13)}`, lijn: 5.5 },
    { d: 'M20 50Q34 44 40 56H56Q62 40 58 28H66L74 50L70 54Q66 66 60 70H36Q30 56 18 56z' },
    { d: 'M18 40H42V47H18zM54 24H70V30H54z' },
    { d: 'M64 30L78 68', lijn: 5 },
  ],
  voetganger: [
    { d: rond(50, 14, 9) },
    { d: 'M42 26H56L62 46L74 56L70 62L56 52L55 60L66 92H56L47 66L36 92H26L40 56V40L32 52L26 60L20 55L30 40z' },
  ],
  ouder: [
    { d: `${rond(36, 13, 8)}${rond(72, 44, 6)}` },
    { d: 'M28 24H42L50 44L62 54L58 60L44 50L43 58L52 90H42L36 64L28 90H18L28 54V38L22 54H15L22 32z' },
    { d: 'M67 52H76L84 66L80 69L75 63L76 72L82 90H75L71 76L66 90H59L66 70V62L57 60L58 55z' },
  ],
  kinderen: [
    { d: `${rond(24, 40, 7)}${rond(68, 20, 8)}` },
    { d: 'M20 50L32 48L44 58L40 63L31 58L32 68L42 78L30 92H22L33 78L22 70L10 88L4 84L16 66L18 56L10 62L5 57z' },
    { d: 'M60 32L74 30L90 44L86 50L74 41L74 54L90 72L82 92H74L80 74L66 60L52 88H42L58 54L60 42L50 50L45 44z' },
  ],
  auto: [{ d: `M16 48L26 26Q28 22 33 22H67Q72 22 74 26L84 48Q88 51 88 56V74H84V82H72V74H28V82H16V74H12V56Q12 51 16 48zM24 46H76L69 29H31z${
    rond(23, 58, 5)}${rond(77, 58, 5)}` }],
  autoOpzij: [
    { d: `M4 58Q4 52 12 51L26 49L40 36Q42 34 46 34H66Q70 34 72 37L80 49L94 52Q97 54 96 64H86A9 9 0 0 0 68 64H34A9 9 0 0 0 16 64H4z` },
    { d: `${rond(25, 65, 7)}${rond(77, 65, 7)}` },
  ],
  vrachtauto: [
    { d: 'M34 26H98V64H34zM30 34V68H2V54L6 52L11 36Q12 34 15 34z' },
    { d: `${rond(15, 70, 8)}${rond(66, 70, 8)}${rond(86, 70, 8)}` },
  ],
  aanhanger: [{ d: `${vak(18, 28, 72, 36)}M0 62H18V66H0z${rond(54, 70, 9)}` }],
  bus: [{ d: bak([12, 27, 42, 57, 74]) }, { d: `${rond(26, 72, 8)}${rond(74, 72, 8)}` }],
  tram: [
    { d: bak([12, 27, 42, 57, 74]) }, { d: `${rond(20, 73, 5)}${rond(34, 73, 5)}${rond(66, 73, 5)}${rond(80, 73, 5)}` },
    { d: 'M50 22L34 12L50 2L66 12z', lijn: 4 },
  ],
  motor: [
    { d: `${rond(22, 72, 13)}${rond(78, 72, 13)}`, lijn: 6 },
    { d: `${rond(50, 14, 8)}M40 24H56L70 40L66 46L54 38L52 54L64 58L62 72H38L30 60z` },
  ],
  rolstoel: [
    { d: rond(42, 12, 8) }, { d: 'M42 24L46 50H68L80 82L90 78', lijn: 8 }, { d: 'M46 36H64', lijn: 6 },
    { d: 'M36 42A26 26 0 1 0 68 72', lijn: 7 },
  ],
  lossen: [
    { d: 'M24 22H70V58H24zM21 30V60H2V48L5 46L9 32Q10 30 12 30z' }, { d: `${rond(12, 62, 7)}${rond(56, 62, 7)}` },
    { d: 'M74 40H84V52H74zM74 66L88 58', lijn: 3 }, { d: `${rond(90, 32, 5)}M86 38L96 42L94 58L100 76H94L89 62L84 76H78L86 56z` },
  ],
  huis: [{ d: 'M8 46L34 18L70 16L94 42H88V76H12V46zM22 52V64H42V52zM60 50V76H74V50z' }],
  fietser: [
    { d: `${rond(24, 74, 14)}${rond(76, 74, 14)}`, lijn: 5 },
    { d: `${rond(54, 14, 8)}M44 24H56L68 40L78 42V48H64L55 38L50 50L62 60L56 80H48L52 64L36 54z` },
    { d: 'M24 74L40 52L52 76H24M76 74L70 48', lijn: 4.5 },
  ],
  drempel: [{ d: 'M4 78V66H20Q34 64 40 56Q50 48 60 56Q66 64 80 66H96V78z' }],
  slippen: [
    { d: 'M34 16L66 24L74 42L70 58L62 56L63 50L32 42L30 48L22 46L25 28zM36 22L33 34L66 42L62 30z' },
    { d: 'M58 62Q20 60 34 74Q46 84 20 92M78 66Q56 70 66 78Q74 88 56 94', lijn: 5 },
  ],
  smalBeide: [{ d: 'M22 96V66L40 42V8M78 96V66L60 42V8', lijn: 9 }],
  smalRechts: [{ d: 'M30 96V8M74 96V60L56 38V8', lijn: 9 }],
  bocht: [{ d: 'M66 92V74Q66 62 54 60L46 58Q38 56 38 48V40H24L45 12L66 40H54V44L62 46Q82 50 82 68V92z' }],
  uitroep: [{ d: `M41 6H59L56 64H44z${rond(50, 82, 9)}` }],
  /** Wijst omhoog; `teken` draait hem. */
  pijl: [{ d: 'M50 4L88 44V52H62V96H38V52H12V44z' }],
  slankePijl: [{ d: 'M50 2L74 38H57V98H43V38H26z' }],
  afslag: [{ d: 'M22 96V50Q22 28 44 28H56V8L96 38L56 68V48H46Q42 48 42 54V96z' }],
  rechtdoorOfRechts: [{ d: 'M36 2L56 32H43V50H66V36L98 57L66 78V64H43V98H29V32H16z' }],
  kruising: [{ d: 'M50 4L68 30V44H92V60H68V96L50 86L32 96V60H8V44H32V30z' }],
  zijweg: [{ d: 'M50 4L68 30V44H92V60H68V96L50 86L32 96V30z' }],
  doodlopend: [{ d: 'M43 26H57V98H43z' }],
  zijwegDicht: [{ d: 'M34 2L54 32H41V56H66V68H41V98H27V32H14z' }],
} satisfies Record<string, Teken>;
export type Tekennaam = keyof typeof TEKENS;
