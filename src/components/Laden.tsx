import { useEffect, useState } from 'react';
import styles from './Laden.module.css';

const LANG_MS = 5000;

/** Laadregel die na een paar tellen uitlegt waarom het langer duurt. Met `kaarten` zie je al waar de lijst komt. */
export function Laden({ wat, kaarten = false }: { wat: string; kaarten?: boolean }) {
  const [duurtLang, setDuurtLang] = useState(false);
  useEffect(() => {
    const klok = setTimeout(() => setDuurtLang(true), LANG_MS);
    return () => clearTimeout(klok);
  }, []);
  return (
    <>
      <p role="status">
        {wat}…{duurtLang && ' Dit kan de eerste keer een minuutje duren. Je hoeft niets te doen.'}
      </p>
      {kaarten && [1, 2, 3].map((nummer) => <div key={nummer} className={styles.kaart} aria-hidden="true" />)}
    </>
  );
}
