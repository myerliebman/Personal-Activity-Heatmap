import fs from "fs";
import path from "path";
import polyline from "@mapbox/polyline";
import { fetchAllActivities } from "./strava.js";

const DATA_DIR = path.join(process.cwd(), ".data");
const CACHE_FILE = path.join(DATA_DIR, "activities.json");

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

function toMapActivity(raw) {
  const summaryPolyline = raw.map && raw.map.summary_polyline;
  if (!summaryPolyline) return null;
  const latlngs = polyline.decode(summaryPolyline); // [[lat, lng], ...]
  return {
    id: raw.id,
    name: raw.name,
    type: raw.type,
    start_date: raw.start_date,
    distance: raw.distance,
    latlngs,
  };
}

export function loadCachedActivities() {
  if (!fs.existsSync(CACHE_FILE)) return null;
  return JSON.parse(fs.readFileSync(CACHE_FILE, "utf-8"));
}

export async function refreshActivityCache(onProgress) {
  const raw = await fetchAllActivities(onProgress);
  const mapped = raw.map(toMapActivity).filter(Boolean);
  ensureDataDir();
  fs.writeFileSync(CACHE_FILE, JSON.stringify(mapped));
  return mapped;
}
