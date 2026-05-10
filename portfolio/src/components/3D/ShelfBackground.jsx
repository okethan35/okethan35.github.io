import './ShelfBackground.css';

/**
 * ShelfBackground — Illustrated grocery room environment.
 *
 * Renders the full room background (ceiling, wall, wainscot, floor)
 * plus the shelf cabinet structure.
 *
 * IMPORTANT: The .room-light-strip is rendered as a FIXED sibling
 * outside this component in GroceryStore3D.jsx so it never parallaxes
 * during aisle transitions. Do NOT put it inside this component.
 *
 * Usage in GroceryStore3D.jsx:
 *
 *   // Fixed light strip (never moves with world strip)
 *   <div style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 2, pointerEvents: 'none' }}>
 *     <div className="room-light-strip" />
 *   </div>
 *
 *   // Room scene (travels with each aisle in world strip)
 *   <ShelfBackground showLightCone={true} accentColor="#F0544F" />
 */
export default function ShelfBackground({ className = '', showLightCone = true, accentColor = null }) {
  const coneStyle = accentColor ? {
    background: `radial-gradient(ellipse 52% 52% at 50% 0%,
      ${accentColor}15 0%,
      rgba(255,250,200,0.06) 40%,
      transparent 68%
    )`,
  } : {};

  return (
    <div className={`shelf-background ${className}`}>
      {/* Ceiling band */}
      <div className="room-ceiling" />

      {/* Light cone — travels with room, tinted by active aisle color */}
      {showLightCone && (
        <div className="room-light-cone" style={coneStyle} />
      )}

      {/* Upper wall with grid texture */}
      <div className="room-wall" />

      {/* Wainscot cap rail */}
      <div className="room-cap-rail" />

      {/* Lower wainscot panel */}
      <div className="room-wainscot" />

      {/* Baseboard */}
      <div className="room-baseboard" />

      {/* Tiled floor */}
      <div className="room-floor" />

      {/* Side vignettes */}
      <div className="room-vig-l" />
      <div className="room-vig-r" />

      {/* Film grain noise */}
      <div className="room-noise" />
    </div>
  );
}
