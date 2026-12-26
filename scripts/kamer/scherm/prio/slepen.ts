const RAND = 84;
const MAX_VAART = 14;
export const LANDEN = 180;

interface Blokje {
  boven: number;
  hoogte: number;
}

/** Waar een regel terechtkomt als je hem `afstand` verschuift, en hoeveel de andere opzij gaan. */
export function berekenPlek(blokjes: Blokje[], van: number, afstand: number): { naar: number; opzij: number[]; landing: number } {
  const eigen = blokjes[van]!;
  const [boven, onder] = [eigen.boven + afstand, eigen.boven + eigen.hoogte + afstand];
  let naar = van;
  let landing = 0;
  const opzij = blokjes.map(({ boven: b, hoogte }, i) => {
    const midden = b + hoogte / 2;
    if (i > van && onder > midden) {
      naar += 1;
      landing += hoogte;
      return -eigen.hoogte;
    }
    if (i < van && boven < midden) {
      naar -= 1;
      landing -= hoogte;
      return eigen.hoogte;
    }
    return 0;
  });
  return { naar, opzij, landing };
}

/** Hoe hard het venster meeschuift als je vinger bij de rand is. */
export function vaart(y: number, boven: number, onder: number): number {
  if (y < boven + RAND) return -MAX_VAART * Math.min(1, (boven + RAND - y) / RAND);
  if (y > onder - RAND) return MAX_VAART * Math.min(1, (y - onder + RAND) / RAND);
  return 0;
}

/** Een regel blijft binnen de lijst: niet boven de eerste en niet onder de laatste plek. */
export function binnenLijst(blokjes: Blokje[], van: number, afstand: number): number {
  const [eigen, laatste] = [blokjes[van]!, blokjes.at(-1)!];
  return Math.max(blokjes[0]!.boven - eigen.boven, Math.min(laatste.boven + laatste.hoogte - eigen.boven - eigen.hoogte, afstand));
}

const rustig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Laat één regel met de vinger meebewegen tot hij wordt losgelaten. Geeft de nieuwe plek door na een zachte landing. */
export function sleep(start: PointerEvent, greep: HTMLElement, regel: HTMLElement, klaar: (naar: number) => void): void {
  const lijst = regel.parentElement!;
  const regels = [...lijst.children] as HTMLElement[];
  const rol = regel.closest('dialog') ?? document.documentElement;
  const van = regels.indexOf(regel);
  const blokjes = regels.map((deel) => ({ boven: deel.offsetTop, hoogte: deel.offsetHeight }));
  const beginRol = rol.scrollTop;
  let y = start.clientY;
  let plek = berekenPlek(blokjes, van, 0);
  let beeld = requestAnimationFrame(schuifMee);

  const gewenst = () => y - start.clientY + rol.scrollTop - beginRol;
  function zet(): void {
    const afstand = binnenLijst(blokjes, van, gewenst());
    plek = berekenPlek(blokjes, van, afstand);
    regels.forEach(
      (deel, i) => (deel.style.transform = i === van ? `translateY(${afstand}px) scale(1.02)` : `translateY(${plek.opzij[i]}px)`),
    );
  }
  function schuifMee(): void {
    const { top, bottom } = rol.getBoundingClientRect();
    const stap = vaart(y, Math.max(0, top), Math.min(innerHeight, bottom));
    const teVer = gewenst() - binnenLijst(blokjes, van, gewenst());
    if (stap && stap * teVer <= 0) {
      rol.scrollTop += stap;
      zet();
    }
    beeld = requestAnimationFrame(schuifMee);
  }
  function beweeg(gebeurtenis: PointerEvent): void {
    y = gebeurtenis.clientY;
    zet();
  }
  function stop(gebeurtenis: PointerEvent): void {
    cancelAnimationFrame(beeld);
    greep.removeEventListener('pointermove', beweeg);
    for (const naam of ['pointerup', 'pointercancel'] as const) greep.removeEventListener(naam, stop);
    if (gebeurtenis.type === 'pointercancel') {
      plek = berekenPlek(blokjes, van, 0);
      regels.forEach((deel) => (deel.style.transform = ''));
    }
    regel.classList.replace('sleept', 'landt');
    regel.style.transform = `translateY(${plek.landing}px)`;
    setTimeout(land, rustig() ? 0 : LANDEN);
  }
  function land(): void {
    lijst.classList.remove('schuift');
    regel.classList.remove('landt');
    regels.forEach((deel) => (deel.style.transform = ''));
    klaar(plek.naar);
  }

  lijst.classList.add('schuift');
  regel.classList.add('sleept');
  greep.setPointerCapture(start.pointerId);
  greep.addEventListener('pointermove', beweeg);
  for (const naam of ['pointerup', 'pointercancel'] as const) greep.addEventListener(naam, stop);
}
