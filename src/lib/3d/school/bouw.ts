import type { Vorm } from '../station/basis/vormen';

/**
 * Hiermee bouw je een school. Een kleur is `#rrggbb`, een stof zoals `baksteen`, of een stof met een tint zoals `stuc#f3eee2`. Met `geen`
 * komt er alleen iets op de plattegrond en in de weg te staan; de echte vorm teken je dan met `vorm`.
 */
export interface Bouw {
  blok(x: number, y: number, z: number, breedte: number, hoogte: number, diepte: number,
    kleur: string, vast?: boolean, rotY?: number, rotZ?: number): void;
  tekst(x: number, y: number, z: number, breedte: number, hoogte: number, tekst: string,
    kleur: string, achtergrond: string, rotY?: number): void;
  /** Vorm uit dezelfde set als het station. `naam` staat voor het model: dat maken we één keer. */
  vorm(naam: string, maak: () => Vorm[], x: number, y: number, z: number, rotY?: number): void;
  /** Straatboom, dezelfde als overal in de stad. */
  boom(x: number, z: number, jong?: boolean): void;
  /** Geparkeerde fiets, dezelfde als overal in de stad. `hoek` 0 wijst naar -z. */
  fiets(x: number, z: number, hoek: number): void;
  /** Hier binnen brandt het licht en komt de zon niet. */
  ruimte(x: number, z: number, breedte: number, diepte: number, hoogte: number, rotY?: number): void;
}

/** Dezelfde bouw, maar dan verschoven en gedraaid. Zo teken je een kamer één keer en zet je hem overal neer. */
export function draai(b: Bouw, x0: number, z0: number, ry = 0, y0 = 0): Bouw {
  const [c, s] = [Math.cos(ry), Math.sin(ry)];
  const naar = (x: number, z: number) => [x0 + x * c + z * s, z0 - x * s + z * c] as const;
  return {
    blok(x, y, z, w, h, d, kleur, vast, r = 0, rz) {
      const [a, e] = naar(x, z);
      b.blok(a, y + y0, e, w, h, d, kleur, vast, ry + r, rz);
    },
    tekst(x, y, z, w, h, tekst, kleur, achtergrond, r = 0) {
      const [a, e] = naar(x, z);
      b.tekst(a, y + y0, e, w, h, tekst, kleur, achtergrond, ry + r);
    },
    vorm(naam, maak, x, y, z, r = 0) {
      const [a, e] = naar(x, z);
      b.vorm(naam, maak, a, y + y0, e, ry + r);
    },
    boom(x, z, jong) {
      b.boom(...naar(x, z), jong);
    },
    fiets(x, z, hoek) {
      b.fiets(...naar(x, z), hoek - ry);
    },
    ruimte(x, z, breed, diep, hoog, r = 0) {
      const [a, e] = naar(x, z);
      b.ruimte(a, e, breed, diep, hoog, ry + r);
    },
  };
}
