import { useEffect, useRef, useState } from 'react';
import styles from './Incheckstand.module.css';

/** Zo lang blijft het bericht groot in beeld; daarna is het kleine teken bij de stationsnaam genoeg. */
const BERICHT_MS = 4000;

function Vinkje() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" />
      <path d="M7.5 12.5l3 3 6-6.5" />
    </svg>
  );
}

/** Klein teken bij de stationsnaam, zolang je bent ingecheckt. */
export function Inchecktteken({ ingecheckt }: { ingecheckt: boolean }) {
  if (!ingecheckt) return null;
  return <p className={styles.teken}><Vinkje />Ingecheckt</p>;
}

/** Zegt groot en hardop dat je bent in- of uitgecheckt, alleen op het moment dat het verandert. */
export function Incheckbericht({ ingecheckt }: { ingecheckt: boolean }) {
  const [tekst, setTekst] = useState('');
  const vorige = useRef(ingecheckt);

  useEffect(() => {
    if (vorige.current === ingecheckt) return;
    vorige.current = ingecheckt;
    setTekst(ingecheckt ? 'Je bent ingecheckt' : 'Je bent uitgecheckt');
  }, [ingecheckt]);

  useEffect(() => {
    if (!tekst) return;
    const klaar = setTimeout(() => setTekst(''), BERICHT_MS);
    return () => clearTimeout(klaar);
  }, [tekst]);

  // Het vak voor de schermlezer staat er altijd: een nieuw vak wordt vaak niet voorgelezen.
  return <p className={tekst ? styles.bericht : 'alleen-voorlezen'} role="status">{tekst && <><Vinkje />{tekst}</>}</p>;
}
