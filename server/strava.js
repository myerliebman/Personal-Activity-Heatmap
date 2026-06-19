import fetch from "node-fetch";
import { loadTokens, saveTokens } from "./tokenStore.js";

const STRAVA_BASE = "https://www.strava.com/api/v3";

export async function exchangeCodeForToken(code) {
  const res = await fetch("https://www.strava.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: process.env.STRAVA_CLIENT_ID,
      client_secret: process.env.STRAVA_CLIENT_SECRET,
      code,
      grant_type: "authorization_code",
    }),
  });
  if (!res.ok) throw new Error(`Token exchange failed: ${await res.text()}`);
  const data = await res.json();
  saveTokens({
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: data.expires_at,
  });
  return data;
}

async function refreshAccessToken(tokens) {
  const res = await fetch("https://www.strava.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: process.env.STRAVA_CLIENT_ID,
      client_secret: process.env.STRAVA_CLIENT_SECRET,
      refresh_token: tokens.refresh_token,
      grant_type: "refresh_token",
    }),
  });
  if (!res.ok) throw new Error(`Token refresh failed: ${await res.text()}`);
  const data = await res.json();
  const updated = {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: data.expires_at,
  };
  saveTokens(updated);
  return updated;
}

export async function getValidAccessToken() {
  let tokens = loadTokens();
  if (!tokens) throw new Error("Not authenticated. Visit /auth/login first.");
  const nowSeconds = Math.floor(Date.now() / 1000);
  if (tokens.expires_at <= nowSeconds + 60) {
    tokens = await refreshAccessToken(tokens);
  }
  return tokens.access_token;
}

export async function fetchAllActivities(onProgress) {
  const accessToken = await getValidAccessToken();
  const all = [];
  let page = 1;
  const perPage = 200;
  while (true) {
    const res = await fetch(
      `${STRAVA_BASE}/athlete/activities?per_page=${perPage}&page=${page}`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    if (!res.ok) throw new Error(`Activities fetch failed: ${await res.text()}`);
    const batch = await res.json();
    if (batch.length === 0) break;
    all.push(...batch);
    if (onProgress) onProgress(all.length);
    if (batch.length < perPage) break;
    page += 1;
  }
  return all;
}
