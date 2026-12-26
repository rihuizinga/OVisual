import type { Bouwplaats } from '../basis/bouwplaats';
import { DONKERSTAAL } from '../onderdelen/verven';
import { BORDLETTER } from '../../borden/tekenSpoorbord';
import type { Pandmaat, Winkelpand } from './pand';
import type { Inrichting, Zaak } from './zaak';

interface Ruimte {
  plaats: Bouwplaats;
  maat: Pandmaat;
  pand: Winkelpand;
  zaak: Zaak;
  /** Halve breedte waarbinnen spullen passen. */
  half: number;
}

const SCHAP_DIEP = 0.46;
/** Zo diep blijft de ingang vrij. */
const ENTREE_M = 1.5;

/** Zet zoveel exemplaren naast elkaar als er passen tussen twee grenzen. */
function rij(van: number, tot: number, breed: number, zet: (opzij: number) => void) {
  const aantal = Math.floor((tot - van) / breed + 0.01);
  const begin = (van + tot) / 2 - ((aantal - 1) * breed) / 2;
  for (let i = 0; i < aantal; i++) zet(begin + i * breed);
}

/** Gangpaden met schappen aan twee kanten, haaks op de voorkant. */
function gangpaden({ maat, pand: { diep } }: Ruimte, van: number, tot: number) {
  rij(van, tot, 2.1, (opzij) =>
    rij(ENTREE_M + 0.3, diep - 1.7, 1.82, (d) => {
      maat.zet('schap', d, opzij - SCHAP_DIEP / 2, -90);
      maat.zet('schap', d, opzij + SCHAP_DIEP / 2, 90);
    }),
  );
}

const zijwand = ({ maat, half, pand: { diep } }: Ruimte, kant: 1 | -1, naam = 'schap') =>
  rij(ENTREE_M, diep - 1.2, 1.82, (d) => maat.zet(naam, d, kant * (half - 0.3), -kant * 90));

function supermarkt(ruimte: Ruimte) {
  const { maat, half, pand } = ruimte;
  rij(-half, half, 1.2, (opzij) => maat.zet('koeling', pand.diep - 0.5, opzij));
  zijwand(ruimte, -1);
  gangpaden(ruimte, -half + 1.2, half - 4.2);
  maat.zet('toonbank', 3, half - 1.7);
  maat.zet('hanglampen', 2.9, half - 1.7, 0, pand.hoog);
  for (const d of [0.9, 1.75]) maat.zet('zelfscan', d, half - 0.4, -90);
  maat.zet('presentatietafel', 2.1, 0.2);
}

function kiosk(ruimte: Ruimte) {
  const { maat, half, pand } = ruimte;
  maat.zet('toonbank', pand.diep - 2.3, 0.4);
  maat.zet('hanglampen', pand.diep - 2.3, 0.4, 0, pand.hoog);
  rij(-half, half, 1.82, (opzij) => maat.zet('schap', pand.diep - 0.3, opzij));
  rij(ENTREE_M - 0.4, pand.diep - 1.4, 1.2, (d) => maat.zet('koeling', d, -half + 0.4, 90));
  zijwand(ruimte, 1);
  borden(ruimte, 0.4);
}

function koffie(ruimte: Ruimte) {
  const { maat, half, pand } = ruimte;
  const bar = Math.min(half - 1.6, 1.8);
  maat.zet('toonbank', pand.diep - 2.3, bar);
  if (half > 4.4) maat.zet('toonbank', pand.diep - 2.3, bar - 2.95);
  maat.zet('hanglampen', pand.diep - 2.3, bar, 0, pand.hoog);
  maat.zet('koeling', pand.diep - 0.5, -half + 0.7);
  borden(ruimte, bar);
  rij(1.2, pand.diep - 1.6, 1.7, (d) => maat.zet('cafetafel', d, -half + 0.9, 90));
}

function grill(ruimte: Ruimte) {
  const { maat, half, pand } = ruimte;
  rij(-half + 0.1, half - 0.1, 2.95, (opzij) => maat.zet('toonbank', 2.9, opzij));
  rij(-half, half, 1.2, (opzij) => maat.zet('koeling', pand.diep - 0.5, opzij));
  maat.zet('hanglampen', 2.8, 0, 0, pand.hoog);
  borden(ruimte, 0, 3.5, 2.15);
}

function automatiek({ maat, half, pand }: Ruimte) {
  rij(-half, half, 1.32, (opzij) => maat.zet('automatiekwand', pand.diep - 0.35, opzij));
}

function balie(ruimte: Ruimte) {
  const { maat, half, pand } = ruimte;
  rij(-half + 0.2, half - 0.2, 2.75, (opzij) => maat.zet('servicebalie', pand.diep - 2.2, opzij));
  maat.zet('kaartautomaat', 1.6, -half + 0.4, 90);
  maat.zet('stalenBank', 1.7, half - 0.4, -90);
}

function schappen(ruimte: Ruimte) {
  const { maat, half, pand } = ruimte;
  rij(-half, half, 1.82, (opzij) => maat.zet('schap', pand.diep - 0.3, opzij));
  for (const kant of [1, -1] as const) zijwand(ruimte, kant);
  maat.zet('toonbank', pand.diep - 2, half - 2);
  maat.zet('hanglampen', pand.diep - 2, half - 2, 0, pand.hoog);
  rij(ENTREE_M + 0.6, pand.diep - 1.2, 1.7, (d) => maat.zet('presentatietafel', d, -half * 0.3));
}

function bloemen(ruimte: Ruimte) {
  const { maat, half, pand } = ruimte;
  for (const d of [1.1, 2.6, 4.1]) if (d < pand.diep - 1.5) maat.zet('bloemen', d, -half + 1, 90);
  maat.zet('bloemen', 1.2, half - 1.1);
  maat.zet('toonbank', pand.diep - 1.6, half - 1.7);
  maat.zet('hanglampen', pand.diep - 1.6, half - 1.7, 0, pand.hoog);
}

/** Soorten eten en drinken, zonder prijzen: die kennen we niet. */
const KAARTEN: Partial<Record<Inrichting, readonly string[]>> = {
  koffie: ['Koffie', 'Cappuccino', 'Espresso', 'Thee', 'Warme chocola'],
  kiosk: ['Koffie', 'Thee', 'Broodjes', 'Frisdrank', 'Tijdschriften'],
  grill: ['Broodje', 'Schotel', 'Wrap', 'Friet', 'Frisdrank'],
};

/** Drie verlichte borden boven de toonbank met wat er te koop is. */
function borden({ plaats, maat, zaak, pand }: Ruimte, midden: number, diep = pand.diep - 0.05, onder = 2.0) {
  const beeld = plaats.borden.beeld(`kaart ${zaak.inrichting} ${zaak.vlak}`, 200, 140, (stift) => {
    stift.fillStyle = '#1e2326';
    stift.fillRect(0, 0, 200, 140);
    stift.fillStyle = zaak.vlak;
    stift.fillRect(0, 0, 200, 12);
    stift.fillStyle = '#f4efe4';
    stift.textBaseline = 'middle';
    stift.font = `500 18px ${BORDLETTER}`;
    KAARTEN[zaak.inrichting]?.forEach((regel, i) => stift.fillText(regel, 12, 30 + i * 23));
  });
  for (const opzij of [-1.15, 0, 1.15]) {
    plaats.lak(maat.blok([1.12, 0.8, 0.05], [diep, onder, midden + opzij], DONKERSTAAL));
    const [x, z] = maat.op(diep - 0.032, midden + opzij);
    plaats.borden.hang(pand.laag, beeld, [1.05, 0.735], { x, y: pand.y + onder + 0.4, z, graden: pand.graden });
  }
}

const INRICHTINGEN: Record<Inrichting, (ruimte: Ruimte) => void> = {
  supermarkt,
  kiosk,
  koffie,
  automatiek,
  grill,
  balie,
  bloemen,
  boeken: schappen,
  winkel: schappen,
};

/** Zet de spullen van een zaak neer; de ingang en het pad naar de toonbank blijven vrij. */
export function richtZaakIn(plaats: Bouwplaats, pand: Winkelpand, maat: Pandmaat, zaak: Zaak) {
  INRICHTINGEN[zaak.inrichting]({ plaats, pand, maat, zaak, half: pand.breed / 2 - 0.15 });
}
