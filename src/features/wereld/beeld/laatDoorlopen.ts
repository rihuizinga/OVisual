/** Safari op een iPhone tekent niets van een vast scherm onder zijn eigen balk. Andere browsers hebben dit niet nodig. */
const heeftSafaribalk = (): boolean => globalThis.CSS?.supports?.('-webkit-touch-callout', 'none') ?? false;

/** Hoe hoog het toestel is zoals je het nu vasthoudt; 0 als de pagina niet over de hele breedte staat, zoals naast een andere app. */
export function schermhoogte({ screen, innerWidth, innerHeight }: Pick<Window, 'innerWidth' | 'innerHeight'> & {
  screen: Pick<Screen, 'width' | 'height'>;
}): number {
  // Safari draait `screen` niet mee als je de telefoon kantelt.
  const [kort, lang] = [Math.min(screen.width, screen.height), Math.max(screen.width, screen.height)];
  const [breed, hoog] = innerWidth > innerHeight ? [lang, kort] : [kort, lang];
  return Math.abs(innerWidth - breed) <= 2 ? hoog : 0;
}

/**
 * Laat het beeld op een iPhone doorlopen tot de onderrand van het scherm. Daarvoor ligt het gewoon in de pagina, en niet vast.
 * De pagina zelf mag dan niet verschuiven. Geef dit als `ref` aan het vak van de wereld.
 */
export function laatDoorlopen(el: HTMLElement | null) {
  if (!el || !heeftSafaribalk()) return;
  const meet = () => el.style.setProperty('--scherm', `${schermhoogte(window)}px`);
  const blijf = () => void (scrollY !== 0 && scrollTo(0, 0));
  el.dataset.doorlopend = '';
  meet();
  blijf();
  addEventListener('resize', meet);
  addEventListener('scroll', blijf);
  return () => {
    removeEventListener('resize', meet);
    removeEventListener('scroll', blijf);
  };
}
