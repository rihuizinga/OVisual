import type { Bedienbaar, Handeling } from '../../../wereld/typen';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { doe } from '../../bediening/opstelling';
import { type Beurt, maakBeurt, type Vraag, VRAGEN } from './beurt';
import { AANTAL_BALIES, balieWeg, langsBaan, NUMMERZUILEN, SCHERMEN, type Stand, vanaf, VOOR_BALIE_M } from './indeling';
import { ZAK } from './plan';

/** Zo ver naast het midden van de balie sta je, aan de kant zonder beeldscherm, zodat je langs je eigen schouder de medewerker ziet. */
const NAAST_M = -0.5;

type Naar = (stand: Stand, vooruit: number, hoog: number, opzij?: number) => { x: number; y: number; z: number };

/** Waar je staat: `ver` meter voor het ding, met je neus ernaartoe. */
function maakStaan(plaats: Bouwplaats, naar: Naar) {
  return (stand: Stand, ver: number, opzij = 0) => ({
    ...naar(stand, ver, 0, opzij), hoek: plaats.stelsel.hoek(Math.atan2(-stand.voor[0], stand.voor[1])),
  });
}

const NIEMAND = 'Er zit nu niemand aan de balies';

function zuil(id: string, beurt: Beurt, klik: () => void): Pick<Bedienbaar, 'id' | 'naam' | 'handelingen' | 'reden'> {
  const druk = (naam: string, tekst: string, actie: () => void) => doe(naam, tekst, 'drukken', () => { klik(); actie(); });
  const keuzes: readonly Handeling[] = [
    ...(Object.keys(VRAGEN) as Vraag[]).map((vraag) => druk(vraag, VRAGEN[vraag].naam, () => beurt.kies(vraag))),
    druk('stop', 'Stoppen', beurt.stop),
  ];
  const begin = [druk('begin', 'Nummer trekken', beurt.begin)];
  const terug = [druk('terug', 'Nummer teruggeven', beurt.stop)];
  const per = { rust: begin, kies: keuzes, wacht: terug, opgeroepen: terug, antwoord: [] };
  return {
    id, naam: 'Nummerzuil',
    handelingen: () => (beurt.open() ? per[beurt.stand()] : []),
    reden: () => (!beurt.open() ? NIEMAND : beurt.nummer() ? `Je hebt nummer ${beurt.nummer()}. Let op het scherm.` : null),
  };
}

function balie(nummer: number, beurt: Beurt): Pick<Bedienbaar, 'id' | 'naam' | 'handelingen' | 'reden' | 'eerst'> {
  const hier = () => beurt.balie() === nummer;
  const vertel = [doe('vertel', 'Vertellen waarvoor je komt', 'praten', beurt.vertel)];
  return {
    id: `gemeente-balie-${nummer}`, naam: `Balie ${nummer}`,
    handelingen: () => (hier() && beurt.stand() === 'opgeroepen' ? vertel : []),
    reden() {
      if (!beurt.open() && beurt.stand() !== 'antwoord') return NIEMAND;
      if (hier()) return beurt.stand() === 'antwoord' ? beurt.antwoord() : null;
      if (beurt.balie()) return `Je bent aan de beurt bij balie ${beurt.balie()}`;
      return beurt.nummer() ? `Je hebt nummer ${beurt.nummer()}. Wacht op je beurt.` : 'Trek eerst een nummer bij de zuil';
    },
    eerst: hier,
  };
}

/** De nummerzuilen en de balies. Geeft de beurt terug, zodat de schermen kunnen tonen wie er aan de beurt is. */
export function legBediening(plaats: Bouwplaats, open: () => boolean): Beurt {
  const naar: Naar = (stand, vooruit, hoog, opzij = 0) => {
    const [x, z] = plaats.stelsel.naarWereld(...vanaf(stand, opzij, vooruit));
    return { x, y: ZAK + hoog, z };
  };
  const sta = maakStaan(plaats, naar);
  const beurt = maakBeurt(() => {
    for (const plek of SCHERMEN) plaats.meld('liftbel', naar({ plek, voor: [1, 0] }, 0, 2.4));
  }, open);
  NUMMERZUILEN.forEach((stand, i) => {
    const plek = naar(stand, 0.05, 1.3);
    plaats.bedienbaar.push({
      ...zuil(`gemeente-zuil-${i + 1}`, beurt, () => plaats.meld('knop', plek)),
      plek: () => plek, sta: () => sta(stand, 0.75), bereik: 1.3,
    });
  });
  for (let nummer = 1; nummer <= AANTAL_BALIES; nummer++) {
    const stand = langsBaan(balieWeg(nummer));
    plaats.bedienbaar.push({
      ...balie(nummer, beurt), plek: () => naar(stand, 0.35, 0.8), sta: () => sta(stand, VOOR_BALIE_M, NAAST_M), bereik: 1.8,
    });
  }
  plaats.bewegers.push({ laag: 'boven', altijd: true, ververs: beurt.ververs.bind(beurt) });
  return beurt;
}
