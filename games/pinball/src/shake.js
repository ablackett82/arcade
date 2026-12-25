// A real nudge: shove the tablet sideways and the balls, which want to stay where they
// were, slide the other way across the glass.
const SHOVE = 4;    // m/s² sideways, more than picking it up or tapping it makes
const REST = 500;   // ms: a shove has a stop at the end of it, which must not count as one back

export class Shake {
  constructor() { this.until = 0; }

  /** e: a devicemotion event. angle: how far the screen is turned (0, 90, 180, -90).
      Returns -1 or 1, the way the balls should go on the screen, or 0. */
  feel(e, angle, now) {
    const a = e.acceleration, g = e.accelerationIncludingGravity;
    if (a?.x == null || g?.x == null) return 0;
    const r = angle * Math.PI / 180, cos = Math.cos(r), sin = Math.sin(r);
    const side = a.x * cos - a.y * sin;
    if (now < this.until || Math.abs(side) < SHOVE || Math.abs(a.z) > Math.abs(side) * 1.5) return 0;
    // iPads report every axis the opposite way round to the standard. Gravity tells which this
    // is: by the standard it reads positive out of the screen and up it, however it is held.
    const up = (g.z - a.z) + (g.x - a.x) * sin + (g.y - a.y) * cos;
    this.until = now + REST;
    return side * up > 0 ? -1 : 1;
  }
}
