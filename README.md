# Globe Trotter

**A world within reach.** A cinematic, gesture-controlled 3D Earth explorer built with React, TypeScript, CesiumJS, and MediaPipe. Explore with a mouse, keyboard, touch, or locally processed hand movements.

## Getting started

1. Install **Node.js 22.12+** (Node 24 LTS recommended).
2. Open a terminal in this folder.
3. Run `npm install`.
4. Optionally copy `.env.example` to `.env.local` and configure providers.
5. Run `npm run dev` and open the localhost URL printed by Vite.

No token is required for the core explorer. The bundled Cesium Natural Earth atlas works even if imagery services are unavailable. Satellite mode uses Esri World Imagery; switch to **Atlas** if its tiles cannot load. Internet access is required to initially download the hand-tracking model and search for places.

## Features

- Real Cesium 3D Earth, satellite / atlas imagery, zoom, reset, north alignment, and 2D map morphing.
- Smooth destination flights, globe click selection, latitude/longitude, live camera altitude, and a selected-location marker.
- Photon place search with a 650 ms debounce, at least 1.1 seconds between requests, request cancellation, keyboard selection, and featured-place fallback.
- Favorites stored in your browser, with add/remove and fly-to controls.
- Mouse, gesture, and hybrid modes; camera starts only after explicit consent.
- MediaPipe one/two-hand detection, activation dwell, pinch hysteresis, movement smoothing, dead zones, swipe cooldown, and point-to-select dwell.
- Sensitivity, webcam preview, markers, rendering quality, optional terrain, and OSM buildings.
- Responsive design, onboarding, focus-managed gesture dialog, loading/error UI, and reduced-motion CSS.

## Controls

| Input                       | Action                            |
| --------------------------- | --------------------------------- |
| Left drag / one-finger drag | Rotate / pan with Cesium          |
| Wheel / touch pinch         | Zoom                              |
| Ctrl + drag / middle drag   | Tilt with Cesium                  |
| Arrow keys                  | Rotate the camera                 |
| `+` / `-`                   | Zoom                              |
| `Home`                      | Return to planet overview         |
| `Cmd/Ctrl + K`              | Focus search                      |
| Up / down / Enter           | Choose a search result            |
| `Escape`                    | Close panels, search, or tutorial |
| Click globe                 | Drop a coordinate pin             |

### Gesture reference

First select Gesture or Hybrid and approve **Enable gesture controls**. Browser camera permission is requested only then. Place your hand clearly in the frame, roughly an arm’s length away.

| Gesture                                   | Behavior                                                           |
| ----------------------------------------- | ------------------------------------------------------------------ |
| Open palm, held steady for about 180 ms   | Arm interaction for six seconds; presenting the palm refreshes it  |
| Thumb/index pinch, then move              | Grab and rotate; modest changes in pinch distance also adjust zoom |
| Two hands apart / together                | Zoom in / out; takes priority over one-hand input                  |
| Index pointing, held still for one second | Select a location at the mirrored fingertip screen position        |
| Quick open-palm sideways movement         | Small horizontal camera step; 1.1 second cooldown                  |
| Fist                                      | Disarm interaction                                                 |
| Hand leaves the frame                     | Stop motion and disarm; camera position stays put                  |

**Mouse mode** releases all camera tracks. **Gesture mode** disables Cesium pointer navigation. **Hybrid mode** accepts both; gesture tracking disarms while you drag or scroll on the globe and briefly afterward. Present an open palm to re-arm it. Lower sensitivity if motion feels too strong. Camera inference runs at up to about 15 FPS at 640×480, separately from Cesium’s render loop, and pauses while the tab is hidden. The CPU delegate favors compatibility; inference remains synchronous and may briefly affect rendering on slower devices.

## Configuration

```dotenv
VITE_CESIUM_ION_TOKEN=
VITE_GEOCODING_URL=
```

### Cesium ion

Create an account at [Cesium ion](https://ion.cesium.com/), create a browser access token with access to Cesium World Terrain and Cesium OSM Buildings, and restrict its allowed URLs to your development and production origins. Put it in `.env.local`, restart Vite, and enable the layers in settings. Account permissions, quotas, and provider terms apply. A missing or rejected token displays a notice and preserves the basic globe.

`VITE_*` values are public browser configuration embedded at build time. Use a restricted **public browser token**, never a private server credential. `.env.local` is ignored by Git. Do not commit secrets.

### Geocoding

The default is [Photon](https://photon.komoot.io/), an OpenStreetMap-based geocoder. `VITE_GEOCODING_URL` can point to a compatible `/api/` endpoint (including your own Photon deployment). It must accept `q` and `limit`, return GeoJSON features with `[longitude, latitude]` coordinates, and allow browser CORS. Respect the service’s terms and capacity; use your own provider for larger deployments. Public Nominatim autocomplete is deliberately not used.

Search failures display an explanation and matching featured locations rather than fabricated results. Queries shorter than two characters show featured places.

## Architecture

```text
src/
  App.tsx                       Application state and layout composition
  components/
    GlobeViewer.tsx             Cesium lifecycle, imagery, terrain, buildings
    SearchBar.tsx               Search and keyboard interaction
    Exploration.tsx             Gesture status/preview and destination strip
    Panels.tsx                  Settings, mode selector, gesture onboarding
  engine/
    camera.ts                   Cesium camera adapter and coordinate picking
    gestures.ts                 Pure landmark classification and motion state
  hooks/useHandTracking.ts      Camera permission, inference, resource cleanup
  services/places.ts            Curated places, geocoding, response validation
  utils/math.ts                 Smoothing, debounce, coordinate formatting
  test/                         Unit and UI/lifecycle tests
  styles.css                    Responsive visual system and animations
```

React 19, TypeScript 5, Vite 6, Tailwind CSS 4, Lucide, CesiumJS, and `@mediapipe/tasks-vision`. Cesium workers, widgets, and Natural Earth textures are copied into `/cesium` by the Vite static-copy plugin. The MediaPipe JavaScript is loaded only when gesture mode is enabled. Cesium uses on-demand rendering; balanced mode caps pixel ratio to 1.25.

## Development commands

```sh
npm run dev       # Local development
npm run build     # TypeScript checking + production build
npm test          # Gesture, math, geocoder, UI, and camera cleanup tests
npm run preview   # Serve production output
```

Browser smoke tests are described in `e2e/explorer.spec.ts`. Run `npx playwright install chromium`, then `npm run test:e2e`. The browser tests build and serve the production output on port 4173.

## Privacy, providers, and attribution

- Webcam video is processed on the device. No upload, recording, or video storage is implemented.
- Leaving gesture/hybrid mode or unmounting the app stops all camera tracks and closes the model. Permission denial falls back to mouse controls.
- jsDelivr receives a request for MediaPipe WASM; Google Cloud Storage serves the model. They do not receive webcam frames.
- Photon receives search text and the requester’s network metadata. Esri receives satellite tile coordinates. Cesium ion receives terrain/building requests only when configured and enabled.
- Cesium Natural Earth imagery ships with the app. Keep the displayed Cesium/imagery credits visible. Esri World Imagery credits are shown by Cesium. OSM buildings and Photon use OpenStreetMap data and applicable attribution.
- Google Fonts serves typography and Unsplash serves destination photography; these providers receive normal image/font requests. The globe and buttons remain usable if those requests fail. For fully self-hosted delivery, replace these URLs with appropriately licensed local assets.

Vercel provides HTTPS, required for webcam permission outside localhost. `vercel.json` preserves static assets and routes the application to `index.html`. This repository is deployment-ready; deployment and account configuration are separate actions.

## Troubleshooting

- **Black screen / WebGL error:** enable browser hardware acceleration, update graphics drivers, and use a recent Chrome, Edge, or Firefox. An actionable error panel appears if Cesium initialization fails.
- **Slow rendering:** choose Balanced quality, disable terrain and buildings, close GPU-heavy tabs, and use mouse mode when tracking is unnecessary. No hardware-specific FPS guarantee is made.
- **Satellite unavailable:** switch to Atlas. Satellite coverage and service access depend on Esri availability and terms.
- **Terrain / buildings unavailable:** check the ion token, allowed origins, asset access, quotas, and network. Globe mode still works without it.
- **Camera denied:** allow camera access in the browser’s site settings and select gesture mode again. Camera use requires localhost or HTTPS. Check whether another app is occupying the camera.
- **No hand detected:** improve lighting, bring your whole hand into frame, and begin with an open palm. Avoid backlighting and rapid motion.
- **Search unavailable:** check CORS, provider availability, and rate limits. Use the featured places or pick a location on the globe.
- **Stored favorites missing:** private browsing or blocked storage may make favorites temporary. They are stored per browser/origin, not synced.

## Known limitations

- Gesture thresholds are heuristic and need personal calibration; they are not a substitute for a controlled usability study. Actual webcam and target AMD laptop performance require hands-on validation.
- Without an ion token, terrain is an ellipsoid and buildings are unavailable. Atlas is low resolution; detailed close-up exploration uses satellite tiles.
- Pointing maps the mirrored camera image to the globe viewport; it is not eye tracking and does not interact with UI buttons.
- Selected-place details are curated for featured destinations; arbitrary points show coordinates rather than invented geographic facts.
- Location markers represent the current selection; saved places live in the favorites panel. No road routing, live navigation, or photorealistic city mesh is claimed.
- Cesium’s initial JavaScript payload is substantial. WASM/model downloads are deferred until gesture activation.

## Future enhancements

Worker-based inference, user-specific calibration, a self-hosted geocoder, custom imagery providers, richer geographic datasets, multi-marker collections, and optional great-circle measurements.
