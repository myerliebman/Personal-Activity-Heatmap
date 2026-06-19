import { useEffect } from "react";
import { useMap, useMapEvent } from "react-leaflet";

export default function ZoomTracker({ onZoom }) {
  const map = useMap();

  useEffect(() => {
    onZoom(map.getZoom());
  }, [map, onZoom]);

  useMapEvent("zoom", (e) => {
    onZoom(e.target.getZoom());
  });

  return null;
}
