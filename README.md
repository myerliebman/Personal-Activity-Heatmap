# Personal Heatmap

Visualize all your Strava activities on a single map, filterable by activity type, with a Strava-style density heatmap (the more you've passed through an area, the redder it gets).

## How it works

- **Server** (`server/`): Express app that handles Strava OAuth, fetches all your activities via the Strava API, decodes each activity's polyline, and caches the result locally in `server/.data/`.
- **Client** (`client/`): React + Leaflet app that fetches the cached activities from the server and draws them on a map, with checkboxes to filter by activity type (Run, Ride, Hike, etc).

Nothing leaves your machine — tokens and activity data are stored in `server/.data/` (gitignored), and the app only talks to `localhost`. Strava's API only supports OAuth login — there's no username/password option for third-party apps.

## Prerequisites

You need [Node.js](https://nodejs.org/) installed (version 18 or newer). To check if you already have it:

```bash
node -v
```

If that fails or shows an old version, install Node from [nodejs.org](https://nodejs.org/) (the LTS version) and re-check.

You'll also need a Strava account (the activities you want to visualize must already be on Strava).

## 1. Create a Strava API application

Strava requires every app to register for its own API credentials (a client ID + secret) — this is what lets the app ask Strava for permission to read your activities.

1. Log into Strava in your browser, then go to [strava.com/settings/api](https://www.strava.com/settings/api).
2. Fill out the "My API Application" form:
   - **Application Name**: anything, e.g. `Personal Heatmap`
   - **Category**: anything reasonable, e.g. `Data Importer` or `Visualizer`
   - **Club**: leave blank
   - **Website**: `http://localhost` (required field, but not actually used)
   - **Authorization Callback Domain**: `localhost` — this is the important one, it must be exactly `localhost` with no `http://` or trailing slash
3. Submit the form. Strava will show you a page with your **Client ID** and **Client Secret** — keep this page open, you'll need both values in the next step.

## 2. Download the project and install dependencies

If you haven't already, get the project onto your machine (e.g. `git clone` it, or just make sure you have the `strava-heatmap` folder). Then, from a terminal:

```bash
cd strava-heatmap/server
npm install
```

```bash
cd ../client
npm install
```

This downloads all the packages each half of the app needs (Express, React, Leaflet, etc.) into `node_modules/` folders — it doesn't require any global installs.

## 3. Add your Strava credentials

Open `server/.env` in a text editor (it already exists with empty/default values) and fill in the Client ID and Secret from step 1:

```
STRAVA_CLIENT_ID=your_client_id
STRAVA_CLIENT_SECRET=your_client_secret
STRAVA_REDIRECT_URI=http://localhost:8787/auth/callback
CLIENT_URL=http://localhost:5173
PORT=8787
```

Only `STRAVA_CLIENT_ID` and `STRAVA_CLIENT_SECRET` need to be filled in — the rest are already set correctly for running everything locally and don't need to change unless you know you want different ports.

## 4. Run the app

The server and client run as two separate processes, so you need **two terminal windows/tabs** open at the same time.

**Terminal 1 — start the backend:**

```bash
cd strava-heatmap/server
npm run dev
```

You should see `Server running at http://localhost:8787`. Leave this terminal open and running.

**Terminal 2 — start the frontend:**

```bash
cd strava-heatmap/client
npm run dev
```

Vite will print a local URL, usually `http://localhost:5173`. Leave this terminal open too.

## 5. Use it

Open `http://localhost:5173` in your browser. Click **Connect with Strava**, log into Strava if prompted, and click **Authorize**. You'll be redirected back to the app, and it will start pulling your activity history and drawing it on the map.

To stop the app, go to each terminal and press `Ctrl+C`.

## Notes

- Activity routes are drawn from each activity's `summary_polyline`, which Strava only provides for activities with GPS data (manual entries or indoor workouts without a route won't appear).
- Activities are cached locally after the first load (in `server/.data/`). Click **Refresh from Strava** in the sidebar to re-fetch everything (e.g. after a new ride/run).
- If you ever want to start over with a clean login, click **Log out** in the sidebar, or delete the `server/.data/` folder.

## Troubleshooting

- **"Not authenticated" / errors after clicking Connect with Strava**: double check `STRAVA_CLIENT_ID` and `STRAVA_CLIENT_SECRET` in `server/.env` match exactly what's shown on [strava.com/settings/api](https://www.strava.com/settings/api), and that the Authorization Callback Domain there is set to `localhost`.
- **Port already in use**: if `npm run dev` in the server fails with `EADDRINUSE`, something else is already using port 8787. Find and stop it (`lsof -ti:8787 | xargs kill` on macOS/Linux), then retry.
- **Blank map / no routes**: make sure both terminals are running at the same time — the client (port 5173) needs the server (port 8787) to be reachable to load your activities.
