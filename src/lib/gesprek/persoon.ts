import type { Aard, Afstand, Kenmerk, Leeftijd, Persoon, Rol } from './typen';

const AARDEN: Aard[] = ['vriendelijk', 'vriendelijk', 'nuchter', 'nuchter', 'uitbundig', 'grappig', 'dromerig', 'verlegen', 'kortaf'];
const LEEFTIJDEN: Leeftijd[] = ['jong', 'jong', 'volwassen', 'volwassen', 'volwassen', 'oud', 'oud', 'kind'];
const AFSTANDEN: Afstand[] = ['haast', 'rust', 'koptelefoon'];
/** Zoveel mensen praten liever niet. */
const DEEL_AFSTAND = 0.22;

/**
 * Altijd dezelfde persoon bij hetzelfde nummer. Geef mee wat je aan het figuur ziet: leeftijd, werk of kenmerk.
 * Personeel praat altijd terug.
 */
export function maakPersoon(nummer: number, leeftijd?: Leeftijd, gezien: { rol?: Rol; kenmerk?: Kenmerk } = {}): Persoon {
  let stand = Math.imul(nummer + 1, 2_654_435_761) >>> 0;
  const toeval = () => {
    stand = (Math.imul(stand ^ (stand >>> 15), 2_246_822_519) + 3_266_489_917) >>> 0;
    return stand / 4_294_967_296;
  };
  const uit = <T>(lijst: readonly T[]) => lijst[Math.floor(toeval() * lijst.length)]!;
  const wie = { id: `p${nummer}`, leeftijd: leeftijd ?? uit(LEEFTIJDEN), aard: uit(AARDEN), ...gezien };
  const wilNiet = toeval() < DEEL_AFSTAND;
  return wilNiet && !gezien.rol && wie.leeftijd !== 'kind' ? { ...wie, afstand: uit(AFSTANDEN) } : wie;
}
