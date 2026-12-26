import type { Regel } from '../../logica/prio.ts';

/** Maakt een element met gewone tekst. Wat van buiten komt wordt zo nooit opmaak. */
export function maak<K extends keyof HTMLElementTagNameMap>(soort: K, klas = '', tekst = ''): HTMLElementTagNameMap[K] {
  const deel = document.createElement(soort);
  if (klas) deel.className = klas;
  if (tekst) deel.textContent = tekst;
  return deel;
}

export function knop(klas: string, tekst: string, label: string, doe: () => void): HTMLButtonElement {
  const deel = maak('button', klas, tekst);
  deel.type = 'button';
  deel.setAttribute('aria-label', label);
  deel.addEventListener('click', doe);
  return deel;
}

export interface Handen {
  pak: (gebeurtenis: PointerEvent, id: string) => void;
  schuif: (id: string, stap: number) => void;
  haalWeg: (id: string) => void;
}

/** Eén regel van de lijst. `zet` werkt hem bij zonder hem opnieuw te maken, zodat aandacht en vinger blijven waar ze zijn. */
export function maakRegel(id: string, { pak, schuif, haalWeg }: Handen) {
  const li = maak('li');
  li.dataset.id = id;
  const greep = knop('greep', '', '', () => undefined);
  const [nummer, tekst, merk] = [maak('b', 'plek'), maak('span', 'tekst'), maak('small', 'merk')];
  const [hoger, lager] = [knop('stap', '↑', '', () => schuif(id, -1)), knop('stap', '↓', '', () => schuif(id, 1))];
  const weg = knop('weg', '×', '', () => haalWeg(id));
  const midden = maak('div', 'midden');
  midden.append(tekst, merk);
  li.append(greep, nummer, midden, hoger, lager, weg);
  greep.addEventListener('pointerdown', (gebeurtenis) => {
    if (gebeurtenis.button === 0) pak(gebeurtenis, id);
  });
  greep.addEventListener('keydown', (toets) => {
    const stap = { ArrowUp: -1, ArrowDown: 1 }[toets.key];
    if (!stap) return;
    toets.preventDefault();
    schuif(id, stap);
  });

  function zet(regel: Regel, plek: number, aantal: number, magWijzigen: boolean): void {
    nummer.textContent = String(plek + 1);
    tekst.textContent = regel.tekst;
    merk.textContent = regel.stand === 'bezig' ? 'Nu bezig' : regel.wens ? 'Jouw wens' : '';
    li.classList.toggle('nu-bezig', regel.stand === 'bezig');
    greep.setAttribute('aria-label', `Versleep "${regel.tekst}", plek ${plek + 1} van ${aantal}. Of gebruik pijl omhoog en omlaag.`);
    hoger.setAttribute('aria-label', `Zet "${regel.tekst}" hoger`);
    lager.setAttribute('aria-label', `Zet "${regel.tekst}" lager`);
    weg.setAttribute('aria-label', `Haal "${regel.tekst}" weg`);
    for (const deel of [greep, hoger, lager]) deel.hidden = !magWijzigen || aantal < 2;
    weg.hidden = !magWijzigen || !regel.wens;
  }
  return { li, greep, zet };
}
export type Regeldeel = ReturnType<typeof maakRegel>;
