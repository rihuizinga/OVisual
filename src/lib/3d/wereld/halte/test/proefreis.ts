import { vi } from 'vitest';
import { maakNavigatie, type RustigeNavigatie } from '@/lib/3d/navigatie';
import type { maakLandschap } from '@/lib/3d/rit/landschap';
import type { Stationswereld } from '@/lib/3d/station/typen';
import { laad, laadKaart } from '@/lib/3d/station/algemeen/proef/laad';
import { rekenHuid } from '@/lib/3d/trein/lak/huidbeelden';
import { omtrekVan } from '@/lib/3d/trein/plan/maakPlan';
import { proefdeel } from '@/lib/3d/trein/plan/proeftrein';
import { bouwTreinwereld } from '@/lib/3d/trein/treinwereld';
import { frontVan } from '@/lib/3d/trein/treinvorm';
import { bouwStationswereld } from '@/lib/3d/station/bouwStationswereld';
import kaart from '@/lib/3d/station/delft/testkaart.json';
import type { Etappe, Plattegrond, Stopmoment, TreinOpPerron, Vertrek } from '@/services/ov/types';
import { STIL } from '../../bediening';
import { maakZitten } from '../../gebruik/zitten';
import { maakSpeler, type Speler } from '../../speler';
import type { Plaats, Stand } from '../../typen';
import { maakHalte, type Halte } from '../halte';
import { maakMeerijden, type Meerijden } from '../meerijden';

/** Alleen voor tests: een hele reis van het echte Delft naar de echte kaart van Rotterdam, met een echte trein en een echte speler. */
export const START = Date.parse('2026-12-28T11:00:00Z');
export const [VERTREK_S, AANKOMST_S] = [130, 760];
const STAP_S = 0.1;
const [VAN, NAAR] = ['1', '3'];
const DELFT = kaart as unknown as Plattegrond;
const ROTTERDAM = laadKaart('RTD').plattegrond;

const iso = (sec: number) => new Date(START + sec * 1000).toISOString();
const stop = (halte: string, spoor: string, sec: number) =>
  ({ halteId: halte, halte, spoor, gepland: iso(sec), verwacht: iso(sec) }) as Stopmoment;
const rit = { rit: '1', naam: 'Sprinter', bestemming: 'Dordrecht', vervalt: false, spoor: VAN };
const VERTREK = { ...rit, richting: ROTTERDAM.station, gepland: iso(VERTREK_S), verwacht: iso(VERTREK_S) } as unknown as Vertrek;
const ETAPPE = {
  ritnummer: '1', vervoerder: 'NS', vertrek: stop('Delft', VAN, VERTREK_S), tussenstops: [], aankomst: stop('Rotterdam', NAAR, AANKOMST_S),
} as unknown as Etappe;

/** Een rechte lijn van station naar station en nog een stukje verder. */
function maakLijn() {
  const [a, b] = [DELFT.station, ROTTERDAM.station];
  const punten = Array.from({ length: 1101 }, (_, i): [number, number] =>
    [a.lat + ((b.lat - a.lat) * i) / 1000, a.lng + ((b.lng - a.lng) * i) / 1000]);
  return { punten, stops: [0, 1000] };
}

/** Een trein met de maten van NS, zonder tekening. */
export function bouwProeftrein(opzet: Parameters<typeof bouwTreinwereld>[1], type = 'sng_4') {
  const { vorm, romp, beeld, plan } = proefdeel(type);
  const pixels = { width: vorm.breedte, height: vorm.hoogte, data: new Uint8ClampedArray(vorm.breedte * vorm.hoogte * 4) } as ImageData;
  const voorwerk = { plan, vorm, romp, pixels, omtrek: omtrekVan(romp), front: frontVan(beeld), huid: rekenHuid({ pixels, vorm, plan }) };
  const deel = { beeld, pixels, vorm, rijtuigen: 4, romp, begin: 0, maak: vi.fn() };
  return bouwTreinwereld({ rompen: [deel], lengte: plan.lengte, voorwerk: new Map([[beeld, voorwerk]]) }, opzet);
}

/** Landschap zonder beeld, met wel het echte verloop van de baan. */
export const nepLandschap = ({ baan, begin }: Parameters<typeof maakLandschap>[0]) => ({
  plekOp: baan.stuk(0, baan.lengte, baan.plek(begin)).plekOp, midden: () => baan.plek(begin), donker: () => 0,
  vervaag() {}, ververs() {}, zorgVoor() {}, zetLampen() {}, opruimen: vi.fn(),
}) as unknown as ReturnType<typeof maakLandschap>;

interface Halteplek {
  station: Stationswereld;
  navigatie: RustigeNavigatie;
  halte: Halte;
}

/** Beide stations, met een halte die weet waar de trein heen gaat. */
function zetStations(bijBericht: (tekst: string) => void, inRolstoel: () => boolean, bijRit: (rit: Meerijden) => void) {
  const zetHalte = (station: Stationswereld, plattegrond: Plattegrond, navigatie: RustigeNavigatie): Halteplek => ({
    station, navigatie,
    halte: maakHalte({
      station, plattegrond, navigatie, loop: () => {}, bijBericht, inRolstoel,
      haalTrein: async () => ({ delen: [{ type: 'SNG' }] }) as TreinOpPerron,
      rit: { etappe: async (vertrek) => (vertrek === VERTREK ? ETAPPE : null), lijn: async () => maakLijn() },
      magMee: ({ spoor }) => straks.halte.kent(spoor),
      bijMeerijden(overdracht) {
        const toneel = {} as never;
        const bijOmroep = ({ tekst }: { tekst: string }) => bijBericht(tekst);
        bijRit(maakMeerijden({ overdracht, toneel, navigatie, basis: station.basis, bijOmroep, inRolstoel }));
      },
    }),
  });
  const delft = bouwStationswereld(DELFT, 'DT')!;
  const rotterdam = laad('RTD');
  const straks = zetHalte(rotterdam.station, ROTTERDAM, rotterdam.navigatie);
  return { begin: zetHalte(delft, DELFT, maakNavigatie(delft)), straks };
}

export function maakProefreis() {
  const berichten: string[] = [];
  const opzet = { klaar: true };
  let [sec, rijdt, sinds]: [number, Meerijden | null, number] = [0, null, 0];
  const { begin, straks } = zetStations((tekst) => berichten.push(tekst), () => speler.rijdt(), (rit) => (rijdt = rit));
  let hier = begin;
  hier.halte.zetVertrekken([VERTREK]);
  const speler: Speler = maakSpeler(hier.station.plekken.find(({ soort, sporen }) => soort === 'wachtplek' && sporen.includes(VAN))!);
  const zitten = maakZitten({ stoelen: () => (rijdt ?? hier.halte).zitplekken(), mensen: () => [], speler, navigatie: hier.navigatie });

  /** Zoals de wereld het doet: de trein neemt je mee, ook als je zit. */
  function neemMee({ plaats, draai }: { plaats: Plaats; draai: number }) {
    const [stoel, nieuw] = [speler.stoel(), { ...plaats, hoek: speler.stand().hoek + draai }];
    if (stoel) speler.gaZitten({ ...stoel, ...nieuw });
    else speler.verplaats(nieuw);
  }

  function stap() {
    const nu = START + sec * 1000;
    const ik = speler.stand();
    if (rijdt?.ververs(STAP_S, nu, ik, ik, opzet.klaar)) {
      const aankomst = rijdt.stop();
      rijdt.opruimen();
      hier = straks;
      rijdt = null;
      neemMee(straks.halte.ontvang(aankomst, nu)!);
    } else if (!rijdt) {
      const mee = hier.halte.ververs(STAP_S, nu, ik, ik);
      if (mee) neemMee(mee);
    }
    speler.ververs(STAP_S, STIL, 0, 5, { navigatie: hier.navigatie, landing: () => null, zweefhoogte: 45 });
    sec += STAP_S;
  }

  /** Speelt door tot `klaar`, of tot de tijd om is; geeft terug of het gelukt is. */
  async function tot(klaar: () => boolean, langst = 1200): Promise<boolean> {
    for (sinds = sec; sec - sinds < langst; ) {
      if (klaar()) return true;
      stap();
      // Laden en opzoeken gebeurt tussendoor.
      if (Math.round(sec * 10) % 10 === 0) await new Promise((verder) => setTimeout(verder));
    }
    return false;
  }

  /** Loopt erheen over de echte vloeren; geeft hoeveel meter er overblijft. */
  async function loop(doel: Stand): Promise<number> {
    const route = hier.navigatie.route(speler.stand(), doel, speler.rijdt() ? { rolstoel: true } : {});
    if (!route) return Infinity;
    speler.volg(route);
    await tot(() => !speler.onderweg(), 90);
    const { x, y, z } = speler.stand();
    return Math.hypot(x - doel.x, y - doel.y, z - doel.z);
  }

  /** Je staat op in het gangpad naast de stoel waar je nu bent; de trein kan intussen verder zijn. */
  const staOp = () => speler.staOp((rijdt ?? hier.halte).zitplekken()[0]!.gang);

  return {
    berichten, opzet, speler, zitten, staOp, tot, loop, straks,
    hier: () => hier, rijdt: () => rijdt,
    /** De app staat zo lang op de achtergrond: de tijd loopt door, maar er komt geen enkel beeld. */
    slaap: (duur: number) => void (sec += duur),
    /** Waar de speler in de trein is, los van waar die rijdt. */
    inTrein: () => (rijdt ? rijdt.trein : hier.halte.treinen().find(({ ikBinnen }) => ikBinnen)!.trein).naarTrein(speler.stand()),
  };
}

export type Proefreis = ReturnType<typeof maakProefreis>;
