import { useId, useState, type KeyboardEvent } from 'react';
import { Laden } from '@/components/Laden';
import type { Halte } from '@/services/ov/types';
import styles from './HalteInvoer.module.css';
import { Suggestielijst } from './Suggestielijst';
import { useHalteSuggesties, type Zoekstatus } from './useHalteSuggesties';
import type { HalteVeld } from './zoekLogica';

interface Props {
  label: string;
  veld: HalteVeld;
  fout?: string;
  onWijzig: (veld: HalteVeld) => void;
  /** Alleen voor velden die de reiziger zelf heeft toegevoegd. */
  onVerwijder?: () => void;
}

function Verwijderknop({ label, onKlik }: { label: string; onKlik: () => void }) {
  return (
    <button type="button" className={styles.verwijder} onClick={onKlik} aria-label={`${label} verwijderen`}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6 6l12 12M18 6 6 18" />
      </svg>
    </button>
  );
}

/** Vertelt wat het zoeken oplevert, ook aan een schermlezer. */
function Zoekstand({ status, aantal, metFout }: { status: Zoekstatus; aantal: number; metFout: boolean }) {
  if (status === 'bezig') return <div className={styles.melding}><Laden wat="Haltes zoeken" /></div>;
  return (
    <p role="status" className={styles.melding}>
      {status === 'klaar' && aantal > 0 && <span className="alleen-voorlezen">{aantal} {aantal === 1 ? 'halte' : 'haltes'} gevonden</span>}
      {status === 'klaar' && aantal === 0 && !metFout && 'Geen haltes gevonden.'}
      {status === 'fout' && 'Haltes zoeken lukt nu niet. Probeer het opnieuw.'}
    </p>
  );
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
        // Nog niets gekozen: laat de keuzes weer zien.
        onFocus={() => !veld.halte && void zoek(veld.tekst)}
        onBlur={sluit}
      />
      {onVerwijder && <Verwijderknop label={label} onKlik={onVerwijder} />}
      {fout && <p id={`${id}-fout`} className={styles.fout}>{fout}</p>}
      <Suggestielijst id={id} label={label} haltes={haltes} actieveHalte={actieveHalte} open={lijstOpen} onKies={kies} />
      <Zoekstand status={status} aantal={haltes.length} metFout={Boolean(fout)} />
    </div>
  );
}
