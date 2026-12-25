import { useId, useState, type KeyboardEvent } from 'react';
import type { Halte } from '@/services/ov/types';
import styles from './HalteInvoer.module.css';
import { useHalteSuggesties } from './useHalteSuggesties';
import type { HalteVeld } from './zoekLogica';

interface Props {
  label: string;
  veld: HalteVeld;
  fout?: string;
  onWijzig: (veld: HalteVeld) => void;
  /** Alleen voor velden die de reiziger zelf heeft toegevoegd. */
  onVerwijder?: () => void;
}

export function HalteInvoer({ label, veld, fout, onWijzig, onVerwijder }: Props) {
  const id = useId();
  const { haltes, status, zoek, sluit } = useHalteSuggesties();
  const [actief, setActief] = useState(0);
  const lijstOpen = status === 'klaar' && haltes.length > 0;
  const actieveHalte = lijstOpen ? haltes[actief] : undefined;

  function typ(tekst: string) {
    onWijzig({ tekst, halte: null });
    setActief(0);
    void zoek(tekst);
  }

  function kies(halte: Halte) {
    onWijzig({ tekst: halte.naam, halte });
    sluit();
  }

  function toets(event: KeyboardEvent) {
    if (event.key === 'Escape') sluit();
    if (!actieveHalte) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      kies(actieveHalte);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const stap = event.key === 'ArrowDown' ? 1 : -1;
      const volgende = (actief + stap + haltes.length) % haltes.length;
      setActief(volgende);
      document.getElementById(`${id}-${haltes[volgende]?.id}`)?.scrollIntoView?.({ block: 'nearest' });
    }
  }

  return (
    <div className={styles.veld}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={lijstOpen}
        aria-controls={`${id}-lijst`}
        aria-activedescendant={actieveHalte && `${id}-${actieveHalte.id}`}
        aria-invalid={Boolean(fout)}
        aria-describedby={fout && `${id}-fout`}
        autoComplete="off"
        placeholder="Station of halte"
        value={veld.tekst}
        onChange={(event) => typ(event.target.value)}
        onKeyDown={toets}
        onBlur={sluit}
      />
      {onVerwijder && (
        <button type="button" className={styles.verwijder} onClick={onVerwijder} aria-label={`${label} verwijderen`}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      )}
      {fout && <p id={`${id}-fout`} className={styles.fout}>{fout}</p>}
      <ul id={`${id}-lijst`} role="listbox" aria-label={`Haltes voor ${label}`} className={styles.lijst} hidden={!lijstOpen}>
        {haltes.map((halte) => (
          <li
            key={halte.id}
            id={`${id}-${halte.id}`}
            role="option"
            aria-selected={halte === actieveHalte}
            // Voorkomt dat het veld de focus verliest voordat de klik aankomt.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => kies(halte)}
          >
            <span>{halte.naam}</span>
            <small>{[halte.toelichting, ...halte.soorten].filter(Boolean).join(' · ')}</small>
          </li>
        ))}
      </ul>
      <p role="status" className={styles.melding}>
        {status === 'klaar' && haltes.length === 0 && 'Geen haltes gevonden.'}
        {status === 'fout' && 'Haltes zoeken lukt nu niet. Probeer het opnieuw.'}
      </p>
    </div>
  );
}
