import { dagEnTijd } from '@/lib/nederlandseTijd';
import { useNu } from '@/lib/useNu';
import { Melding } from './Melding';

interface Props {
  /** Het ophalen lukt wel, maar deze reis zit er niet meer bij. */
  zonderReis?: boolean;
  /** Wanneer de tijden in beeld zijn opgehaald, in milliseconden. */
  moment: number;
  onOpnieuw: () => void;
}

/** Verversen lukt niet: zeg waarom, en van wanneer de tijden in beeld zijn. */
export function Verouderd({ moment, zonderReis, onOpnieuw }: Props) {
  const nu = useNu(60_000);
  const reden = navigator.onLine ? 'Verversen lukt nu niet.' : 'Je hebt geen internet.';
  return (
    <Melding soort="fout" actie={{ label: 'Opnieuw', onKlik: onOpnieuw }}>
      {zonderReis ? 'We vinden nu geen nieuwe tijden voor deze reis.' : reden} Dit zijn de tijden van {dagEnTijd(moment, nu)}.
    </Melding>
  );
}
