import { useMemo } from "react";
import { Polyline } from "react-leaflet";
import { HeatCanvas } from "./HeatCanvasRenderer.js";

// Each stroke is drawn as a low-alpha black line. Where activities overlap,
// canvas alpha-compositing stacks the strokes into higher accumulated alpha,
// which HeatCanvas then remaps to a yellow -> dark red color ramp based on
// how many times you've passed through that pixel.
const STROKE_COLOR = "#000000";
const STROKE_OPACITY = 0.16;

// Lines need to be thicker at low zoom (zoomed out) so single, non-overlapping
// routes are still visible -- otherwise a one-pixel-wide line vanishes when
// the whole route shrinks to a few screen pixels.
const BASE_ZOOM = 13;
const BASE_WEIGHT = 2.3;
const MIN_WEIGHT = 1.2;
const MAX_WEIGHT = 5;

export function weightForZoom(zoom) {
  const weight = BASE_WEIGHT + (BASE_ZOOM - zoom) * 0.4;
  return Math.min(MAX_WEIGHT, Math.max(MIN_WEIGHT, weight));
}

export default function RouteLayer({ activities, zoom }) {
  const weight = weightForZoom(zoom);
  const renderer = useMemo(() => new HeatCanvas({ padding: 0.5 }), []);

  return (
    <>
      {activities.map((a) => (
        <Polyline
          key={a.id}
          positions={a.latlngs}
          pathOptions={{
            renderer,
            color: STROKE_COLOR,
            weight,
            opacity: STROKE_OPACITY,
            lineCap: "round",
            lineJoin: "round",
          }}
          smoothFactor={1}
        />
      ))}
    </>
  );
}
