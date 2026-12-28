/** Dingen op straat die de kaart als punt kent. Hoe ze eruitzien weet de kaart niet. */
export type Spulsoort =
  | 'boom' | 'lantaarn' | 'bank' | 'fietsenrek' | 'afvalbak' | 'bloembak' | 'paaltje' | 'brievenbus' | 'container'
  | 'kolk' | 'putdeksel';

/** Breedtegraad en lengtegraad per ding, zoals `/api/buitenspullen` het geeft. */
export type Buitenspullen = Partial<Record<Spulsoort, (readonly [lat: number, lng: number])[]>>;
