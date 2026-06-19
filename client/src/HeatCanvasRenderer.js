import L from "leaflet";

// Color ramp applied to accumulated line density: pale yellow where you've
// passed through once, deep red where many routes overlap.
const STOPS = [
  { t: 0.0, c: [254, 196, 79] },
  { t: 0.2, c: [253, 141, 60] },
  { t: 0.45, c: [240, 90, 41] },
  { t: 0.7, c: [227, 26, 28] },
  { t: 1.0, c: [128, 0, 38] },
];

function buildLUT() {
  const lut = new Uint8ClampedArray(256 * 3);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    let a = STOPS[0];
    let b = STOPS[STOPS.length - 1];
    for (let s = 0; s < STOPS.length - 1; s++) {
      if (t >= STOPS[s].t && t <= STOPS[s + 1].t) {
        a = STOPS[s];
        b = STOPS[s + 1];
        break;
      }
    }
    const localT = b.t === a.t ? 0 : (t - a.t) / (b.t - a.t);
    lut[i * 3] = a.c[0] + (b.c[0] - a.c[0]) * localT;
    lut[i * 3 + 1] = a.c[1] + (b.c[1] - a.c[1]) * localT;
    lut[i * 3 + 2] = a.c[2] + (b.c[2] - a.c[2]) * localT;
  }
  return lut;
}

const LUT = buildLUT();

// Boosts faint, single-pass strokes so a route you've only run once is still
// visible against the basemap, while denser overlaps still read as "more".
const ALPHA_BOOST = 2.4;

// Custom Leaflet Canvas renderer: draws paths normally (so overlapping
// strokes accumulate alpha via standard compositing), then walks the pixel
// buffer and remaps alpha -> a color from the gradient above.
export const HeatCanvas = L.Canvas.extend({
  _initContainer() {
    const container = (this._container = document.createElement("canvas"));
    L.DomEvent.on(container, "mousemove", this._onMouseMove, this);
    L.DomEvent.on(
      container,
      "click dblclick mousedown mouseup contextmenu",
      this._onClick,
      this
    );
    L.DomEvent.on(container, "mouseout", this._handleMouseOut, this);
    container["_leaflet_disable_events"] = true;
    this._ctx = container.getContext("2d", { willReadFrequently: true });
  },

  _redraw() {
    L.Canvas.prototype._redraw.call(this);
    this._colorize();
  },

  _colorize() {
    const ctx = this._ctx;
    const canvas = this._container;
    if (!canvas.width || !canvas.height) return;
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a === 0) continue;
      const idx = a * 3;
      data[i] = LUT[idx];
      data[i + 1] = LUT[idx + 1];
      data[i + 2] = LUT[idx + 2];
      data[i + 3] = Math.min(255, a * ALPHA_BOOST);
    }
    ctx.putImageData(imgData, 0, 0);
  },
});
