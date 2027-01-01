/** How the room is drawn. The matching CSS is .room-floor and .room-ceiling in ShelfBackground.css. */
export const CEILING_LAMP = 496; // the lamps repeat this often, so the ceiling only slides this far
export const FLOOR_TILE = 248;   // the same, for two floor tiles

/** Eye level, where the lines of the floor and ceiling meet. `floorTop` is where the floor starts. */
export const getHorizon = (floorTop) => floorTop - 322;
