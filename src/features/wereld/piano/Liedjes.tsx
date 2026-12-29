import type { Lied } from '@/lib/3d/piano/liedjes';
import type { Speelwijze } from '@/lib/3d/piano/pianist';
import styles from './Liedjes.module.css';

interface Props {
  id: string;
  liedjes: readonly Lied[];
  /** Zonder liedje speel je vrij. */
  onKies: (lied: Lied | null, hoe: Speelwijze) => void;
}

/** Liedjes om te laten voordoen of om zelf te spelen, of juist geen liedje. */
export function Liedjes({ id, liedjes, onKies }: Props) {
  return (
    <ul id={id} className={styles.liedjes} aria-label="Liedjes">
      <li>
        <p><strong>Geen liedje</strong></p>
        <button type="button" onClick={() => onKies(null, 'mee')}>Vrij spelen</button>
      </li>
      {liedjes.map((lied) => (
        <li key={lied.id}>
          <p id={`${id}-${lied.id}`}>
            <strong>{lied.naam}</strong>
            <span>{lied.maker}</span>
          </p>
          <button type="button" aria-describedby={`${id}-${lied.id}`} onClick={() => onKies(lied, 'voor')}>Luister</button>
          <button type="button" aria-describedby={`${id}-${lied.id}`} onClick={() => onKies(lied, 'mee')}>Speel zelf</button>
        </li>
      ))}
    </ul>
  );
}
