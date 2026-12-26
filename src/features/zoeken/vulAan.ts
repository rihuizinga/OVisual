import { ovService } from '@/services/ov/ovService';
import { preciesDeze, type Formulier, type Fouten } from './zoekLogica';

const VELDEN = ['van', 'via', 'naar'] as const;

export const isCompleet = (formulier: Formulier) => VELDEN.every((naam) => !formulier[naam]?.tekst.trim() || formulier[naam]!.halte);

/** Zoekt de haltes op bij namen die wel getypt zijn, maar niet uit de lijst gekozen. */
export async function vulAan(formulier: Formulier): Promise<{ formulier: Formulier; fouten: Fouten }> {
  const [aangevuld, fouten]: [Formulier, Fouten] = [{ ...formulier }, {}];
  await Promise.all(VELDEN.map(async (naam) => {
    const veld = formulier[naam];
    if (!veld?.tekst.trim() || veld.halte) return;
    try {
      const haltes = await ovService.zoekHaltes(veld.tekst);
      const halte = preciesDeze(veld.tekst, haltes);
      if (halte) aangevuld[naam] = { tekst: halte.naam, halte };
      else fouten[naam] = haltes.length > 0 ? 'Welke bedoel je? Kies uit de lijst.' : 'Deze naam kennen we niet. Kijk of hij klopt.';
    } catch {
      fouten[naam] = 'Haltes zoeken lukt nu niet. Kijk of je internet hebt.';
    }
  }));
  return { formulier: aangevuld, fouten };
}
