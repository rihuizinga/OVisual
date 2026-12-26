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
  bovenaan: (id: string) => void;
}

/** Eén regel van de lijst. `zet` werkt hem bij zonder hem opnieuw te maken, zodat aandacht en vinger blijven waar ze zijn. */
export function maakRegel(id: string, { pak, schuif, haalWeg, bovenaan }: Handen) {
  const li = maak('li');
  li.dataset.id = id;
  const greep = knop('greep', '', '', () => undefined);
  const [nummer, tekst, merk] = [maak('b', 'plek'), maak('span', 'tekst'), maak('small', 'merk')];
  const [hoger, lager] = [knop('', 'Omhoog', '', () => schuif(id, -1)), knop('', 'Omlaag', '', () => schuif(id, 1))];
  const eerst = knop('', 'Bovenaan', '', () => bovenaan(id));
  const stappen = maak('div', 'stappen');
  stappen.append(hoger, lager, eerst);
  stappen.hidden = true;
  const weg = knop('weg', '×', '', () => haalWeg(id));
  const midden = maak('div', 'midden');
  midden.append(tekst, merk);
  li.append(greep, nummer, midden, weg, stappen);
  greep.setAttribute('aria-expanded', 'false');
  greep.addEventListener('pointerdown', (gebeurtenis) => {
    if (gebeurtenis.button === 0) pak(gebeurtenis, id);
  });
  /** Slepen hoeft niet: een tik op de greep toont knoppen. */
  function wisselStappen(): void {
    stappen.hidden = !stappen.hidden;
    greep.setAttribute('aria-expanded', String(!stappen.hidden));
  }
  // Een klik zonder aanwijzer komt van toetsenbord of schermlezer; een tik loopt via het slepen.
  greep.addEventListener('click', ({ detail }) => {
    if (detail === 0) wisselStappen();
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
    greep.setAttribute(
      'aria-label',
      `Versleep "${regel.tekst}", plek ${plek + 1} van ${aantal}. Tik voor knoppen, of gebruik pijl omhoog en omlaag.`,
    );
    hoger.setAttribute('aria-label', `Zet "${regel.tekst}" hoger`);
    eerst.setAttribute('aria-label', `Zet "${regel.tekst}" bovenaan`);
    lager.setAttribute('aria-label', `Zet "${regel.tekst}" lager`);
    weg.setAttribute('aria-label', `Haal "${regel.tekst}" weg`);
    greep.hidden = !magWijzigen || aantal < 2;
    if (greep.hidden) stappen.hidden = true;
    // Niet `disabled`: dan raakt het toetsenbord zijn plek kwijt.
    for (const deel of [hoger, eerst]) deel.setAttribute('aria-disabled', String(plek === 0));
    lager.setAttribute('aria-disabled', String(plek === aantal - 1));
    weg.hidden = !magWijzigen || !regel.wens;
  }
  return { li, greep, zet, wisselStappen };
}
export type Regeldeel = ReturnType<typeof maakRegel>;
