import { boekGeld, euro, type Dag } from './dag';

export const klussen = {
  Diefstal: { doel: 'Het gouden horloge', kans: 20, buit: 800, boete: 1200 },
  Inbraak: { doel: 'Villa Maanlicht', kans: 40, buit: 2500, boete: 3500 },
  Overval: { doel: 'De Sterrenbank', kans: 60, buit: 5500, boete: 6500 },
} as const;
export type Klus = keyof typeof klussen;
export const risico = (d: Dag, klus: Klus) => Math.min(95, klussen[klus].kans + Math.floor(d.spanning / 3));

export function pauze(d: Dag) {
  if (d.spanning >= 80) return 'Je spanning is te hoog. Speel verder in Delft totdat die onder 80% zakt.';
  if (d.energie < 20 || d.honger >= 85) return 'Eet iets of rust uit via Mijn leven → Thuis.';
  return '';
}

export function waag(d: Dag, klus: Klus, worp: number): Dag {
  if (d.vak !== 'Crimineel' || pauze(d)) return d;
  if ((klus === 'Inbraak' && d.misdaden < 1) || (klus === 'Overval' && d.misdaden < 3)) return d;
  const { buit, boete } = klussen[klus];
  const betrapt = worp * 100 < risico(d, klus);
  const winst = betrapt ? -boete : buit;
  const aantal = d.misdaden + (betrapt ? 0 : 1);
  return boekGeld({
    ...d, spanning: Math.min(100, d.spanning + (betrapt ? 55 : 25)), energie: d.energie - 20,
    misdaden: aantal, gepakt: d.gepakt + (betrapt ? 1 : 0), buit: d.buit + winst,
    ervaring: { ...d.ervaring, Crimineel: Math.min(4, aantal) },
    uitslag: betrapt ? 'Betrapt bij ' + klus.toLowerCase() + '! Boete ' + euro(boete) : klus + ' gelukt! Buit ' + euro(buit),
  }, winst, betrapt ? 'Boete' : klus);
}
