import "dotenv/config";
import express from "express";
import cors from "cors";
import { exchangeCodeForToken } from "./strava.js";
import { loadCachedActivities, refreshActivityCache } from "./activityCache.js";
import { loadTokens, clearTokens } from "./tokenStore.js";

const app = express();
const PORT = process.env.PORT || 8787;
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";
const REDIRECT_URI = process.env.STRAVA_REDIRECT_URI || `http://localhost:${PORT}/auth/callback`;

app.use(cors({ origin: CLIENT_URL }));
app.use(express.json());

app.get("/auth/login", (req, res) => {
  const params = new URLSearchParams({
    client_id: process.env.STRAVA_CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    response_type: "code",
    approval_prompt: "auto",
    scope: "activity:read_all",
  });
  res.redirect(`https://www.strava.com/oauth/authorize?${params.toString()}`);
});

app.get("/auth/callback", async (req, res) => {
  const { code, error } = req.query;
  if (error) return res.redirect(`${CLIENT_URL}?auth_error=${encodeURIComponent(error)}`);
  try {
    await exchangeCodeForToken(code);
    res.redirect(`${CLIENT_URL}?authenticated=1`);
  } catch (err) {
    res.redirect(`${CLIENT_URL}?auth_error=${encodeURIComponent(err.message)}`);
  }
});

app.get("/auth/status", (req, res) => {
  res.json({ authenticated: !!loadTokens() });
});

app.post("/auth/logout", (req, res) => {
  clearTokens();
  res.json({ ok: true });
});

app.get("/api/activities", async (req, res) => {
  try {
    const cached = loadCachedActivities();
    if (cached && req.query.refresh !== "1") {
      return res.json({ activities: cached, fromCache: true });
    }
    const activities = await refreshActivityCache();
    res.json({ activities, fromCache: false });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
