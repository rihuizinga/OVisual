import { BORDLETTER } from '../../../borden/tekenSpoorbord';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { doos } from '../../basis/vormen';
import { STAAL, WIT } from '../../onderdelen/verven';
import { TUSSEN_Y } from '../plan';
import { ACHTER, HAAKWAND, KAART } from './winkel';

/** Vaste prijzen zoals NS ze in december 2026 op de pagina over Fiets & Service noemt, zonder materiaal. */
export const PRIJZEN: readonly (readonly [string, readonly (readonly [string, string])[]])[] = [
  ['Banden & wielen', [['Reparatie band', '19,50'], ['Vervangen band', '18,00']]],
  ['Versnellingen', [['Vervangen versnelling', '19,50'], ['Afstellen versnelling', '11,00']]],
  ['Remmen', [['Vervangen remblokken', '11,50'], ['Vervangen remkabel', '18,00'], ['Afstellen remmen', '11,00']]],
  ['Aandrijving', [['Spannen en smeren ketting', '15,00'], ['Vervangen ketting', '28,00']]],
  ['Verlichting', [['Vervangen verlichting', '11,50']]],
  ['Onderhoud', [['Onderhoudsbeurt', '42,00']]],
];
const BLAUW = '#1f7ea6';
const [BREED, HOOG] = [320, 800];

function teken(stift: CanvasRenderingContext2D) {
  stift.fillStyle = '#f2f3f1';
  stift.fillRect(0, 0, BREED, HOOG);
  stift.fillStyle = BLAUW;
  stift.fillRect(0, 0, BREED, 150);
  stift.fillStyle = '#c3dbe5';
  stift.fillRect(228, 172, 72, 600);
  const zet = (tekst: string, x: number, y: number, letter: string, kleur: string) => {
    stift.font = `${letter} ${BORDLETTER}`;
    stift.fillStyle = kleur;
    stift.fillText(tekst, x, y);
  };
  stift.textBaseline = 'alphabetic';
  stift.textAlign = 'left';
  zet('Basisreparatiekaart', 20, 74, '700 28px', '#ffffff');
  zet('Zonder materiaal en onderdelen', 20, 112, '500 16px', '#ffffff');
  let y = 200;
  for (const [kop, regels] of PRIJZEN) {
    zet(kop, 20, y, '700 22px', BLAUW);
    for (const [wat, prijs] of regels) {
      y += 27;
      zet(wat, 20, y, '500 15px', '#22272b');
      zet(`€ ${prijs}`, 236, y, '600 15px', BLAUW);
    }
    y += 44;
  }
}

/** Staand bord met wat een reparatie kost. */
export function zetPrijskaart(plaats: Bouwplaats, y: number) {
  const [v, u] = KAART;
  plaats.lak(doos([0.68, 1.62, 0.04], [v, y + 0.04, u], WIT), doos([0.7, 0.05, 0.34], [v, y, u], STAAL));
  const beeld = plaats.borden.beeld('reparatiekaart', BREED, HOOG, teken);
  plaats.borden.hang('onder', beeld, [0.64, 1.6], { x: v, y: y + 0.85, z: u - 0.026, graden: 0 });
}

/** De naam op de blauwe band boven de haakwand. */
export function hangNaam(plaats: Bouwplaats) {
  const beeld = plaats.borden.beeld('fiets en service', 1500, 46, (stift) => {
    stift.fillStyle = '#1689b4';
    stift.fillRect(0, 0, 1500, 46);
    stift.fillStyle = '#ffffff';
    stift.textBaseline = 'middle';
    stift.font = `700 32px ${BORDLETTER}`;
    stift.fillText('Fiets & Service', 560, 25);
  });
  const plek = { x: (HAAKWAND.van + HAAKWAND.tot) / 2, y: TUSSEN_Y + HAAKWAND.hoog + 0.17, z: ACHTER[0][1] - 0.19, graden: 0 };
  plaats.borden.hang('onder', beeld, [HAAKWAND.tot - HAAKWAND.van, 0.33], plek);
}
