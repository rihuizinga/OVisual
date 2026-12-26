/** Een kleur om uit te kiezen, met een naam die een schermlezer kan voorlezen. */
export interface Kleurkeuze {
  naam: string;
  kleur: string;
}

/** `Naam #kleur` per regel, zodat de lijsten leesbaar blijven. */
const lijst = (tekst: string): Kleurkeuze[] =>
  tekst
    .trim()
    .split('\n')
    .map((regel) => {
      const [naam, kleur] = regel.trim().split(' #');
      return { naam: naam!, kleur: `#${kleur}` };
    });

export const HUIDEN = lijst(`
  Heel licht #f1cdb4
  Licht #e8bf9a
  Lichtbeige #e3b08c
  Warm beige #d9a57c
  Olijf #c98f63
  Lichtbruin #a86f47
  Bruin #8d5a3b
  Donkerbruin #6b432c
  Heel donker #4f2f1f
`);

export const OOGKLEUREN = lijst(`
  Donkerbruin #2f1d12
  Bruin #5a3820
  Hazelnoot #7a5a2e
  Groen #4d7a4f
  Grijs #6f7c86
  Blauwgrijs #5b7f8f
  Blauw #4a7396
`);

export const HAARKLEUREN = lijst(`
  Zwart #17110f
  Donkerbruin #3a2618
  Kastanje #4a2f1d
  Bruin #5e3c22
  Lichtbruin #8a5a33
  Koper #a8472a
  Donkerblond #a37a44
  Blond #cda15a
  Grijs #8d8a86
  Wit #dcd8d0
  Roze #c9587f
  Blauw #3b6ea8
`);

export const STOFKLEUREN = lijst(`
  Zwart #1f2024
  Grijs #7b7f88
  Wit #efeae0
  Crème #e8dcc4
  Zand #cdb58f
  Camel #b5895a
  Bruin #5b4030
  Marineblauw #22335a
  Inktblauw #1f4e79
  Blauw #2f6db5
  Lichtblauw #8fb4d4
  Petrol #1f6f72
  Groen #3d6b4a
  Mosgroen #66703f
  Okergeel #d99a2b
  Oranje #e2702a
  Rood #b8332f
  Bordeaux #7a2438
  Roze #d58aa0
  Paars #66529c
`);

export const BROEKKLEUREN = lijst(`
  Donker denim #26324a
  Denim #2f3f5c
  Licht denim #7f9bbd
  Zwart #1f2024
  Grijs #5b5f68
  Zand #b8a27c
  Bruin #57432f
  Mosgroen #55603a
  Marineblauw #1f2b49
  Bordeaux #6b2334
  Wit #e6e1d6
`);

export const SCHOENKLEUREN = lijst(`
  Zwart #1e1c20
  Bruin #5a3622
  Cognac #9a5a2e
  Wit #e9e5dc
  Grijs #80848c
  Blauw #2c4a7c
  Rood #b8332f
  Groen #3f6b4c
`);

/** De kleurwaarden bij deze namen. */
export const kleuren = (uit: readonly Kleurkeuze[], ...namen: string[]) =>
  uit.filter(({ naam }) => namen.includes(naam)).map(({ kleur }) => kleur);
