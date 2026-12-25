import type { TreinOpPerron } from '@/services/ov/types';
import styles from './Loopadvies.module.css';
import { looproutes, rijtuigen, toiletAdvies, zone, type Looproute } from './perronLogica';
import { VoorzieningIcoon } from './VoorzieningIcoon';

interface Props {
  trein: TreinOpPerron;
  gekozen: number | null;
  zonderTrappen: boolean;
}

const NAAM = { trap: 'Trap', roltrap: 'Roltrap', lift: 'Lift' };

export function Loopadvies({ trein, gekozen, zonderTrappen }: Props) {
  const aantal = rijtuigen(trein).length;
  const routes = looproutes(trein, gekozen, zonderTrappen);

  function uitleg({ rijtuig, meters, richting }: Looproute): string {
    if (meters === null) return `bij rijtuig ${rijtuig}, ${zone(rijtuig, aantal, trein.voorkant)}`;
    return richting ? `ongeveer ${meters} meter ${richting}` : 'vlak bij jouw rijtuig';
  }

  return (
    <ul className={styles.lijst}>
      {routes.map((route, i) => (
        <li key={i}>
          <VoorzieningIcoon soort={route.soort} />
          <span><strong>{NAAM[route.soort]}</strong> {uitleg(route)}</span>
        </li>
      ))}
      {trein.perron && routes.length === 0 && (
        <li>{zonderTrappen ? 'NS meldt geen lift op dit perron.' : 'NS meldt geen trappen of liften op dit perron.'}</li>
      )}
      <li>
        <VoorzieningIcoon soort="toilet" />
        <span>{toiletAdvies(trein, gekozen)}</span>
      </li>
    </ul>
  );
}
