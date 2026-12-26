import { heeftBureau, type Houding, type Werkstand } from '../logica/status.ts';
import { passend, tekst } from './maten.ts';
import { naambord, rolnaam, uiterlijkVan } from './rollen.ts';

/** Grotere letters dan dit horen bij de telefoon; daar past geen derde regel. Wat iemand doet, staat dan op het bord. */
const SMAL = 30;
const ELDERS: Partial<Record<Houding, string>> = {
  wacht: 'Zit op de bank',
  koffie: 'Drinkt koffie',
  overlegt: 'Aan grote tafel',
  bewaart: 'Bij de kast',
};
function bordje(regels: string[], maat: number, breed: number, grijs: boolean): string {
  const [vlak, inkt] = grijs ? ['#e9e4db', '#4a4f5c'] : ['#ffffff', '#0b1b4d'];
  const midden = `text-anchor="middle" fill="${inkt}"`;
  const zinnen = regels.map((zin, i) => {
    const past = passend(zin, breed - maat * 0.2, maat * (i ? 0.97 : 1.05));
    return tekst(past, 0, maat * (i + 1), maat, i ? midden : `${midden} font-weight="700"`);
  });
  return `<rect x="${-breed / 2}" y="0" width="${breed}" height="${hoogte(regels, maat)}" rx="${maat * 0.3}" fill="${vlak}"
      stroke="#003082" stroke-width="2.5"/>${zinnen.join('')}`;
}
const hoogte = (regels: string[], maat: number) => maat * (regels.length + 0.35);

/** De voornaam boven en de rol eronder; zo blijven de letters ook op een telefoon groot genoeg. */
function regelsVan(rol: string): string[] {
  const { naam } = uiterlijkVan(rol);
  return naam === rol ? [rol] : [naam, rolnaam(rol)];
}

/** Eén regel boven het hoofd van wie niet aan het eigen bureau zit. Op dat bureau staat al wat iemand doet. */
export function naambordje({ rol, houding }: Werkstand, maat: number, thuis: boolean): string {
  const regels = [heeftBureau(rol) ? uiterlijkVan(rol).naam : naambord(rol)];
  const breed = regels[0]!.length * maat * 0.58 + maat * 0.8;
  return `<g class="naambordje" ${thuis ? 'visibility="hidden"' : ''} transform="translate(0 ${-212 - hoogte(regels, maat)})">
    ${bordje(regels, maat, breed, houding === 'onbekend')}</g>`;
}

/** Het naambord op het bureau. Zo horen persoon, bureau en naam zichtbaar bij elkaar, ook als de stoel leeg is. */
export function bureaubord(rol: string, stand: Werkstand | undefined, maat: number, breed: number): string {
  const zin = stand ? (stand.elders ? 'Eigen computer' : (ELDERS[stand.houding] ?? stand.zin)) : 'Nog niet begonnen';
  const regels = maat > SMAL ? regelsVan(rol) : [...regelsVan(rol), zin];
  const grijs = !stand || stand.houding === 'onbekend';
  return `<g transform="translate(0 ${maat > SMAL ? -82 : -88})">${bordje(regels, maat, breed, grijs)}</g>`;
}
