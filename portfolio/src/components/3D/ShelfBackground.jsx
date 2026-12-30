import './ShelfBackground.css';

/**
 * The room behind the shelves: tiled wall, wood rail and striped awning. One piece as
 * wide as all the aisles, so nothing repeats or breaks when the store slides.
 */
export default function ShelfBackground() {
  return (
    <div className="shelf-background">
      <div className="room-wall" />
      <div className="room-rail" />
      <div className="room-lower-wall" />
      <div className="room-baseboard" />
      <div className="room-awning" />
    </div>
  );
}
