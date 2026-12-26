import { Melding } from '@/components/Melding';
import type { Reis } from '@/services/ov/types';

/** Wat er mis is met je reis en waarom; gaat hij niet door, dan kun je meteen verder zoeken. */
export function Reismelding({ reis: { melding, oorzaak, haalbaar }, onAndere }: { reis: Reis; onAndere: () => void }) {
  if (!melding) return null;
  return (
    <Melding soort="fout" actie={haalbaar ? undefined : { label: 'Andere reizen', onKlik: onAndere }}>
      {oorzaak ? <><strong>{melding}</strong><br />{oorzaak}</> : melding}
    </Melding>
  );
}
