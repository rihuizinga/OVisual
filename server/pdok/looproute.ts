import type { Coordinaat, Looproute, Plattegrond } from '../../src/services/ov/types.ts';
import { zelfdeSpoor } from '../../src/lib/spoor.ts';
import { afstandKm } from '../../src/lib/afstand.ts';
import { zoekLooproute, type Halteplek } from '../osm/looproute.ts';
import { niveauVan } from '../osm/spoornummers.ts';
import { haalPlattegrond, maakPadnet, perronniveau, treinsporen } from './plattegrond.ts';

const MAX_TOT_PERRON_M = 12;

function dichtstbijzijndPerron(plek: Coordinaat, perrons: [number, number][][]): [number, number][] | null {
  let beste: { perron: [number, number][]; meters: number } | null = null;
  for (const perron of perrons) {
    perron.forEach(([lat, lng], i) => {
      const [a, b] = perron[(i + 1) % perron.length]!;
      // Lange randen hebben weinig punten, dus kijk ook ertussen.
      for (let t = 0; t < 1; t += 0.02) {
        const meters = afstandKm(plek, { lat: lat + (a - lat) * t, lng: lng + (b - lng) * t }) * 1000;
        if (meters < (beste?.meters ?? MAX_TOT_PERRON_M)) beste = { perron, meters };
      }
    });
  }
  return (beste as { perron: [number, number][] } | null)?.perron ?? null;
}

function plekVan(spoor: string, { nummers, perrons }: Plattegrond): Halteplek | null {
  const nummer = nummers.find((bord) => bord.soort === 'trein' && zelfdeSpoor(bord.nummer, spoor));
  if (!nummer) return null;
  const perron = dichtstbijzijndPerron(nummer.plek, perrons.filter(({ soort }) => soort === 'trein').map(({ vlak }) => vlak));
  return perron && { ...nummer.plek, niveau: niveauVan(nummer.plek) ?? perronniveau({ nummers, perrons }), perron };
}

export async function haalLooproute(station: string, van: string, naar: string, zonderTrappen: boolean): Promise<Looproute | null> {
  const plattegrond = await haalPlattegrond(station);
  if (!plattegrond) return null;
  const [begin, eind] = [plekVan(van, plattegrond), plekVan(naar, plattegrond)];
  if (!begin || !eind) return null;
  return zoekLooproute(maakPadnet(plattegrond), begin, eind, zonderTrappen, treinsporen(plattegrond));
}
