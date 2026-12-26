import { MAX_WENS } from '../../logica/prio.ts';
import { maak } from './regel.ts';

/** Een korte wens toevoegen. */
export function maakFormulier(voegToe: (tekst: string) => void): HTMLFormElement {
  const formulier = maak('form', 'erbij');
  const [label, veld, stuur] = [maak('label', '', 'Voeg iets toe'), maak('input'), maak('button', '', 'Voeg toe')];
  veld.id = `wens-${Math.random().toString(36).slice(2)}`;
  Object.assign(veld, { type: 'text', maxLength: MAX_WENS, required: true, autocomplete: 'off', enterKeyHint: 'done' });
  label.htmlFor = veld.id;
  formulier.append(label, veld, stuur);
  formulier.addEventListener('submit', (gebeurtenis) => {
    gebeurtenis.preventDefault();
    const tekst = veld.value.replace(/\s+/g, ' ').trim().slice(0, MAX_WENS);
    if (tekst) voegToe(tekst);
    formulier.reset();
  });
  return formulier;
}
