/**
 * De omroep in de wereld plakt zinnen uit losse stukjes, net als op een echt station. De stukjes zijn ingesproken met onze eigen vrije
 * stem (zie `scripts/stemmen`), niet met opnames van NS. Past een zin niet helemaal, dan leest de stem van het toestel hem voor.
 */
export interface Zinsdeel {
  /** Zo heet het stukje in het bestand. */
  naam: string;
  /** Seconden stilte erna. */
  rust: number;
}

/** De stations waar treinen vanuit Delft komen, zoals je ze uitspreekt. */
const STATIONS = [
  'Den Haag Centraal', 'Den Haag Hollands Spoor', 'Den Haag Laan van Nieuw Oost-Indië', 'Moerwijk', 'Rijswijk', 'Delft', 'Delft Campus',
  'Schiedam Centrum', 'Rotterdam Centraal', 'Blaak', 'Dordrecht', 'Breda', 'Tilburg', 'Eindhoven Centraal', 'Venlo', 'Roosendaal',
  'Vlissingen', 'Leiden Centraal', 'Haarlem', 'Heemstede-Aerdenhout', 'Schiphol Airport', 'Amsterdam Centraal', 'Utrecht Centraal',
  'Lelystad Centrum', 'Rotterdam Blaak', 'Rotterdam Zuid', 'Rotterdam Lombardijen', 'Barendrecht', 'Zwijndrecht', 'Bergen op Zoom',
  'Helmond',
];
/** Meer sporen heeft Delft niet. */
const SPOREN = ['één', 'twee', 'drie', 'vier'];
/** Hiermee eindigt altijd een zin. */
const SLOT = [
  'Blijft u achter de witte lijn tot de trein stilstaat', 'Wilt u instappen', 'De deuren gaan bijna dicht',
  ...SPOREN.map((spoor) => `vertrekt zo van spoor ${spoor}`),
  'Een prettige reis', 'Uitstappen kan aan de linkerkant', 'Uitstappen kan aan de rechterkant', 'Dit is het eindpunt van deze trein',
  'Denkt u bij het uitstappen aan uw spullen',
];
const MIDDEN = [
  ...SPOREN.flatMap((spoor) => [`Op spoor ${spoor} komt`, `De trein op spoor ${spoor} is`]),
  ...['Sprinter', 'Intercity'].map((soort) => `de ${soort} naar`), 'binnen', 'via', 'en',
  ...['Goedenacht', 'Goedemorgen', 'Goedemiddag', 'Goedenavond'].map((groet) => `${groet} en welkom in`),
  'We stoppen onder meer in', 'We komen zo aan in',
];

/** Een station klinkt aan het eind van een zin anders dan halverwege. */
const aanEind = (deel: string) => `${deel}.`;
const klein = (deel: string) => deel.toLowerCase();
const VRAAG = new Set(['Wilt u instappen', 'Denkt u bij het uitstappen aan uw spullen']);

/** Alles wat er ingesproken moet worden: hoe het heet, en wat de stem leest. Een komma houdt de toon omhoog. */
export const OPNAMES: readonly { naam: string; zeg: string }[] = [
  ...[...MIDDEN, ...STATIONS].map((deel) => ({ naam: klein(deel), zeg: `${deel},` })),
  ...STATIONS.map((deel) => ({ naam: aanEind(klein(deel)), zeg: aanEind(deel) })),
  ...SLOT.map((deel) => ({ naam: klein(deel), zeg: VRAAG.has(deel) ? `${deel}?` : aanEind(deel) })),
];

const NAMEN = new Set(OPNAMES.map(({ naam }) => naam));
/** De langste eerst: "Delft Campus" is geen "Delft". */
const DELEN = [...MIDDEN, ...STATIONS, ...SLOT].map(klein).sort((a, b) => b.length - a.length);
const [KOMMA_S, PUNT_S] = [0.1, 0.4];

/** Knipt een zin in ingesproken stukjes; null als er iets in staat wat niet is ingesproken. */
export function knipZin(spraak: string): Zinsdeel[] | null {
  const uit: Zinsdeel[] = [];
  let rest = klein(spraak).trim();
  while (rest) {
    const deel = DELEN.find((een) => rest.startsWith(een) && !/^[\p{L}\d-]/u.test(rest.slice(een.length)));
    if (!deel) return null;
    rest = rest.slice(deel.length);
    const [teken] = /^[.,?!]*/.exec(rest)!;
    rest = rest.slice(teken.length).trimStart();
    const slot = /[.?!]/.test(teken);
    uit.push({ naam: slot && NAMEN.has(aanEind(deel)) ? aanEind(deel) : deel, rust: slot ? PUNT_S : teken ? KOMMA_S : 0 });
  }
  return uit.length > 0 ? uit : null;
}
