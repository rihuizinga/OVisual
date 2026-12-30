import { useState } from 'react';
import { magMelden, zetMelden } from '@/services/storing';

/** Of de app een korte melding mag sturen als hij vastloopt. */
export function Meldingkeuze() {
  const [aan, setAan] = useState(magMelden);
  return (
    <>
      <p>Loopt de app vast, dan stuurt hij ons een korte melding: wat er misging en op wat voor toestel. Geen naam, plek of reis.</p>
      <label>
        <input
          type="checkbox" checked={aan}
          onChange={({ target }) => {
            zetMelden(target.checked);
            setAan(target.checked);
          }}
        />{' '}
        Melding sturen als de app vastloopt
      </label>
    </>
  );
}
