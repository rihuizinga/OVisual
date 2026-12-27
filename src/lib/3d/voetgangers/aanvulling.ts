import type { Toeval } from '@/lib/rekenen/toeval';
import type { Omstander, Werk } from '../navigatie';
import type { Beeld } from '../reizigers/beeld';
import type { Kleerkast } from '../reizigers/kleerkast';
import { wordReiziger } from '../reizigers/reiziger';
import type { Reiziger } from '../reizigers/typen';
import type { Plaats, Stand } from '../wereld/typen';
import type { Gezelschap } from './gezelschap';
import { KRING_M, type Plekkeuze } from './plekkeuze';
import type { maakWandelaars } from './wandelaars';
import type { maakWandelzoeker } from './wandelroute';
import type { Zitplaats, Zitters } from './zitters';

/** Verder dan dit mag iemand weg zodra je hem niet ziet, en zo dicht bij een ander verschijnt niemand. */
const [WEG_M, TUSSEN_M] = [KRING_M + 12, 2.5];

/** Zo vaak zit iemand die erbij komt op een bank, als er een vrij is. */
const [ZIT, ZIT_RUSTIG] = [0.15, 0.4];
/** Bij weinig beweging loopt niemand je beeld in. Daarom mag iemand zo ver weg rustig invagen, ook als je kijkt. */
const INVAGEN_M = 28;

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
  zitters: Zitters;
  /** Weinig beweging: mensen staan en zitten, en niemand loopt. */
  rustig: boolean;
}

/** Iemand in beeld brengen, met kleren en wat die bij zich heeft, en weer weghalen. */
const maakWissel = ({ kleerkast, beeld, gezelschap, zitters, toeval }: Opzet) => ({
  kom(r: Reiziger, plek: Stand, zitplaats?: Zitplaats) {
    wordReiziger(r, plek, { reisdoel: 'in de stad', spoor: '', metAnderen: false }, kleerkast, toeval);
    if (zitplaats) zitters.neem(r, zitplaats);
    beeld.kleed(r);
    gezelschap.komt(r);
  },
  weg(r: Reiziger) {
    kleerkast.geefTerug(r.uiterlijk);
    r.aanwezig = false;
    beeld.zet(r, 0, false);
    gezelschap.gaat(r);
  },
});

/** Laat voetgangers komen en gaan waar je het niet ziet, en geeft wie ergens is een nieuw doel. */
export function maakAanvulling(opzet: Opzet) {
  const { mensen, keuze, zoeker, wandelaars, speler, ongezien, toeval, zitters, rustig } = opzet;
  const { kom, weg } = maakWissel(opzet);
  const opAfstand = (plek: Plaats) => mensen.every(({ aanwezig, loper }) => !aanwezig || ver(loper.plek, plek) > TUSSEN_M);
  const vrij = (plek: Plaats) => ongezien(plek) && opAfstand(plek);
  const magInvagen = (plek: Plaats) => (ver(plek, speler.plek) > INVAGEN_M || ongezien(plek)) && opAfstand(plek);

  /** Iemand die er al even zit of staat. Bij weinig beweging komt iedereen zo. */
  function zetErbij(r: Reiziger, staat: boolean): boolean {
    const mag = staat ? magInvagen : vrij;
    const zitplaats = toeval() < (staat ? ZIT_RUSTIG : ZIT)
      ? zitters.zoek(speler.plek, [speler.plek, ...mensen.filter(({ aanwezig }) => aanwezig).map(({ houding }) => houding)], mag) : null;
    const plek = zitplaats?.zitje ?? (staat ? keuze.begin(speler.plek, mag) : null);
    if (plek) kom(r, { hoek: toeval() * Math.PI * 2, ...plek }, zitplaats ?? undefined);
    if (plek && staat) [r.nog, r.houding.zichtbaar] = [Infinity, 0];
    return plek !== null;
  }

  /** Iemand nieuw: eerst de weg, en pas als die er is en je nog steeds niet kijkt, komt die persoon erbij. */
  function haalErbij(r: Reiziger) {
    if (zetErbij(r, false)) return;
    const van = keuze.begin(speler.plek, vrij);
    const naar = van && keuze.doel(van, speler.plek);
    if (!van || !naar) return;
    zoeker.vraag(van, naar, (route) => {
      if (!route || route.length < 2 || r.aanwezig || !vrij(van)) return;
      kom(r, { ...van, hoek: Math.atan2(route[1]!.x - van.x, van.z - route[1]!.z) });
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
    const kanWeg = er.find(({ loper: { plek }, aandacht }) => !aandacht && (ver(plek, speler.plek) > WEG_M || over > 0) && ongezien(plek));
    if (kanWeg) weg(kanWeg);
    if (rustig) {
      const plaats = over < 0 && mensen.find((r) => !r.aanwezig);
      if (plaats) zetErbij(plaats, true);
      return;
    }
    if (!zoeker.vrij()) return;
    const klaar = er.find((r) => r.aanwezig && !r.aandacht && r.fase === 'is er' && r.nog <= 0);
    if (klaar) return gaVerder(klaar);
    const plaats = over < 0 ? mensen.find((r) => !r.aanwezig) : undefined;
    if (plaats) haalErbij(plaats);
  };
}
