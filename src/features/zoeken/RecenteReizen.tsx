import styles from './RecenteReizen.module.css';
import type { RecenteReis } from './recent';

interface Props {
  reizen: RecenteReis[];
  onKies: (reis: RecenteReis) => void;
}

/** Eén tik voor een reis die je vaker maakt. */
export function RecenteReizen({ reizen, onKies }: Props) {
  if (reizen.length === 0) return null;
  return (
    <section className={styles.recent} aria-labelledby="recent">
      <h2 id="recent">Nog een keer</h2>
      <ul>
        {reizen.map((reis) => (
          <li key={`${reis.van.id}-${reis.naar.id}`}>
            <button type="button" onClick={() => onKies(reis)}>
              <strong>{reis.naar.naam}</strong>{' '}
              <span>vanaf {reis.van.naam}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
