import type { Omgeving, Voorwaarden, Weersoort } from '@/lib/gesprek';
import type { Weer } from '@/services/ov/types';

const GEWOON: Weer = { omschrijving: 'Bewolkt', neerslag: 'geen', sterkte: 0, temperatuur: 14, bewolking: 0.8, mist: false, wind: 3 };
const WEER: Record<Weersoort, Partial<Weer>> = {
  regen: { omschrijving: 'Regen', neerslag: 'regen', sterkte: 0.5 },
  sneeuw: { omschrijving: 'Sneeuw', neerslag: 'sneeuw', sterkte: 0.5, temperatuur: -1 },
  mist: { omschrijving: 'Mist', mist: true },
  wind: { omschrijving: 'Harde wind', wind: 14 },
  storm: { omschrijving: 'Storm', wind: 20 },
  warm: { omschrijving: 'Zonnig', temperatuur: 30, bewolking: 0 },
  koud: { omschrijving: 'Koud', temperatuur: -4 },
  zon: { omschrijving: 'Zonnig', bewolking: 0 },
};
/** Een jaar met een Kerst en een Koningsdag op een doordeweekse dag. */
const JAAR = 2026;
const FEEST = { kerst: [12, 25], koningsdag: [4, 27], oudjaar: [12, 31], nieuwjaar: [1, 1] } as const;

/** Zoekt een moment dat past; december is wintertijd, dus een uur verschil met UTC, en in april twee. */
function moment({ uur = [12, 13], maand = [2, 2], weekend, dag: weekdag, feest, sirene }: Voorwaarden): Date {
  if (sirene) return new Date(Date.UTC(JAAR, 1, 2, 11, 5));
  const [m, dag] = feest ? FEEST[feest] : [maand[0], 10];
  const zomer = m >= 4 && m <= 10;
  const dagen = Array.from({ length: feest ? 1 : 7 }, (_, i) => new Date(Date.UTC(JAAR, m - 1, dag + i, uur[0] - (zomer ? 2 : 1), 30)));
  const kan = (d: number) => (weekend === undefined || weekend === [0, 6].includes(d)) && (!weekdag || weekdag.includes(d));
  return dagen.find((d) => kan(d.getUTCDay())) ?? dagen[0]!;
}

/** Nagemaakte omgeving die aan de voorwaarden voldoet, voor tests en om een gesprek los te bekijken. */
export function voorbeeld(als: Voorwaarden = {}): Omgeving {
  return {
    moment: moment(als),
    plek: als.plek?.[0] ?? 'perron',
    station: { code: als.station?.[0] ?? 'DT', naam: 'Delft' },
    weer: { ...GEWOON, ...(als.weer && WEER[als.weer[0]!]) },
    ...(als.trein && { bestemming: 'Rotterdam Centraal', spoor: '2', vertrek: '12:41' }),
    ...(als.uitval !== undefined && { uitval: als.uitval }),
    ...(als.gebeurt && { gebeurt: [als.gebeurt] }),
    ...(als.hoe && { hoe: als.hoe }),
    ...(als.bij && { bij: [als.bij] }),
    ...(als.rijdt !== undefined && { rijdt: als.rijdt }),
    ...(als.ingecheckt !== undefined && { ingecheckt: als.ingecheckt }),
    ...(als.houding && { houding: als.houding[0] }),
    ...(als.kat && { kat: 'op de Markt' }),
    ...(als.speler && { speler: als.speler }),
    ...(als.heeft && { heeft: [als.heeft] }),
    ...(als.drukte && { drukte: als.drukte[0] }),
    ...(als.vertraging !== undefined && { vertragingMin: als.vertraging ? 9 : 0 }),
  };
}
