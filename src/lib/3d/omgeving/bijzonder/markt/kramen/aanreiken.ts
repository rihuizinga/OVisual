/** Achter welke kraam de verkoper nu iets voor jou inpakt of aanreikt; het vaste nummer van de kraam, of null. */
let kraam: number | null = null;

export const zetAanreiken = (nummer: number | null) => void (kraam = nummer);
export const reiktAan = (nummer: number) => kraam === nummer;
