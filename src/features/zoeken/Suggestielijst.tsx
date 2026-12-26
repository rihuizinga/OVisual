import type { Halte } from '@/services/ov/types';
import styles from './HalteInvoer.module.css';

interface Props {
  id: string;
  label: string;
  haltes: Halte[];
  actieveHalte: Halte | undefined;
  open: boolean;
  onKies: (halte: Halte) => void;
}

export function Suggestielijst({ id, label, haltes, actieveHalte, open, onKies }: Props) {
  return (
    <ul id={`${id}-lijst`} role="listbox" aria-label={`Haltes voor ${label}`} className={styles.lijst} hidden={!open}>
      {haltes.map((halte) => (
        <li
          key={halte.id}
          id={`${id}-${halte.id}`}
          role="option"
          aria-selected={halte === actieveHalte}
          // Voorkomt dat het veld de focus verliest voordat de klik aankomt.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => onKies(halte)}
        >
          <span>{halte.naam}</span>
          <small>{[halte.toelichting, ...halte.soorten].filter(Boolean).join(' · ')}</small>
        </li>
      ))}
    </ul>
  );
}
