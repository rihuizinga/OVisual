import { ruimte, type Punt } from './bouw';

export type Bestemming = Punt & { naam: string; hoek: number };
export type Plek = { naam: string; actie: string };
export interface Stuur {
  opzij: number; vooruit: number; draai: number; kijk: number; pauze: boolean;
  terug?: () => void;
  plat: boolean; doel?: Bestemming;
}

export const startZ = (techniek: boolean, stad: boolean) => stad ? (techniek ? 14 : -1.6) : 21;
export const buiten = (techniek: boolean, z: number) => z > (techniek ? 16 : 0);

const links = Math.PI / 2;
function naar(naam: string, x: number, z: number, hoek = 0): Bestemming {
  return { naam, x, z, hoek };
}
export const school = [
  naar('Medewerkerskamer', 9, -51), naar('Aula', 10, -40),
  naar('Kapel', -10, -29, links), naar('Lab', 9, -29),
  naar('Muziek', -7, -23), naar('Robotica', 9, -23, Math.PI),
  naar('Leslokaal', -11, -17, links), naar('Bibliotheek', 7, -17),
  naar('Centrale hal', 0, -4), naar('Schoolplein', 0, 21),
];
export const reparatie = [
  naar('Werkplaats', -11, 5, links), naar('Binnenplaats', 0, 5, links), naar('Pootstraat', 0, 21),
];

export function waar(p: Punt, techniek: boolean): Plek {
  if (techniek) return {
    naam: p.z > 16 ? 'Pootstraat' : p.x < -4 ? 'Werkplaats' : 'Binnenplaats',
    actie: p.x < -10 && Math.abs(p.z - 5) < 2 ? 'Radio repareren' : '',
  };
  const naam = ruimte(p);
  const actie = naam === 'Medewerkerskamer' && Math.hypot(p.x - 9, p.z + 52) < 2.5 ? 'Koffiepauze' :
    naam === 'Leslokaal' && p.x < -10 ? 'Voor de klas' :
    naam === 'Aula' && Math.hypot(p.x - 10, p.z + 41.5) < 3 ? 'Broodje kopen' :
    naam === 'Kapel' && p.x < -8 ? 'Even uitrusten' :
    naam === 'Bibliotheek' && p.x > 5 ? 'Boek lezen' :
    naam === 'Robotica' && p.x > 4 ? 'Robot besturen' :
    naam === 'Muziek' && p.x < -4 ? 'Maat vullen' :
    naam === 'Lab' && p.x > 4 ? 'Licht mengen' : '';
  return { naam, actie };
}
