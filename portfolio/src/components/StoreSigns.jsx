const burst = (cx, cy, r, points = 16) => Array.from({ length: points * 2 }, (_, i) => {
  const reach = i % 2 ? r * 0.84 : r;
  const at = (i * Math.PI) / points;
  return `${(cx + reach * Math.sin(at)).toFixed(1)},${(cy - reach * Math.cos(at)).toFixed(1)}`;
}).join(' ');

const Tape = ({ x, y, turn }) => <rect x={x - 21} y={y - 8} width="42" height="16" fill="#FFF5E0" opacity="0.75" transform={`rotate(${turn} ${x} ${y})`} />;
/** Lettering with a hard shadow, squeezed or stretched to `width`. */
const Words = ({ y, size, width, color, shadow, children }) => [[3, shadow], [0, color]].map(([shift, fill]) => fill && (
  <text key={shift} x={120 + shift} y={y + shift} fontSize={size} textLength={width} lengthAdjust="spacingAndGlyphs" textAnchor="middle" fill={fill}>{children}</text>
));

/** Paper signs taped inside the storefront's windows. */
export function SpecialsSign() {
  return (
    <svg className="street-sign" viewBox="0 0 240 190">
      <g transform="rotate(-3 120 95)">
        <rect x="17" y="21" width="214" height="134" fill="rgba(92, 38, 14, 0.3)" />
        <rect x="12" y="16" width="214" height="134" fill="#FFF5E0" stroke="#2B1B17" strokeWidth="4" />
        <rect x="14" y="18" width="210" height="40" fill="#1FA9A4" />
        <path d="M14 58H224" stroke="#2B1B17" strokeWidth="4" />
        <Words y={46} size={22} width={176} color="#FFF5E0">THIS WEEK&apos;S</Words>
        <Words y={107} size={38} width={188} color="#F0544F" shadow="#2B1B17">SPECIALS</Words>
        <path d="M32 126H150" stroke="#F4C542" strokeWidth="7" strokeLinecap="round" />
        <Tape x={16} y={18} turn={-42} /><Tape x={222} y={18} turn={42} />
      </g>
      <polygon points={burst(194, 142, 39)} fill="#F4C542" stroke="#2B1B17" strokeWidth="4" strokeLinejoin="round" />
      <text x="194" y="150" fontSize="19" textAnchor="middle" fill="#2B1B17" transform="rotate(8 194 142)">$0.00</text>
    </svg>
  );
}

export function TrySign() {
  return (
    <svg className="street-sign" viewBox="0 0 240 190">
      <g transform="rotate(2.5 120 95)">
        <rect x="21" y="17" width="208" height="162" fill="rgba(92, 38, 14, 0.3)" />
        <rect x="16" y="12" width="208" height="162" fill="#C2352B" stroke="#2B1B17" strokeWidth="4" />
        <rect x="25" y="21" width="190" height="144" fill="none" stroke="#FFF5E0" strokeWidth="2.5" />
        <Words y={72} size={46} width={118} color="#F4C542" shadow="#2B1B17">TRY</Words>
        <Words y={104} size={25} width={126} color="#FFF5E0">BEFORE</Words>
        <Words y={147} size={36} width={170} color="#FFF5E0" shadow="#2B1B17">YOU HIRE</Words>
        <Tape x={20} y={14} turn={-42} /><Tape x={220} y={14} turn={42} />
      </g>
    </svg>
  );
}

/** A small starburst on a shelf's edge, such as "New in". */
export function ShelfFlag({ lines }) {
  return (
    <svg className="shelf-flag" viewBox="0 0 60 60" aria-hidden="true">
      <polygon points={burst(31, 32, 27, 12)} fill="rgba(43, 27, 23, 0.35)" />
      <polygon points={burst(30, 30, 27, 12)} fill="#F4C542" stroke="#2B1B17" strokeWidth="2.5" strokeLinejoin="round" />
      {lines.map((line, i) => <text key={line} x="30" y={35 + (i - (lines.length - 1) / 2) * 13} fontSize="13" textAnchor="middle" fill="#2B1B17">{line}</text>)}
    </svg>
  );
}
