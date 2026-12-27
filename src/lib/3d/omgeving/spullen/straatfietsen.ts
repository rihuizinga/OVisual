import type { Straatfiets } from '../../fiets/parkeren/straatrij';
import { FIETSSOORTEN } from '../../fiets/vorm/soorten';
import type { Brugrand } from '../straat/kaart/brugranden';
import { toeval } from '../pand/uiterlijk/toeval';
import type { Ding } from './plaats';

/** Zoveel ruimte krijgt een fiets langs de leuning, en zo ver staat hij ervandaan. */
const [LANGS_M, VAN_RAND_M] = [2.3, 0.42];
const BEZET = 0.55;
/** Plekken in een rek, de afstand ertussen, en hoe vol het is. */
const [REKPLEKKEN, TUSSEN_M, REK_BEZET] = [7, 0.46, 0.85];
/** Een fiets leunt een beetje tegen de reling. */
const LEUNT = 0.12;
const SOORTEN = ['stadsfiets', 'stadsfiets', 'stadsfiets', 'sportfiets', 'moederfiets'] as const;

/** Zet hier en daar een fiets tegen de brugleuning. Waar er een staat is verzonnen; de kaart kent alleen rekken. */
export function zetBrugfietsen(randen: readonly Brugrand[]): Ding[] {
  return randen.flatMap(({ a, b }) => {
    const lengte = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [rx, rz] = [(b[0] - a[0]) / lengte, (b[1] - a[1]) / lengte];
    const naam = `brug ${a[0].toFixed(1)} ${a[1].toFixed(1)}`;
    return Array.from({ length: Math.floor(lengte / LANGS_M) }, (_, i): Ding | null => {
      if (toeval(naam, i) > BEZET) return null;
      const s = (i + 0.5) * LANGS_M + (toeval(naam, i + 50) - 0.5) * 0.3;
      return {
        soort: 'brugfiets', x: a[0] + rx * s + rz * VAN_RAND_M, y: 0,
        z: a[1] + rz * s - rx * VAN_RAND_M, hoek: Math.atan2(rx, -rz), hard: true,
      };
    }).filter((ding) => ding !== null);
  });
}

/** Soort en kleur, bij dezelfde plek altijd dezelfde. */
function uiterlijk(id: string): Pick<Straatfiets, 'id' | 'type' | 'kleur'> {
  const type = SOORTEN[Math.floor(toeval(id, 1) * SOORTEN.length) % SOORTEN.length]!;
  const { kleuren } = FIETSSOORTEN[type];
  return { id, type, kleur: kleuren[Math.floor(toeval(id, 2) * kleuren.length) % kleuren.length]! };
}

/** De fietsen in een rek, met hun voorwiel in de beugel. */
function inRek({ x, y, z, hoek }: Ding, naam: string): Straatfiets[] {
  const [sin, cos] = [Math.sin(hoek), Math.cos(hoek)];
  return Array.from({ length: REKPLEKKEN }, (_, i) => i).flatMap((i): Straatfiets[] => {
    const id = `${naam} ${i}`;
    if (toeval(id, 0) > REK_BEZET) return [];
    const [opzij, vooruit] = [(i - (REKPLEKKEN - 1) / 2) * TUSSEN_M + toeval(id, 3) * 0.05, (i % 2) * 0.12];
    return [{ ...uiterlijk(id), x: x - cos * opzij + sin * vooruit, y, z: z - sin * opzij - cos * vooruit, hoek, helling: 0.03 }];
  });
}

/** Alle fietsen op straat die iemand er heeft neergezet: in rekken en tegen brugleuningen. */
export function naarStraatfietsen(dingen: readonly Ding[]): Straatfiets[] {
  return dingen.flatMap((ding) => {
    const naam = `${ding.soort} ${ding.x.toFixed(1)} ${ding.z.toFixed(1)}`;
    if (ding.soort === 'fietsenrek') return inRek(ding, naam);
    if (ding.soort !== 'brugfiets') return [];
    const { x, y, z, hoek } = ding;
    return [{ ...uiterlijk(naam), x, y, z, hoek: hoek + Math.PI, helling: LEUNT }];
  });
}
