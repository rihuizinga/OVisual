import type { Navigatie, Plaats, Vloersoort } from './typen';

/** Zo ver voor je uit kijk je of er iets staat, en zo ver erna moet je weer rechtdoor kunnen. */
const [VOORUIT_M, ERNA_M] = [1.5, 0.7];
/** Zoveel buig je hooguit af. Kom je er dan nog niet langs, dan is het een muur en loop je gewoon door zoals je stuurt. */
const SCHUIN = [0.2, 0.4, 0.65, 0.95, 1.3];
/** Zoveel van de weg moet echt lukken. */
const VRIJ = 0.97;
/** Zo vlug buig je af, en zo vlug weer terug. */
const [ERIN, ERUIT] = [14, 7];
/** Pas als je zoveel verder bent of anders stuurt, kijken we opnieuw: zoeken kost tijd. Is het vrij voor je, dan kan dat nog later. */
const [OPNIEUW_M, NA_VRIJ_M, OPNIEUW_RAD] = [0.25, 0.6, 0.04];
/** Hier staat precies vast waar je loopt. */
const VAST: ReadonlySet<Vloersoort> = new Set<Vloersoort>(['trap', 'roltrap', 'lift', 'deur']);

interface Stap {
  hoek: number;
  sec: number;
  /** Stuur je nu zelf, te voet? Een rolstoel stuur je zelf ergens omheen. */
  stuurt: boolean;
}

/** Kom je er in een rechte lijn, zonder ergens langs te schuiven? */
function lukt(navigatie: Navigatie, van: Plaats, hoek: number, ver: number): Plaats | null {
  const [x, z] = [Math.sin(hoek), -Math.cos(hoek)];
  const na = navigatie.stap(van, x * ver, z * ver);
  return (na.x - van.x) * x + (na.z - van.z) * z >= ver * VRIJ ? na : null;
}

/** Loop je op een bank, kolom of prullenbak af, dan buig je er op tijd omheen in plaats van ertegenaan te botsen. */
export function maakOntwijk() {
  let bij = 0;
  let gezocht: { x: number; z: number; hoek: number; doel: number; tot: number } | null = null;

  function zoek(navigatie: Navigatie, stand: Plaats, hoek: number): number {
    // Ging je al links, dan blijf je links gaan.
    const eerst = bij < 0 ? -1 : 1;
    for (const schuin of SCHUIN) {
      for (const kant of [eerst, -eerst]) {
        const na = lukt(navigatie, stand, hoek + schuin * kant, VOORUIT_M);
        // Pas als je verder komt dan zonder afbuigen, ben je er echt langs.
        if (na && lukt(navigatie, na, hoek, ERNA_M + VOORUIT_M * (1 - Math.cos(schuin)))) return schuin * kant;
      }
    }
    return 0;
  }

  /** Geeft de kant die je voeten op gaan als je `hoek` op stuurt. Je blijft kijken waar je heen stuurt. */
  return (navigatie: Navigatie, stand: Plaats, { hoek, sec, stuurt }: Stap): number => {
    if (!stuurt) [bij, gezocht] = [0, null];
    if (!stuurt) return hoek;
    const vloer = navigatie.vloerBij(stand);
    if (!vloer || VAST.has(vloer.soort)) gezocht = { x: stand.x, z: stand.z, hoek, doel: 0, tot: 0 };
    else if (!gezocht || Math.abs(hoek - gezocht.hoek) > OPNIEUW_RAD
      || Math.hypot(stand.x - gezocht.x, stand.z - gezocht.z) > gezocht.tot) {
      const vrij = lukt(navigatie, stand, hoek, VOORUIT_M) !== null;
      gezocht = { x: stand.x, z: stand.z, hoek, doel: vrij ? 0 : zoek(navigatie, stand, hoek), tot: vrij ? NA_VRIJ_M : OPNIEUW_M };
    }
    const { doel } = gezocht;
    bij += (doel - bij) * (1 - Math.exp(-sec * (Math.abs(doel) > Math.abs(bij) ? ERIN : ERUIT)));
    if (Math.abs(bij) < 0.005) bij = 0;
    return hoek + bij;
  };
}
