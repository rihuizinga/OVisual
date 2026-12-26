import { useEffect, useState } from 'react';

const LANG_MS = 5000;

/** Laadregel die na een paar tellen uitlegt waarom het langer duurt. */
export function Laden({ wat }: { wat: string }) {
  const [duurtLang, setDuurtLang] = useState(false);
  useEffect(() => {
    const klok = setTimeout(() => setDuurtLang(true), LANG_MS);
    return () => clearTimeout(klok);
  }, []);
  return (
    <p role="status">
      {wat}…{duurtLang && ' Dit kan de eerste keer een minuutje duren. Je hoeft niets te doen.'}
    </p>
  );
}
