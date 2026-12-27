import type { Pandkenmerk, Pandkenmerken } from '../pand/typen';

/** Aan elk nummer in de BAG van Delft gaat dit vooraf. */
const DELFT = '05031000000';
const voor = (nummers: readonly string[], kenmerk: (i: number) => Omit<Pandkenmerk, 'herkomst'>): Pandkenmerken =>
  Object.fromEntries(nummers.map((nummer, i) => [DELFT + nummer, { ...kenmerk(i), herkomst: 'geschat' }]));

/** Donkergrijs en bruin om en om, met witte kozijnen: de huizen tegenover de glazen gevel van het station. */
const STEEN = ['#77706b', '#8c6e5c', '#6b696b', '#957a67', '#7f665a'] as const;
const TRAMSTRAAT = ['29350', '29416', '01956', '01950', '01948', '24270', '24271', '24268', '24269', '24267'];

/**
 * De huizen tegenover het station: aan de overkant van het water en aan de tramstraat. De vorm komt van het Kadaster. Kleur, steen en
 * ramen volgen een beschrijving van foto's; welk huis precies welk nummer heeft, is nog niet ter plaatse nagekeken.
 */
export const STATIONSBUURT: Pandkenmerken = {
  // Overkant: links een breed wit blok, in het midden een lichtgeel herenhuis, rechts baksteen met balkons.
  ...voor(['23023'], () => ({ muur: '#e2e0d8', muurmateriaal: 'stuc', raam: 'stroken', kozijn: 'antraciet', plint: 'kantoor' })),
  ...voor(['26605'], () => ({ muur: '#e3d6a8', muurmateriaal: 'stuc', raam: 'statig', kozijn: 'wit', plint: 'muur' })),
  ...voor(['26604'], () => ({ muur: '#8a5a46', muurmateriaal: 'baksteen', raam: 'flat', kozijn: 'wit', plint: 'kantoor' })),
  ...voor(TRAMSTRAAT, (i) => ({
    muur: STEEN[i % STEEN.length]!, muurmateriaal: 'baksteen', raam: 'statig', kozijn: 'wit', banden: false,
  })),
  // Het hoekhuis is rood met witte banden, en twee huizen verderop hebben een oranjerood puntdak.
  ...voor(['24453'], () => ({ muur: '#94493a', muurmateriaal: 'baksteen', raam: 'statig', kozijn: 'wit', banden: true })),
  ...voor(['08959', '01958'], () => ({
    muur: '#7a5546', muurmateriaal: 'baksteen', kozijn: 'wit', dak: '#b5532f', dakmateriaal: 'dakpan',
  })),
  ...voor(['01951'], () => ({ muur: '#e0ded6', muurmateriaal: 'stuc', raam: 'stroken', kozijn: 'grijs' })),
};
