import type { Indeling } from '../../indeling/typen';
import { ZAKEN } from '../../indeling/zaken';
import { bol, vak } from '../../product/pen';
import type { Werk } from '../koeling';

/** Midden van de klok op de achterwand, of niets als daar geen plek is. */
export function klokplek({ soort, breed, diep, hoog, meubels, zijdeur }: Indeling) {
  const balie = meubels.find((meubel) => meubel.soort === 'toonbank');
  if (!ZAKEN[soort].eten?.klok || !balie || !meubels.some((meubel) => meubel.soort === 'bank')) return null;
  if (zijdeur) return { x: 0.2, y: hoog - 0.95, z: -diep + 0.075, straal: 0.42 };
  const x = (-breed / 2 + balie.x - balie.breed / 2) / 2;
  return { x, y: hoog - 0.95, z: -diep + 0.075, straal: 0.42 };
}

/** Grote ronde klok boven de zithoek. De wijzers draaien los mee met de echte tijd. */
export function bouwWandklok({ bouw, vel }: Werk, indeling: Indeling) {
  const plek = klokplek(indeling);
  if (!plek) return;
  const plaat = vel.beeld('wandklok', 256, 256, (stift, b, h) => {
    vak(stift, '#1d1f22', 0, 0, b, h);
    bol(stift, '#f6f1e6', b / 2, h / 2, b * 0.44);
    for (let i = 0; i < 60; i++) {
      stift.save();
      stift.translate(b / 2, h / 2);
      stift.rotate((i * Math.PI) / 30);
      const uur = i % 5 === 0;
      vak(stift, '#1d1f22', uur ? -4 : -1.2, -b * 0.42, uur ? 8 : 2.4, uur ? 26 : 10);
      stift.restore();
    }
  });
  bouw.zet().schijf([plek.x, plek.y, plek.z], plek.straal, plaat, 40);
}
