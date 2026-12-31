import { useState } from 'react';
import s from './Leven.module.css';

const lessen = [
  ['Een leerling snapt breuken nog niet. Laat zien hoeveel een kwart van twaalf is.', ['3', '4', '6'], 0,
    'Verdeel twaalf potloden in vier gelijke groepjes. In elk groepje zitten drie potloden.'],
  ['Je helpt bij Nederlands. Welke zin zet je als goed voorbeeld op het bord?', ['Hij word blij.', 'Hij wordt blij.', 'Hij wort blij.'], 1,
    'Bij hij gebruik je hier de stam word plus een t.'],
  ['Je proefles gaat over schaal. Op de kaart is 1 cm in het echt 100 m. Hoe ver is 6 cm?', ['60 m', '6 km', '600 m'], 2,
    'Zes keer honderd meter is zeshonderd meter.'],
  ['De klas onderzoekt Delft. Je wilt weten of iedereen de stof begrijpt. Hoe sluit je de les af?',
    ['Zelf de tekst herhalen', 'Iedereen een route laten uitleggen', 'Alleen de snelste leerling vragen'], 1,
    'Iedereen legt een eigen route uit. Zo hoor je wie nog hulp kan gebruiken.'],
] as const;

export function Docent({ niveau, klaar }: { niveau: number; klaar: () => void }) {
  const [antwoord, kies] = useState(-1);
  const [vraag, opties, goed, uitleg] = lessen[niveau]!;
  return (
    <>
      <h3>Voor de klas</h3>
      <p>{vraag}</p>
      {antwoord === goed ? <>
        <p>{uitleg}</p>
        <div className={s.acties}><button type="button" onClick={klaar}>Les afronden</button></div>
      </> : <>
        <div className={s.keuzes}>
          {opties.map((tekst, i) => <button key={tekst} type="button" onClick={() => kies(i)}>{tekst}</button>)}
        </div>
        {antwoord >= 0 && <p role="status">Probeer een andere uitleg.</p>}
      </>}
    </>
  );
}
