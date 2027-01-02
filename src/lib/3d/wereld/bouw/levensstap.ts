import { werkplekken } from '@/lib/leven/werkplekken';
import { PLEKKEN } from '@/lib/leven/wegen';
import { registreer } from '@/lib/leven/plek';
import { meet, mijnLeven, tijdstap } from '@/lib/leven/opslag';
import type { Meting } from '@/lib/leven/voortgang';
import { maakProjectie } from '../../spoor/wereld';
import type { Wereldbouw } from '../spel/bouwWereld';
import type { Plaats } from '../typen';

const INTERVAL = 0.25;
const GEEN: readonly number[] = [];
const punt = (naam: keyof typeof PLEKKEN): [number, number] => [PLEKKEN[naam].plek.lat, PLEKKEN[naam].plek.lng];

/** Alleen de speler in Delft telt. Geen afstand bij teleporteren, vliegen of meerijden. */
export function maakLevensstap(bouw: Wereldbouw, meld: (tekst: string) => void) {
  const { station, speler, piano, reizigers, fiets, auto, boot, bussen, halte } = bouw;
  const hier = maakProjectie(station.midden);
  const markt = hier(punt('markt'));
  const kerk = hier(punt('kerk'));
  const plein = hier(punt('beestenmarkt'));
  const locaties = werkplekken.map(([naam, , , lat, lng, straal]) => ({ naam, punt: hier([lat, lng]), straal }));
  let vorig: Plaats | null = null;
  let tijd = 0;
  let duur = 0;
  let sport = 0;
  let gesprek = false;
  let toetsen = GEEN;
  let noten = 0;
  return (sec: number, p: Plaats, vloer?: string) => {
    if (station.code !== 'DT' || !mijnLeven()) {
      registreer(bouw.winkels.tas, '');
      return;
    }
    const nu = piano?.stand();
    const diep = nu?.zit ? nu.diep : GEEN;
    if (toetsen !== diep) for (const toets of diep) if (!toetsen.includes(toets)) noten++;
    toetsen = diep;
    tijd += sec;
    if (tijd < INTERVAL) return;
    const m: Meting = {};
    const praat = !!reizigers.praat?.met();
    if (praat && !gesprek) Object.assign(m, { praat: 1, sociaal: 1 });
    gesprek = praat;
    if (noten) Object.assign(m, { muziek: noten, piano: noten });
    noten = 0;
    const zit = speler.stoel()?.id ?? '';
    if (zit.startsWith('bieb-bank-')) m.bank = 1;
    if (/^bieb-(ring|studie|lang|werk)-/.test(zit)) {
      m.studie = 1;
      m.lezen = tijd;
    }
    const vliegt = speler.bezig() === 'vliegen';
    if (vliegt) m.lucht = 1;
    if (boot?.binnen()) m.varen = 1;
    const vrij = !vliegt && !m.varen && !halte.binnen() && !auto.rijdt() && !bussen?.binnen();
    let plek = '';
    if (vrij) {
      const bij = ([x, z]: readonly [number, number]) => Math.hypot(p.x - x, p.z - z) < 28;
      if (bij(markt)) m.markt = 1;
      if (bij(kerk)) m.kerk = 1;
      if (bij(plein)) m.plein = 1;
      if (vloer === 'bieb:hal' || vloer?.startsWith('bieb:ring-') || m.studie || m.bank) m.bieb = 1;
      if (vloer === 'bieb:ring-4' || zit.startsWith('bieb-ring-3-')) m.top = 1;
      if (vloer === 'bieb:dak') m.dak = 1;
      if (m.bieb) plek = 'de TU Library';
      else if (m.markt) plek = 'de Markt';
      else {
        let kortste = Infinity;
        for (const { naam, punt, straal } of locaties) {
          const afstand = Math.hypot(p.x - punt[0], p.z - punt[1]);
          if (afstand < kortste && afstand <= straal) {
            kortste = afstand;
            plek = naam;
          }
        }
      }
      const d = vorig ? Math.hypot(p.x - vorig.x, p.z - vorig.z) : 0;
      if (fiets.rijdt() && d < tijd * 20) Object.assign(m, { fiets: d, tocht: d });
      else if (!fiets.rijdt() && !zit && d < tijd * 9) Object.assign(m, { stap: d, lopen: d });
    }
    registreer(bouw.winkels.tas, plek);
    vorig = vrij ? { ...p } : null;
    duur += tijd;
    sport += (m.fiets ?? 0) * 0.5 + (m.stap ?? 0);
    if (duur >= 2) {
      const tip = tijdstap(duur, sport, !!zit);
      if (tip) meld(tip);
      duur = 0;
      sport = 0;
    }
    tijd = 0;
    const bericht = meet(m);
    if (bericht) meld(bericht);
  };
}
