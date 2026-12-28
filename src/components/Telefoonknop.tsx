/** Pakt de telefoon van je personage. Daar zit de reisplanner in. */
export function Telefoonknop({ onKlik }: { onKlik: () => void }) {
  return (
    <button type="button" data-telefoonknop="" onClick={onKlik} aria-label="Pak je telefoon" aria-haspopup="dialog">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M8.5 2.5h7a2 2 0 0 1 2 2v15a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2zM11 18.5h2" />
      </svg>
    </button>
  );
}
