/** Wie op het toestel om minder beweging vraagt, krijgt stilstaande figuren en geen meelopende camera. */
export const magBewegen = (): boolean => !matchMedia('(prefers-reduced-motion: reduce)').matches;
