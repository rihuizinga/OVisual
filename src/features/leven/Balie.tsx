import { useState } from 'react';
import s from './Leven.module.css';

const museumvragen = [
  ['Ik heb online een kaartje gekocht. Waar kan ik het laten scannen?', 'Entree'],
  ['Is er een plek waar ik mijn jas kan achterlaten?', 'Garderobe'],
  ['Ik wil een ansichtkaart kopen voor mijn oma.', 'Museumwinkel'],
] as const;
const bibliotheekvragen = [
  ['Ik zoek een rustige tafel om mijn verslag af te maken.', 'Studieplekken'],
  ['Ik wil een broodje en een cappuccino bestellen.', 'Coffee Star'],
  ['Waar staan de boeken in de grote hal?', 'Blauwe boekenwand'],
] as const;

export function Balie({ museum, klaar }: { museum: boolean; klaar: () => void }) {
  const vragen = museum ? museumvragen : bibliotheekvragen;
  const [nummer, zet] = useState(0);
  const [mis, meld] = useState(false);
  const vraag = vragen[nummer];
  return (
    <>
      <h3>{museum ? 'Museumbalie' : 'TU Library · Receptie'}</h3>
      <p aria-live="polite">{vraag ? '“' + vraag[0] + '”' : 'Alle bezoekers hebben hun weg gevonden!'}</p>
      {vraag && <div className={s.keuzes}>
        {[1, 2, 0].map((i) => {
          const antwoord = vragen[i]![1];
          return (
            <button type="button" key={antwoord} onClick={() => {
              meld(antwoord !== vraag[1]);
              if (antwoord === vraag[1]) zet(nummer + 1);
            }}>{antwoord}</button>
          );
        })}
      </div>}
      <p role="status">{mis ? 'Die plek past niet bij de vraag. Probeer het nog eens.' : nummer + ' van 3 bezoekers geholpen'}</p>
      {!vraag && <div className={s.acties}><button type="button" onClick={klaar}>Dienst afronden</button></div>}
    </>
  );
}
