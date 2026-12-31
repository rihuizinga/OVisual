import { useState } from 'react';
import s from './Leven.module.css';

const diensten = [
  {
    titel: 'Een vertrouwd gezicht',
    vraag: 'Mevrouw Vos is hier pas net. “Iedereen kent elkaar al. Ik weet niet waar ik moet gaan zitten.”',
    opties: ['Een stoel aanwijzen en doorlopen', 'Vragen of ze samen koffie wil drinken', 'Direct de hele groep voorstellen'],
    goed: 1, reactie: '“Graag. En zeg maar Els. Hoe heet jij?”', tip: 'Begin klein. Els wil graag iemand leren kennen.',
  },
  {
    titel: 'Samen op pad',
    vraag: 'Samir vertelt dat hij vroeger elke donderdag op de Markt kwam. “De drukte vind ik tegenwoordig wat veel.”',
    opties: ['Samen een rustig moment uitkiezen', 'Op het drukste uur gaan', 'De Markt voortaan overslaan'],
    goed: 0, reactie: '“Laten we vroeg gaan. Dan laat ik je mijn lievelingsplek zien.”', tip: 'Samir wil nog steeds graag naar de Markt.',
  },
  {
    titel: 'Je dienst overdragen',
    vraag: 'Els vraagt of je aan je collega wilt vertellen dat ze morgen mee wil. Ze wil graag naast Samir zitten.',
    opties: ['Alleen zeggen dat de bus bijna vol is', 'Niets doorgeven', 'Aan je collega doorgeven dat Els mee wil en naast Samir wil zitten'],
    goed: 2, reactie: 'Je collega reserveert twee plekken naast elkaar.', tip: 'Wat vroeg Els je precies door te geven?',
  },
  {
    titel: 'Een ochtend op de Markt',
    vraag: 'Samir wil de kraampjes laten zien. Els wil eerst even zitten. De groep heeft de hele ochtend de tijd.',
    opties: ['Meteen alle kraampjes aflopen', 'Samen koffie drinken en daarna met Samir op pad', 'Meteen terug naar huis'],
    goed: 1, reactie: 'Els schuift aan. Samir tekent alvast de route op een servetje. “Volgende week weer?”',
    tip: 'Maak ruimte voor allebei de wensen.',
  },
];

export function Zorg({ niveau, klaar }: { niveau: number; klaar: () => void }) {
  const [keuze, kies] = useState(-1);
  const dienst = diensten[niveau];
  if (!dienst) return null;
  const gelukt = keuze === dienst.goed;
  return (
    <>
      <h3>{dienst.titel}</h3>
      <p>{dienst.vraag}</p>
      {!gelukt && <div className={s.thuis}>
        {dienst.opties.map((tekst, i) => <button type="button" key={tekst} onClick={() => kies(i)}>{tekst}</button>)}
      </div>}
      <p role="status">{gelukt ? dienst.reactie : keuze >= 0 ? dienst.tip : ''}</p>
      {gelukt && <div className={s.acties}>
        <button type="button" onClick={klaar}>{niveau === 3 ? 'Uitstapje afronden' : 'Dienst afronden'}</button>
      </div>}
    </>
  );
}
