/** Zo begint elk pandnummer in Delft; de bestanden bewaren alleen wat erachter komt. */
const DELFT = '05031';
export const nummer = (kort: number) => DELFT + String(kort).padStart(11, '0');
