import { textOn } from '../utils/textColor';

const colors = (aisle) => ({ '--sign-color': aisle.color, '--sign-ink': textOn(aisle.color) });

/**
 * The column between two aisles, passed on the way from one to the other. It is a solid
 * block that stands out from the shelves, so you see its sides as you go by (placeStore).
 */
export function AisleEnd({ before, after }) {
  return (
    <div className="aisle-end" aria-hidden="true">
      <div className="aisle-end-face aisle-end-side" />
      <div className="aisle-end-face aisle-end-side aisle-end-side-right" />
      <div className="aisle-end-face aisle-end-front">
        <div className="aisle-end-board" style={colors(after)}>
          <span className="aisle-end-num">{after.num}</span>
          <span>{after.label}</span>
          <span className="aisle-end-arrow">→</span>
        </div>
        <div className="aisle-end-board" style={colors(before)}>
          <span className="aisle-end-num">{before.num}</span>
          <span>{before.label}</span>
          <span className="aisle-end-arrow">←</span>
        </div>
      </div>
    </div>
  );
}

/** The same column without signs, where the store ends. */
export function StoreEnd({ isStart = false }) {
  return (
    <div className={`aisle-end${isStart ? ' aisle-end-start' : ''}`} aria-hidden="true">
      <div className="aisle-end-face aisle-end-side" />
      <div className="aisle-end-face aisle-end-side aisle-end-side-right" />
      <div className="aisle-end-face aisle-end-front" />
    </div>
  );
}

/** Signs in the bottom corners that lead to the aisles on either side. */
export function NextAisleSigns({ previous, next, onGo, disabled }) {
  const sign = (aisle, step, side) => aisle && (
    <button
      type="button"
      className={`next-aisle next-aisle-${side}`}
      style={colors(aisle)}
      aria-label={`${step < 0 ? 'Previous' : 'Next'} aisle: ${aisle.label}`}
      onClick={() => onGo(step)}
    >
      <span className="next-aisle-arrow" aria-hidden="true">{step < 0 ? '←' : '→'}</span>
      {aisle.label}
    </button>
  );
  return (
    <div inert={disabled}>
      {sign(previous, -1, 'left')}
      {sign(next, 1, 'right')}
    </div>
  );
}
