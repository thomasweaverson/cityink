# cityink Frontend (MVP)

SPA for working with a personal interactive world map: authentication, map display, drawing and editing geometric objects, and autosaving to the Backend.

The Backend is located separately: `C:\IT\VIBE\cityink-backend` (in WSL2: `/mnt/c/IT/VIBE/cityink-backend`), running at `http://localhost:3000`. The Frontend runs at `http://localhost:5173`.

## Technologies

| Technology                              | Version         | Purpose                          |
| --------------------------------------- | --------------- | -------------------------------- |
| React / React DOM                       | 19.3.1          | UI                               |
| TypeScript                              | 7.0.2           | Strict typing                    |
| Vite                                    | 8.4.3           | Build and dev server             |
| React Router                            | 8.5.4           | Data Router, protected routes    |
| Redux Toolkit / React Redux             | 2.16.0 / 9.3.1  | Application state and RTK Query  |
| MapLibre GL JS                          | 5.24.2          | Interactive map                  |
| Terra Draw / MapLibre adapter           | 1.40.0 / 1.5.0  | Geometry drawing and editing     |
| React Hook Form / `@hookform/resolvers` | 7.93.0 / 7.0.20 | Forms and Zod integration        |
| Zod                                     | 4.6.7           | Form, env, and camera validation |
| Lucide React                            | 1.92.0          | Icons                            |
| `@fontsource-variable/manrope`          | 5.3.2           | Local Manrope font               |
| Vitest / React Testing Library          | 5.1.2 / 16.3.3  | Automated tests                  |
| ESLint                                  | 10.17.0         | Static code analysis             |

All versions in `package.json` are pinned exactly (no `^` or `~`); `package-lock.json` is used.

## Environment Requirements

- Windows 11 with WSL2 (Ubuntu 24.04 LTS);
- Node.js 24 LTS and npm inside WSL2;
- a running Backend at `http://localhost:3000` (PostgreSQL via Docker Compose);
- a free port `5173` (Vite is configured with `strictPort: true`);
- internet access for OpenStreetMap Standard Tiles (`https://tile.openstreetmap.org/{z}/{x}/{y}.png`) and for the initial npm dependency installation.

## 1. Installing Node.js in WSL2

If Node.js is not installed in WSL2 yet:

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
source ~/.nvm/nvm.sh
nvm install 24
node -v   # v24.x
npm -v
```

## 2. Installing Dependencies

```bash
cd /mnt/c/IT/VIBE/cityink-frontend
npm install
```

## 3. Creating `.env`

```bash
cp .env.example .env
```

Contents of `.env`:

```env
VITE_API_URL=http://localhost:3000
```

- `VITE_API_URL` — Backend address. Do not change it unless necessary: the Backend allows CORS only for `http://localhost:5173`.
- The map style is built into the frontend (`src/shared/config/map-style.ts`) and uses OpenStreetMap Standard Tiles with a minimal raster MapLibre style.
- `.env` is added to `.gitignore`; only `.env.example` is stored in the repository.

## 4. Starting the Backend

The Backend must be running before using the Frontend.

```bash
cd /mnt/c/IT/VIBE/cityink-backend
docker compose up -d          # PostgreSQL 17 on 127.0.0.1:5433
npm run dev                   # http://localhost:3000
```

Check: `curl http://localhost:3000/health` → `{"status":"ok","database":"ok"}`.

## 5. Starting the Frontend

```bash
cd /mnt/c/IT/VIBE/cityink-frontend
npm run dev
```

Vite will start the application at `http://localhost:5173` (the port is fixed; if the port is busy, startup fails instead of switching to another port).

## 6. Opening the Application

Open `http://localhost:5173` in a browser:

- `/` — WelcomePage;
- `/login` — sign in;
- `/register` — sign up;
- `/map` — map editor (authorized users only).

## 7. Registering a Test User

1. On the home page, click **Get started** → `/register` opens.
2. Enter an email and password (8–128 characters), then confirm the password.
3. After successful registration, the Frontend automatically:
   - obtains a Better Auth session (HttpOnly cookie);
   - checks `GET /api/maps/me`;
   - on `404 MAP_NOT_FOUND`, creates a map via `POST /api/maps { "name": "My World Map" }`;
   - on `409 MAP_ALREADY_EXISTS`, retries `GET /api/maps/me`;
   - loads objects via `GET /api/maps/me/objects`;
   - navigates to `/map`.
4. If map creation fails, the session is preserved: `/map` shows an error and a **Try again** button (re-registration is not required).

## 8. Verifying Object Saving

1. Select a tool on the left panel (Point, Marker, Line, Polyline, Polygon, Rectangle, Angled rectangle, Circle, Ellipse).
2. Draw an object:
   - Point/Marker — click on the map;
   - Line/Polyline — click to place points, finish with `Enter` or a double click; for Polyline, closing on the first point creates a Polygon;
   - Polygon — click to place vertices, close on the first point;
   - Rectangle/Circle/Ellipse/Angled rectangle — drag/click according to Terra Draw.
3. After drawing finishes, the object is immediately displayed and `POST /api/maps/me/objects` is sent; the header indicator changes `Saving…` → `Saved`.
4. Switch to **Select**, select an object — the properties panel opens on the right:
   - for Point: Color, Size, Opacity;
   - for LineString/Polyline: Color, Line width, Opacity;
   - for Polygon/Rectangle/Circle/Ellipse/Angled rectangle: Outline color, Outline width, Opacity, Fill color, Fill opacity;
   - for Marker: a note about the standard icon (no non-functional settings).
5. Change color/width/opacity — the object updates immediately, and after ~1 second from the last change, a single `PATCH /api/maps/me/objects/:id` is sent; the status becomes `Saved`.
6. Drag an object or its vertices in Select mode — similarly, a single PATCH is sent after a 1000 ms pause.
7. Click **Delete object** → confirm in the dialog → after `204`, the object disappears from the map and the Backend.
8. Reload the page — objects are loaded from the Backend and displayed on the map.
9. Stop the Backend and modify an object — the status becomes `Processing` and a **Retry** button appears; start the Backend and click Retry.
10. Click **Sign out** (in the user menu or via a separate button) — local state and cache are cleared, and the app navigates to `/login`.

## 9. Verifying Map Position Restore

1. Move/zoom the map, and rotate it if desired (right mouse button / gesture).
2. Wait ~0.5 s after stopping (`moveend` + 350 ms debounce).
3. In DevTools → Application → Local Storage, a key `cityink:camera:v1:{userId}` will appear with the value `{ center, zoom, bearing, pitch }`.
4. Reload the page — the camera is restored from localStorage.
5. Sign in as another user — that user has their own camera record; the first user's settings are not deleted.

## 10. Verifying Theme Switching

1. Clear site data or open the app in a fresh tab. With the OS/browser set to light or dark, the app starts in that scheme without a light flash.
2. On `/map`, the theme toggle is in the top-right panel immediately after the `Saved` / `Saving…` save indicator and before the user email/avatar. On Welcome, Login, and Register it is in the top-right site header.
3. Click the toggle: the interface, floating panels, tooltips, dialogs, and the inline map preview switch between light and dark. The button icon shows System (`Monitor`), Light (`Sun`), or Dark (`Moon`), and its tooltip/accessible name describes the current mode and the next action.
4. In DevTools → Application → Local Storage, `cityink:theme:v1` stores `"light"` or `"dark"` after the first manual switch. If the key is missing, invalid, or `"system"`, the app follows `prefers-color-scheme` and reacts to OS changes while it is open.
5. Change the theme in one tab; another open tab follows through the `storage` event.
6. Verify keyboard access (`Tab`, `Enter`/`Space`), the focus ring, and the tooltip in both themes.

Limitation: the MapLibre basemap still uses light OpenStreetMap raster tiles in both themes. UI chrome and the inline SVG preview adapt, while user-drawn object colors are intentionally never inverted. A dark basemap can be added through a MapLibre style adapter without changing the theme provider.

## Scripts

```bash
npm run dev         # Vite dev server (http://localhost:5173)
npm run build       # tsc --noEmit && vite build
npm run preview     # preview the production build
npm run typecheck   # TypeScript strict check
npm run lint        # ESLint
npm test            # Vitest (single run)
npm run test:watch  # Vitest watch
```

## Architecture

```text
src/
├── app/
│   ├── providers/          ThemeProvider, StoreProvider, AppProviders
│   ├── router/             createBrowserRouter, GuestRoute, ProtectedRoute
│   ├── store/              store, hooks, ui-slice
│   └── styles/             reset, variables, themes, global, maplibre-theme
├── pages/                  welcome, login, register, map
├── widgets/
│   ├── map-editor/         MapLibre lifecycle, TerraDrawController, map, controls
│   ├── map-toolbar/        toolbar (10 modes)
│   ├── map-header/         floating header, save indicator, theme toggle, user controls
│   └── object-properties-panel/  properties panel and delete confirmation
├── features/
│   ├── auth/               RTK Query auth, forms, map bootstrap, logout
│   ├── drawing-tools/      editor-slice, tool descriptions, defaults
│   ├── map-camera/         types, Zod schema, localStorage
│   ├── map-objects/        synchronizer, GeoJSON adapter, sync-slice, SyncStatus
│   └── theme/              theme resolution, localStorage, provider, ThemeToggle
├── entities/
│   ├── user/               user/session types
│   ├── map/                MapDto, RTK Query map endpoints
│   └── map-object/         GeoJSON types, RTK Query object endpoints
└── shared/
    ├── api/                baseQuery, error normalization, baseApi
    ├── config/             env, map constants
    ├── lib/                cx
    └── ui/                 Button, Input, Tooltip, Dialog, Spinner, PageStatus
```

Key decisions:

- **Theme** — semantic CSS custom properties in `themes.css` switched by `html[data-theme]`; a pre-paint script in `index.html` resolves the stored preference (`cityink:theme:v1`: `system | light | dark`) or `prefers-color-scheme` before first paint; `ThemeProvider` tracks OS and cross-tab `storage` changes; components consume semantic tokens only, and user-generated map colors are never rethemed.
- **Server state** — RTK Query (`getSession`, `getMyMap`, `getMapObjects`, mutations). All requests are sent with `credentials: "include"`.
- **Live editor state** — Terra Draw store; Redux stores only `activeTool`, `selectedObjectId`, `isDrawing`, `drawingSettings`, sync statuses, and UI state. MapLibre and Terra Draw instances are not stored in Redux.
- **Unified bootstrap** (`bootstrapWorkspace`): session → map (create on 404, retry GET on 409) → objects; used after sign in/sign up and when opening `/map`.
- **Object synchronization** (`MapObjectsSynchronizer`):
  - creation — immediately after drawing finishes, with protection against duplicate POSTs;
  - changes — 1000 ms debounce, latest state only;
  - strictly sequential PATCH requests per object; changes made during a request are sent after it completes;
  - deletion cancels the pending PATCH and waits for active requests;
  - statuses `saved/saving/unsaved/error`, Retry without duplication, on 401 — state cleanup and redirect to `/login`, on 404 `OBJECT_NOT_FOUND` the object is removed locally;
  - the server ID is linked to the local Terra Draw ID via `FeatureIdMap`.
- **GeoJSON adapter** strips service fields from properties (Terra Draw/adapter), preserves `mode` and `marker`, normalizes coordinates to 2D, closes Polygon rings, and skips `Multi*` geometries (Terra Draw does not support them) with a warning in the header.
- **Code splitting:** `MapPage` is loaded lazily, so MapLibre/Terra Draw are not included in the initial Welcome/Login bundle.

## Testing

```bash
npm test
```

89 tests across 19 files are covered:

- **theme:** preference storage and validation, pre-paint bootstrap key alignment, system detection, explicit override persistence, OS and cross-tab `storage` events, storage failures, toggle labels and theme switching, header placement after the save indicator;
- **auth:** successful sign in/sign up, wrong password, form validation, duplicate email, session check, route guards (`/map` without a session → `/login`, authorized user on `/login` → `/map`), sign out with state cleanup and redirect, sign out error;
- **map bootstrap:** an existing map is not recreated, creation on 404, retry GET on 409, creation error without loading objects, missing session, Backend/Better Auth error normalization;
- **MapPage:** loading an existing map with objects, creating a missing map, Retry state on error;
- **objects/synchronization:** GeoJSON/properties normalization, stripping service fields, ID mapping, single POST, 1000 ms debounce, sequential PATCH requests, changes during a request, create/update/delete errors, Retry, 401/404, deletion during creation;
- **camera:** saving/restoring per user, corrupted data, invalid zoom;
- **MapEditor integration (with Terra Draw mocks):** restoring objects with server IDs and modes, skipping Multi\*, changing properties of a loaded object with PATCH by server ID, creating an object and subsequent PATCH by the ID received from the Backend;
- **properties panel:** field sets for Point/Polygon/Marker, style changes, delete confirmation/cancellation.

Limitation: real MapLibre WebGL rendering and Terra Draw interaction are not emulated in a browser in jsdom; they are verified manually using the scenarios above.

## Known MVP Limitations

- **Dark basemap:** the MapLibre map still renders light OpenStreetMap raster tiles in dark mode; only the surrounding UI, map controls, attribution control, and landing preview are themed. User-drawn object colors are not inverted.
- **Text** mode is not implemented: Terra Draw 1.40.0 has no built-in text mode; a custom mode was not added.
- `freehand-linestring` is not enabled due to the MVP scope decision.
- `MultiPoint`, `MultiLineString`, and `MultiPolygon` from the Backend are not loaded into Terra Draw (the library supports only simple geometries); the Frontend shows a warning `N unsupported hidden`, and the data on the Backend is not modified. Only Point/LineString/Polygon are created via Frontend tools (including Rectangle/Circle/Ellipse/Angled Rectangle as Polygon).
- The order of keys in `properties` after reading from PostgreSQL JSONB may differ; comparison in the synchronizer does not depend on key order.
- Better Auth's rate limit is stored in Backend memory and resets on restart.
- Local development uses HTTP; production will require HTTPS, `NODE_ENV=production` on the Backend (Secure cookies), correct `BETTER_AUTH_URL`/`FRONTEND_URL`, and an API address for the Frontend build.

## Troubleshooting

- **Backend is not running / network error:** session check and bootstrap pages will show a message with a Try again button; check `http://localhost:3000/health`.
- **CORS / cookies do not work:** the Frontend must be opened at exactly `http://localhost:5173` (the `FRONTEND_URL` value in the Backend `.env`). If you change the port, update `FRONTEND_URL` on the Backend and restart it.
- **Port 5173 is busy:** Vite exits with an error due to `strictPort: true`; free the port.
- **Map does not load:** check internet access; OpenStreetMap Standard Tiles require access to `tile.openstreetmap.org`.
- **No network in WSL2 (VPN/firewall):** `npm install` and tile loading may not work; disable the VPN or configure the WSL2 network.
- **Old empty folder `C:\IT\VIBE\cityink`:** after moving the Backend to `cityink-backend`, it can be deleted after restarting the editor/agent that was holding the directory.
