import { zegBezig } from './bereiding';
import { euro, SPEELGELD, SPELPRIJZEN, STATIEGELD, TASPRIJS } from './geld';
import type { Bon, Kassa } from './kassa';
import { metHoofdletter, product } from './producten';
import type { Winkelstaat } from './winkelstaat';

export interface Schermknop {
  id: string;
  naam: string;
  /** De knop die je meestal wilt. */
  hoofd?: true;
}

/** Wat er op het scherm van een kassa staat; in de winkel en in het leesbare scherm eroverheen precies hetzelfde. */
export interface Schermbeeld {
  titel: string;
  uitleg: string;
  regels: readonly { tekst: string; bedrag: string }[];
  totaal: string | null;
  knoppen: readonly Schermknop[];
}

export const VRAAG_BON = 'Bonnetje?';
const LEEG: Omit<Schermbeeld, 'titel' | 'uitleg'> = { regels: [], totaal: null, knoppen: [] };

export const TAS_VOL = 'Eet eerst iets op of leg iets terug.';
const BETAALKNOPPEN: readonly Schermknop[] = [
  { id: 'pas', naam: 'Betalen met pas', hoofd: true }, { id: 'telefoon', naam: 'Betalen met telefoon' },
];

/** Zegt na het betalen of ophalen waar je spullen zijn. */
export function meldGekocht(producten: readonly string[], bon: Bon | null): string {
  const inTas = producten.length === 1 ? `In je tas: ${product(producten[0]!).naam}.` : 'Alles zit in je tas.';
  if (!bon) return inTas;
  return `Betaald met speelgeld. ${producten.length > 0 ? inTas : `${zegBezig(bon.producten)}.`}`;
}

/** Gelijke dingen op één regel, met statiegeld en tasje eronder. */
export function bonregels(producten: readonly string[], { statiegeld, tas }: Bon['bedrag']): Schermbeeld['regels'] {
  const soorten = [...new Set(producten)].map((id) => {
    const aantal = producten.filter((een) => een === id).length;
    const { naam, prijs } = product(id);
    return { tekst: aantal > 1 ? `${aantal} × ${naam}` : metHoofdletter(naam), bedrag: euro(aantal * prijs) };
  });
  const erbij = [
    { tekst: `Statiegeld${statiegeld > STATIEGELD ? ` (${statiegeld / STATIEGELD} ×)` : ''}`, bedrag: statiegeld },
    { tekst: 'Papieren tasje', bedrag: tas },
  ];
  return [...soorten, ...erbij.filter(({ bedrag }) => bedrag > 0).map(({ tekst, bedrag }) => ({ tekst, bedrag: euro(bedrag) }))];
}

/** Het eerste ding in je handen dat nog niet over de scanner ging. */
export function nogTeScannen(staat: Winkelstaat, kassa: Kassa, wie: string) {
  const gescand = kassa.stand().regels.map(({ ding }) => ding);
  return staat.dingen(wie).filter(({ id }) => !gescand.includes(id));
}

function scannen(staat: Winkelstaat, kassa: Kassa, wie: string): Schermbeeld {
  const { regels, bedrag } = kassa.stand();
  const over = nogTeScannen(staat, kassa, wie);
  const volgende = over[0];
  const knoppen: Schermknop[] = volgende
    ? [{ id: 'scan', naam: `${metHoofdletter(product(volgende.product).naam)} scannen`, hoofd: true }]
    : [{ id: 'verder', naam: 'Verder', hoofd: true }];
  return {
    titel: regels.length === 0 ? 'Scan je eerste product' : `${regels.length} gescand`,
    uitleg: volgende ? `Nog ${over.length} te gaan` : 'Alles is gescand',
    regels: bonregels(regels.map((regel) => regel.product), bedrag),
    totaal: euro(bedrag.totaal),
    knoppen: [...knoppen, { id: 'stop', naam: 'Stoppen' }],
  };
}

/** Het papiertje hangt uit de gleuf onder het scherm. */
const bonvraag = (bon: Bon | null): Schermbeeld => ({
  ...LEEG, titel: VRAAG_BON, uitleg: bon ? 'Betaald! Pak het uit de gleuf' : 'Pak het uit de gleuf', totaal: bon && euro(bon.bedrag.totaal),
});

export function schermbeeld(staat: Winkelstaat, kassa: Kassa, wie: string): Schermbeeld {
  const { fase: nu, regels, bedrag, bon, wijze, wie: van } = kassa.stand();
  // Het bonnetje van een ander staat er nog even; daarna kun jij meteen beginnen.
  const fase = van === wie ? nu : 'welkom';
  const hangt = staat.bonnen.gleuf(wie);
  if (!kassa.vrij(wie)) {
    return { ...LEEG, titel: 'Even wachten', uitleg: 'Iemand anders is aan het afrekenen' };
  }
  switch (fase) {
    case 'welkom': {
      if (staat.betaalt(wie)) return { ...LEEG, titel: 'Even wachten', uitleg: 'Je betaalt al bij een andere kassa' };
      const kan = staat.dingen(wie).length > 0;
      if (!kan && hangt === kassa.id) return bonvraag(null);
      const klaar = staat.poortje.aanwezig ? 'Scan je bonnetje bij het poortje' : 'Eet smakelijk!';
      return {
        ...LEEG, titel: 'Zelf scannen', uitleg: kan ? SPEELGELD : staat.bon(wie) ? klaar : 'Pak eerst iets lekkers',
        knoppen: kan ? [{ id: 'begin', naam: 'Begin met scannen', hoofd: true }] : [],
      };
    }
    case 'scannen':
      return scannen(staat, kassa, wie);
    case 'tasje':
      return {
        ...LEEG, titel: 'Wil je een tasje?', uitleg: `Van papier, ${euro(TASPRIJS)}`, totaal: euro(bedrag.totaal),
        knoppen: [{ id: 'tas-nee', naam: 'Zonder tasje', hoofd: true }, { id: 'tas-ja', naam: `Met tasje, ${euro(TASPRIJS)}` }],
      };
    case 'betaalkeuze': {
      const past = staat.past(wie, regels.length);
      return {
        titel: past ? 'Hoe wil je betalen?' : 'Je tas is vol', uitleg: past ? SPELPRIJZEN : TAS_VOL, totaal: euro(bedrag.totaal),
        regels: bonregels(regels.map((regel) => regel.product), bedrag),
        knoppen: [...(past ? BETAALKNOPPEN : []), { id: 'terug', naam: 'Terug' }],
      };
    }
    case 'betalen':
      return { ...LEEG, titel: `Houd je ${wijze} bij de lezer`, uitleg: SPEELGELD, totaal: euro(bedrag.totaal) };
    case 'bon':
      if (hangt === kassa.id) return bonvraag(bon);
      return {
        ...LEEG, titel: 'Gelukt!', uitleg: staat.poortje.aanwezig ? 'Scan je bonnetje bij het poortje' : 'Eet smakelijk!',
        totaal: bon && euro(bon.bedrag.totaal),
      };
  }
}

/** Voert een knop van het scherm uit. Geeft false als dat nu niet kan. */
export function drukOp(staat: Winkelstaat, kassa: Kassa, wie: string, knop: string): boolean {
  switch (knop) {
    case 'begin':
      return staat.beginAan(kassa, wie);
    case 'scan': {
      const ding = nogTeScannen(staat, kassa, wie)[0];
      const gelukt = Boolean(ding && kassa.scan(wie, ding.id, ding.product));
      if (gelukt) staat.klink('piep', kassa.id);
      return gelukt;
    }
    case 'verder':
      return nogTeScannen(staat, kassa, wie).length === 0 && kassa.naarTasje(wie);
    case 'tas-ja':
    case 'tas-nee':
      return kassa.kiesTas(wie, knop === 'tas-ja');
    case 'pas':
    case 'telefoon':
      return staat.past(wie, kassa.stand().regels.length) && kassa.betaal(wie, knop);
    case 'terug':
      return kassa.terug(wie);
    case 'stop':
      return kassa.stop(wie);
    default:
      return false;
  }
}

/** Personeel achter de toonbank scant alles in één keer en vraagt meteen hoe je wilt betalen. */
export function rekenAfBijPersoneel(staat: Winkelstaat, kassa: Kassa, wie: string): boolean {
  if (staat.dingen(wie).length === 0 || !drukOp(staat, kassa, wie, 'begin')) return false;
  while (drukOp(staat, kassa, wie, 'scan'));
  const klaar = kassa.naarTasje(wie) && kassa.kiesTas(wie, false);
  if (klaar && !staat.past(wie, kassa.stand().regels.length)) staat.dienst('tasVol', wie);
  return klaar;
}
