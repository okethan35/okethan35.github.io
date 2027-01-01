/** In a panel: a name that leads to something else in the store. */
export default function VisitButton({ name, onClick }) {
  return (
    <button type="button" className="visit-button" aria-label={`Go to ${name}`} onClick={onClick}>
      {name} <span aria-hidden="true">→</span>
    </button>
  );
}
