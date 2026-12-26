import { STAPTEKST } from '@/lib/winkel/bereiding';
import { euro } from '@/lib/winkel/geld';
import type { Kassa } from '@/lib/winkel/kassa';
import { metHoofdletter, product } from '@/lib/winkel/producten';
import { drukOp, rekenAfBijPersoneel, schermbeeld } from '@/lib/winkel/scherm';
import { BALIE, type Winkelstaat } from '@/lib/winkel/winkelstaat';
import type { Bedienbaar, Handeling } from '../../wereld/typen';
import { kassaRechts, ophaalRechts } from '../indeling/plekken';
import { inWinkel, staVoor } from '../indeling/stelsel';
import type { Indeling, Meubel } from '../indeling/typen';
import type { Beurt } from './beurt';
import { BALIESCHERM, SCHERM } from '../vorm/kassa';

const BEREIK = 1.3;
const WARM = ['koffie', 'espresso', 'cappuccino', 'latte', 'thee', 'warmechoco'] as const;

const opMeubel = (meubel: Meubel, rechts: number, voor: number, y: number) => {
  const [x, z] = inWinkel(meubel, rechts, voor);
  return { x, y, z };
};

function knoppen(staat: Winkelstaat, kassa: Kassa, wie: string): Handeling[] {
  return schermbeeld(staat, kassa, wie).knoppen.map(({ id, naam }) =>
    ({ id, naam, gebaar: id === 'scan' ? 'pakken' : 'drukken', doe: () => void drukOp(staat, kassa, wie, id) }));
}

/** Met iets onbetaalds in je handen is een vrije kassa het eerste wat je zoekt. */
const moetBetalen = (staat: Winkelstaat, kassa: Kassa, wie: string) => kassa.vrij(wie) && staat.dingen(wie).length > 0;

/** Zelfscankassa: de handelingen zijn precies de knoppen op het scherm. */
function zelfscanDing(meubel: Meubel, kassa: Kassa, staat: Winkelstaat, wie: string): Bedienbaar {
  return {
    id: kassa.id, naam: 'Zelfscankassa', bereik: BEREIK,
    plek: () => opMeubel(meubel, 0, SCHERM.z, SCHERM.y + SCHERM.hoog / 2),
    sta: () => staVoor(meubel, 0, meubel.diep + 0.42),
    handelingen: () => knoppen(staat, kassa, wie),
    eerst: () => moetBetalen(staat, kassa, wie),
    reden() {
      if (knoppen(staat, kassa, wie).length > 0) return null;
      const bezet = !kassa.vrij(wie) && staat.kassas.some((een) => een.vrij(wie));
      return bezet ? 'Iemand anders is hier bezig. Kies een andere kassa.' : schermbeeld(staat, kassa, wie).uitleg;
    },
  };
}

const RIJKNOP = { aansluiten: 'In de rij staan', doorschuiven: 'Doorschuiven' };

/** Toonbank: bestellen van de kaart, en alles in één keer afrekenen bij het personeel. */
function balieDing(meubel: Meubel, kassa: Kassa, { kaart }: Indeling, staat: Winkelstaat, wie: string, beurt: Beurt): Bedienbaar {
  const opBeurt = (doe: () => void) => () => (beurt.aanDeBeurt() ? doe() : staat.dienst('voordringen', wie));
  const bestel = (id: string): Handeling => ({
    id: `bestel-${id}`, naam: `${metHoofdletter(product(id).naam)}, ${euro(product(id).prijs)}`, gebaar: 'praten',
    doe: opBeurt(() => void staat.neemAan(wie, id, BALIE)),
  });
  function handelingen(): Handeling[] {
    const { fase, wie: van } = kassa.stand();
    if (van === wie && fase !== 'welkom' && fase !== 'bon') return knoppen(staat, kassa, wie);
    if (beurt.voorJe() > 0) {
      const nu = beurt.inRij();
      return nu ? [{ id: nu, naam: RIJKNOP[nu], doe: () => void staat.rij.sluitAan(wie) }] : [];
    }
    const dingen = staat.dingen(wie);
    const betaal: Handeling[] = dingen.length > 0
      ? [{ id: 'afrekenen', naam: 'Afrekenen', gebaar: 'praten', doe: opBeurt(() => void rekenAfBijPersoneel(staat, kassa, wie)) }] : [];
    return [...betaal, ...(dingen.length < staat.ruimte(wie) ? kaart.map(bestel) : [])];
  }
  return {
    id: kassa.id, naam: 'Toonbank', bereik: BEREIK, handelingen,
    eerst: () => moetBetalen(staat, kassa, wie),
    plek: () => opMeubel(meubel, kassaRechts(meubel), BALIESCHERM.z, BALIESCHERM.y),
    sta: () => beurt.wachtplek() ?? staVoor(meubel, kassaRechts(meubel), meubel.diep + 0.42),
    reden() {
      const voor = beurt.voorJe();
      if (voor > 0) return `Nog ${voor} ${voor === 1 ? 'klant' : 'klanten'} voor je`;
      if (handelingen().length > 0) return null;
      return kassa.vrij(wie) ? 'Pak eerst iets lekkers' : schermbeeld(staat, kassa, wie).uitleg;
    },
  };
}

/** Waar je drankje klaar komt te staan; bij de automaat kies je daar ook wat je wilt. */
function ophaalDing(id: string, naam: string, plek: Meubel, rechts: number, staat: Winkelstaat, wie: string, zelf: boolean): Bedienbaar {
  const tap = (soort: string): Handeling => ({
    id: `tap-${soort}`, naam: `${metHoofdletter(product(soort).naam)} tappen, ${euro(product(soort).prijs)}`, gebaar: 'drukken',
    doe: () => staat.tap(wie, soort),
  });
  const vol = () => zelf && staat.dingen(wie).length >= staat.ruimte(wie);
  function handelingen(): Handeling[] {
    const klaar = staat.bereiding.voor(wie)[0];
    if (vol()) return [];
    if (klaar) {
      const doe = () => void staat.haalOp(wie, klaar.id);
      return [{ id: 'pak', naam: `${metHoofdletter(product(klaar.product).naam)} pakken`, gebaar: 'pakken', doe }];
    }
    return zelf && !staat.bereiding.nu() ? WARM.map(tap) : [];
  }
  return {
    id, naam, bereik: BEREIK, handelingen,
    eerst: () => staat.bereiding.voor(wie).length > 0,
    plek: () => opMeubel(plek, rechts, plek.diep * 0.7, 1.1),
    sta: () => staVoor(plek, rechts, plek.diep + 0.42),
    reden() {
      const nu = staat.bereiding.nu();
      if (vol()) return 'Je handen zijn vol';
      return nu ? STAPTEKST[nu.stap] : null;
    },
  };
}

export function kassaBediening(indeling: Indeling, staat: Winkelstaat, wie: string, beurt: Beurt): Bedienbaar[] {
  const { meubels, zelfscan, plekken } = indeling;
  const van = (soort: Meubel['soort']) => meubels.filter((meubel) => meubel.soort === soort);
  const balie = van('toonbank')[0];
  const lijst = zelfscan
    ? van('zelfscan').map((meubel, i) => zelfscanDing(meubel, staat.kassas[i]!, staat, wie))
    : balie ? [balieDing(balie, staat.kassas[0]!, indeling, staat, wie, beurt)] : [];
  if (balie && plekken.ophalen) lijst.push(ophaalDing('ophalen', 'Afhalen', balie, ophaalRechts(balie), staat, wie, false));
  const automaat = van('koffie')[0];
  if (automaat) lijst.push(ophaalDing('automaat', 'Koffieapparaat', automaat, -automaat.breed / 2 + 0.44, staat, wie, true));
  return lijst;
}
