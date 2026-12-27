import type { Toeval } from '@/lib/rekenen/toeval';
import type { Omstander, Werk } from '../navigatie';
import type { Beeld } from '../reizigers/beeld';
import type { Kleerkast } from '../reizigers/kleerkast';
import { wordReiziger } from '../reizigers/reiziger';
import type { Reiziger } from '../reizigers/typen';
import type { Plaats } from '../wereld/typen';
import type { Gezelschap } from './gezelschap';
import { KRING_M, type Plekkeuze } from './plekkeuze';
import type { maakWandelaars } from './wandelaars';
import type { maakWandelzoeker } from './wandelroute';

/** Verder dan dit mag iemand weg zodra je hem niet ziet, en zo dicht bij een ander verschijnt niemand. */
const [WEG_M, TUSSEN_M] = [KRING_M + 12, 2.5];

const ver = (a: Pick<Plaats, 'x' | 'z'>, b: Pick<Plaats, 'x' | 'z'>) => Math.hypot(a.x - b.x, a.z - b.z);

/** Werkt één zoektocht tegelijk af, een klein stukje per beeld. */
export function maakZoekrij(zoek: ReturnType<typeof maakWandelzoeker>) {
  let nu: { werk: Werk<Plaats[] | null>; klaar: (route: Plaats[] | null) => void } | null = null;
  return {
    vrij: () => nu === null,
    vraag: (van: Plaats, naar: Plaats, klaar: (route: Plaats[] | null) => void) => void (nu = { werk: zoek(van, naar), klaar }),
    werk(ms: number) {
      const tot = performance.now() + ms;
      while (nu && performance.now() < tot) {
        const { done, value } = nu.werk.next();
        if (!done) continue;
        const { klaar } = nu;
        nu = null;
        klaar(value);
      }
    },
  };
}

interface Opzet {
  mensen: readonly Reiziger[];
  kleerkast: Kleerkast;
  beeld: Pick<Beeld, 'zet' | 'kleed'>;
  /** Geeft iemand die net komt een hond, kinderwagen, rollator of tas mee, en neemt die weer in. */
  gezelschap: Pick<Gezelschap, 'komt' | 'gaat'>;
  keuze: Plekkeuze;
  zoeker: ReturnType<typeof maakZoekrij>;
  wandelaars: ReturnType<typeof maakWandelaars>;
  speler: Omstander;
  /** Kan de speler deze plek nu niet zien? */
  ongezien: (plek: Plaats) => boolean;
  toeval: Toeval;
}

/** Laat voetgangers komen en gaan waar je het niet ziet, en geeft wie ergens is een nieuw doel. */
export function maakAanvulling({ mensen, kleerkast, beeld, gezelschap, keuze, zoeker, wandelaars, speler, ongezien, toeval }: Opzet) {
  const vrij = (plek: Plaats) => ongezien(plek) && mensen.every(({ aanwezig, loper }) => !aanwezig || ver(loper.plek, plek) > TUSSEN_M);

  function weg(r: Reiziger) {
    kleerkast.geefTerug(r.uiterlijk);
    r.aanwezig = false;
    beeld.zet(r, 0, false);
    gezelschap.gaat(r);
  }

  /** Iemand nieuw: eerst de weg, en pas als die er is en je nog steeds niet kijkt, komt die persoon erbij. */
  function haalErbij(r: Reiziger) {
    const van = keuze.begin(speler.plek, vrij);
    const naar = van && keuze.doel(van, speler.plek);
    if (!van || !naar) return;
    zoeker.vraag(van, naar, (route) => {
      if (!route || route.length < 2 || r.aanwezig || !vrij(van)) return;
      const hoek = Math.atan2(route[1]!.x - van.x, van.z - route[1]!.z);
      wordReiziger(r, { ...van, hoek }, { reisdoel: 'is er even', spoor: '', metAnderen: false }, kleerkast, toeval);
      beeld.kleed(r);
      gezelschap.komt(r);
      wandelaars.stuur(r, route);
    });
  }

  function gaVerder(r: Reiziger) {
    const naar = keuze.doel(r.loper.plek, speler.plek);
    if (!naar) return;
    const { wie } = r;
    zoeker.vraag(r.loper.plek, naar, (route) => {
      if (!r.aanwezig || r.wie !== wie) return;
      if (route) wandelaars.stuur(r, route);
      else r.nog = 2;
    });
  }

  /** Wie te ver weg is of te veel, gaat weg zodra je het niet ziet; daarna komt er zo nodig iemand bij. */
  return (er: readonly Reiziger[], gewenst: number) => {
    const over = er.length - gewenst;
    const kanWeg = er.find(({ loper: { plek } }) => (ver(plek, speler.plek) > WEG_M || over > 0) && ongezien(plek));
    if (kanWeg) weg(kanWeg);
    if (!zoeker.vrij()) return;
    const klaar = er.find((r) => r.aanwezig && r.fase === 'is er' && r.nog <= 0);
    if (klaar) return gaVerder(klaar);
    const plaats = over < 0 ? mensen.find((r) => !r.aanwezig) : undefined;
    if (plaats) haalErbij(plaats);
  };
}
