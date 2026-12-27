import { product } from '@/lib/winkel/producten';
import { DOEK_BLAUW, GEELGROEN, GRIJS_LAKEN, HOUT, OKER, PIJPHOUT, ROOD, UNIFORM } from '../kleuren';
import { STOF, type Stof, type Verf } from '../vorm/typen';
import type { Soort } from './maten';

/** Eén vak op tafel: hoe het eruitziet, en welk product je eruit koopt. Zonder product is de prijs geschat en kun je het niet kopen. */
interface Vak {
  verf: Verf;
  waar: string | number;
}

const ligt = (stof: Stof, { kleur }: Pick<Verf, 'kleur'>, waar: Vak['waar']): Vak => ({ verf: { kleur, stof }, waar });
const [APPELROOD, CITROENGEEL] = [{ kleur: [150, 40, 36] }, { kleur: [206, 172, 66] }] as const;
const { fruit, kaas, brood, stapel, wafel } = STOF;

/** Wat er in de vakken op tafel ligt, van links naar rechts voor de klant. In het zesde vak staat de weegschaal. */
export const VAKKEN: Readonly<Record<Soort, readonly Vak[]>> = {
  groente: [
    ligt(fruit, { kleur: [202, 112, 44] }, 'sinaasappel'), ligt(fruit, { kleur: [158, 160, 74] }, 'peer'),
    ligt(fruit, APPELROOD, 'appel'), ligt(fruit, CITROENGEEL, 'appel'), ligt(fruit, { kleur: [104, 134, 62] }, 'appel'),
  ],
  kaas: [
    ligt(kaas, CITROENGEEL, 'jonge-kaas'), ligt(kaas, OKER, 'oude-kaas'), ligt(kaas, CITROENGEEL, 'jonge-kaas'),
    ligt(kaas, APPELROOD, 'jonge-kaas'), ligt(kaas, OKER, 'oude-kaas'),
  ],
  brood: [
    ligt(brood, OKER, 'heel-brood'), ligt(fruit, PIJPHOUT, 'krentenbol'), ligt(wafel, { kleur: [176, 112, 52] }, 'stroopwafel'),
    ligt(brood, HOUT, 'heel-brood'), ligt(brood, PIJPHOUT, 'heel-brood'),
  ],
  stof: [
    ligt(stapel, DOEK_BLAUW, 500), ligt(stapel, GRIJS_LAKEN, 750), ligt(stapel, ROOD, 995), ligt(stapel, UNIFORM, 650),
    ligt(stapel, GEELGROEN, 500),
  ],
};

/** Wat het kost, in centen: op het kaartje staat altijd wat je ook echt betaalt. */
export const prijsVan = ({ waar }: Vak): number => (typeof waar === 'number' ? waar : product(waar).prijs);

/** Wat je aan een kraam kunt kopen: alles wat er op tafel ligt, elk product één keer. */
export const teKoop = (soort: Soort): string[] => [...new Set(VAKKEN[soort].flatMap(({ waar }) => (typeof waar === 'string' ? waar : [])))];
