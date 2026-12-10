import { useCallback, useEffect, useRef, useState } from "react";
import {
  Globe2,
  Settings2,
  Hand,
  ArrowUpRight,
  Plus,
  Minus,
  RotateCcw,
  Layers,
  Mountain,
  MapPin,
  Compass,
  Bookmark,
  ChevronRight,
  X,
  Move,
  LocateFixed,
  HelpCircle,
  Navigation,
  Heart,
  Trash2,
} from "lucide-react";
import { GlobeViewer } from "./components/GlobeViewer";
import { GestureCard, DestinationStrip } from "./components/Exploration";
import { SearchBar } from "./components/SearchBar";
import { ModePicker, SettingsPanel, Tutorial } from "./components/Panels";
import { useHandTracking } from "./hooks/useHandTracking";
import { CameraController } from "./engine/camera";
import { destinations } from "./services/places";
import { coordinate } from "./utils/math";
import type { Mode, Motion, Place, Settings } from "./types";
const initial: Settings = {
  sensitivity: 1,
  preview: true,
  quality: "balanced",
  terrain: Boolean(import.meta.env.VITE_CESIUM_ION_TOKEN),
  buildings: Boolean(import.meta.env.VITE_CESIUM_ION_TOKEN),
  markers: true,
};
function readSaved(): Place[] {
  try {
    const v = JSON.parse(localStorage.getItem("gt-favorites") || "[]");
    return Array.isArray(v)
      ? v.filter(
          (p: Place) =>
            typeof p.id === "string" &&
            typeof p.name === "string" &&
            Number.isFinite(p.lat) &&
            Number.isFinite(p.lon) &&
            Math.abs(p.lat) <= 90 &&
            Math.abs(p.lon) <= 180,
        )
      : [];
  } catch {
    return [];
  }
}
function isNew() {
  try {
    return !localStorage.getItem("gt-onboarded");
  } catch {
    return false;
  }
}
export default function App() {
  const [mode, setMode] = useState<Mode>("mouse"),
    [settings, setSettings] = useState(initial),
    [place, setPlace] = useState(destinations[7]),
    [height, setHeight] = useState(22000000),
    [settingsOpen, setSettingsOpen] = useState(false),
    [tutorial, setTutorial] = useState(false),
    [first, setFirst] = useState(isNew),
    [saved, setSaved] = useState(readSaved),
    [savedOpen, setSavedOpen] = useState(false),
    [flat, setFlat] = useState(false),
    [satellite, setSatellite] = useState(true),
    [notice, setNotice] = useState(""),
    [ready, setReady] = useState(false),
    [expanded, setExpanded] = useState(true);
  const controller = useRef<CameraController | null>(null);
  const modePending = useRef<Mode>("gesture");
  const pointerActive = useRef(false);
  const mousePauseUntil = useRef(0);
  const notify = useCallback((text: string) => setNotice(text), []);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 6500);
    return () => clearTimeout(t);
  }, [notice]);
  const updateSettings = (next: Settings) => {
    if (
      !import.meta.env.VITE_CESIUM_ION_TOKEN &&
      (next.terrain || next.buildings)
    ) {
      notify(
        "3D terrain and buildings need a Cesium ion access token. See Explorer settings for setup.",
      );
      next = { ...next, terrain: false, buildings: false };
    }
    setSettings(next);
  };
  const select = useCallback((p: Place) => {
    setPlace(p);
    controller.current?.fly(p);
  }, []);
  const handleMotion = useCallback((m: Motion) => {
    const c = controller.current;
    if (!c) return;
    if (m.dx || m.dy || m.zoom || m.swipe) c.motion(m);
    if (m.point) {
      const canvas = c.viewer.scene.canvas;
      const p = c.pick(
        m.point.x * canvas.clientWidth,
        m.point.y * canvas.clientHeight,
      );
      if (p) setPlace(p);
    }
  }, []);
  const tracking = useHandTracking(
    mode !== "mouse",
    settings.sensitivity,
    handleMotion,
    useCallback(() => setMode("mouse"), []),
    () =>
      mode === "hybrid" &&
      (pointerActive.current || performance.now() < mousePauseUntil.current),
  );
  const onReady = useCallback((c: CameraController | null) => {
    controller.current = c;
    setReady(!!c);
  }, []);
  useEffect(() => {
    const down = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest(".globe-canvas")) {
        pointerActive.current = true;
        mousePauseUntil.current = performance.now() + 800;
      }
    };
    const up = () => {
      if (pointerActive.current) {
        pointerActive.current = false;
        mousePauseUntil.current = performance.now() + 800;
      }
    };
    const wheel = (e: WheelEvent) => {
      if ((e.target as HTMLElement).closest(".globe-canvas"))
        mousePauseUntil.current = performance.now() + 800;
    };
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    window.addEventListener("blur", up);
    window.addEventListener("wheel", wheel, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("blur", up);
      window.removeEventListener("wheel", wheel);
    };
  }, []);
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSettingsOpen(false);
        setSavedOpen(false);
      }
      if (
        (e.target as HTMLElement).matches("input,select,textarea") ||
        tutorial ||
        settingsOpen
      )
        return;
      const c = controller.current;
      if (!c) return;
      const delta = 0.025;
      if (
        [
          "ArrowLeft",
          "ArrowRight",
          "ArrowUp",
          "ArrowDown",
          "+",
          "=",
          "-",
          "Home",
        ].includes(e.key)
      )
        e.preventDefault();
      if (e.key === "ArrowLeft") c.motion({ dx: -delta, dy: 0, zoom: 0 });
      if (e.key === "ArrowRight") c.motion({ dx: delta, dy: 0, zoom: 0 });
      if (e.key === "ArrowUp") c.motion({ dx: 0, dy: delta, zoom: 0 });
      if (e.key === "ArrowDown") c.motion({ dx: 0, dy: -delta, zoom: 0 });
      if (e.key === "+" || e.key === "=") c.zoom(1);
      if (e.key === "-") c.zoom(-1);
      if (e.key === "Home") select(destinations[7]);
      if (e.key === "Escape") {
        setSettingsOpen(false);
        setSavedOpen(false);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [select, tutorial, settingsOpen]);
  const changeMode = (m: Mode) => {
    if (m === "mouse") {
      setMode(m);
      return;
    }
    if (mode === "mouse") {
      modePending.current = m;
      setTutorial(true);
    } else setMode(m);
  };
  const dismissTutorial = () => {
    setTutorial(false);
    setFirst(false);
    try {
      localStorage.setItem("gt-onboarded", "1");
    } catch {
      /* storage optional */
    }
  };
  const enable = () => {
    dismissTutorial();
    setMode(modePending.current);
  };
  const favorite = saved.some((p) => p.id === place.id);
  const save = () => {
    const next = favorite
      ? saved.filter((p) => p.id !== place.id)
      : [...saved, place];
    setSaved(next);
    try {
      localStorage.setItem("gt-favorites", JSON.stringify(next));
    } catch {
      notify(
        "Browser storage is unavailable. Saved places will last for this session.",
      );
    }
  };
  return (
    <main className={`app ${place.id !== "earth" ? "has-selection" : ""}`}>
      <div className="space-grain" />
      <GlobeViewer
        onReady={onReady}
        onPick={setPlace}
        onHeight={setHeight}
        onNotice={notify}
        place={place}
        settings={settings}
        mode={mode}
        flat={flat}
        satellite={satellite}
      />
      <div className="vignette" />
      <header className="topbar">
        <a className="brand" href="/" aria-label="Globe Trotter home">
          <span className="brand-icon">
            <Globe2 size={26} strokeWidth={1.25} />
          </span>
          <span>
            globe<span className="brand-light">trotter</span>
            <small>THE EXPLORER IN YOU.</small>
          </span>
        </a>
        <SearchBar onSelect={select} />
        <div className="top-actions">
          <span className={`tracking-pill ${mode !== "mouse" ? "live" : ""}`}>
            <i />
            {mode === "mouse"
              ? "EXPLORER ONLINE"
              : tracking.armed
                ? "GESTURES ACTIVE"
                : "TRACKING HANDS"}
          </span>
          <button
            className={`icon-button ${savedOpen ? "active" : ""}`}
            title="Saved places"
            aria-label="Saved places"
            onClick={() => {
              setSavedOpen(!savedOpen);
              setSettingsOpen(false);
            }}
          >
            <Bookmark size={19} />
            {saved.length > 0 && <i className="notification-dot" />}
          </button>
          <button
            className={`icon-button ${settingsOpen ? "active" : ""}`}
            aria-label="Open settings"
            onClick={() => {
              setSettingsOpen(!settingsOpen);
              setSavedOpen(false);
            }}
          >
            <Settings2 size={20} />
          </button>
          <div className="avatar">GT</div>
        </div>
      </header>
      {place.id === "earth" && (
        <section className="editorial">
          <div className="eyebrow">
            <span className="tiny-line" />
            GO A LITTLE FURTHER
          </div>
          <h1>
            A world
            <br />
            within reach<span>.</span>
          </h1>
          <p>
            Follow your curiosity.
            <br />
            The whole planet is your playground.
          </p>
          <button
            className="editorial-link"
            onClick={() => {
              modePending.current = "gesture";
              setTutorial(true);
            }}
          >
            Explore with your hands <ArrowUpRight size={16} />
          </button>
          <div className="editorial-coordinate">
            23.4366° N &nbsp; / &nbsp; 0.0000° E <span>EARTH, SOL SYSTEM</span>
          </div>
        </section>
      )}
      <div className="globe-label">
        <span className="live-dot" /> LIVE EXPLORATION{" "}
        <span className="label-divider">/</span> {flat ? "2D MAP" : "3D EARTH"}
      </div>
      <nav className="floating-toolbar" aria-label="Globe controls">
        <button
          title="Zoom in (+)"
          aria-label="Zoom in"
          disabled={!ready}
          onClick={() => controller.current?.zoom(1)}
        >
          <Plus size={20} />
        </button>
        <button
          title="Zoom out (-)"
          aria-label="Zoom out"
          disabled={!ready}
          onClick={() => controller.current?.zoom(-1)}
        >
          <Minus size={20} />
        </button>
        <span />
        <button
          title="Reset view (Home)"
          aria-label="Reset globe"
          onClick={() => select(destinations[7])}
        >
          <RotateCcw size={18} />
        </button>
        <button
          title="Toggle flat map"
          aria-label="Toggle flat map"
          aria-pressed={flat}
          className={flat ? "active" : ""}
          onClick={() => setFlat(!flat)}
        >
          <Globe2 size={19} />
        </button>
        <span />
        <button
          title={
            import.meta.env.VITE_CESIUM_ION_TOKEN
              ? "Toggle terrain"
              : "Terrain setup"
          }
          aria-label="Toggle terrain"
          aria-pressed={settings.terrain}
          className={settings.terrain ? "active" : ""}
          onClick={() => {
            if (!import.meta.env.VITE_CESIUM_ION_TOKEN) {
              setSettingsOpen(true);
              setSavedOpen(false);
            } else updateSettings({ ...settings, terrain: !settings.terrain });
          }}
        >
          <Mountain size={20} />
        </button>
        <button
          title="Toggle location markers"
          aria-label="Toggle location markers"
          aria-pressed={settings.markers}
          className={settings.markers ? "active" : ""}
          onClick={() =>
            setSettings({ ...settings, markers: !settings.markers })
          }
        >
          <MapPin size={19} />
        </button>
      </nav>
      <div className="right-compass">
        <button
          aria-label="Face north"
          title="Face north"
          onClick={() => {
            const c = controller.current?.viewer.camera;
            if (c)
              c.flyTo({
                destination: c.position.clone(),
                orientation: { heading: 0, pitch: c.pitch, roll: 0 },
                duration: 0.7,
              });
          }}
        >
          <span>N</span>
          <Navigation size={23} strokeWidth={1.2} />
        </button>
        <span className="compass-line" />
      </div>
      <GestureCard
        mode={mode}
        tracking={tracking}
        preview={settings.preview}
        onEnable={() => {
          modePending.current = "gesture";
          setTutorial(true);
        }}
        onStop={() => setMode("mouse")}
      />
      {place.id === "earth" && (
        <DestinationStrip selectedId={place.id} onSelect={select} />
      )}
      <div className="map-style">
        <button
          className={satellite ? "selected" : ""}
          onClick={() => setSatellite(true)}
        >
          <Layers size={13} />
          Satellite
        </button>
        <button
          className={!satellite ? "selected" : ""}
          onClick={() => setSatellite(false)}
        >
          Atlas
        </button>
      </div>
      <footer className="bottom-bar">
        <div className="location-info">
          <div className="location-symbol">
            <LocateFixed size={19} />
          </div>
          <div>
            <div className="location-heading">
              <b>{place.name}</b>
              <span>{place.country}</span>
            </div>
            <div className="location-coordinates">
              {coordinate(place.lat)}
              <span>•</span>
              {coordinate(place.lon, false)}
              <span>•</span>
              {(height / 1000).toLocaleString("en-US", {
                maximumFractionDigits: 0,
              })}{" "}
              KM ALT
            </div>
          </div>
          {place.id !== "earth" && (
            <button
              className={`icon-button ${favorite ? "active" : ""}`}
              aria-label={favorite ? "Remove saved place" : "Save place"}
              onClick={save}
            >
              <Bookmark size={17} fill={favorite ? "currentColor" : "none"} />
            </button>
          )}
        </div>
        <div className="bottom-controls">
          <span className="mouse-help">
            <Move size={13} />
            Drag to explore <span>·</span> Scroll to zoom
          </span>
          <ModePicker mode={mode} onChange={changeMode} />
          <button
            className="icon-button help-button"
            aria-label="Gesture tutorial"
            onClick={() => setTutorial(true)}
          >
            <HelpCircle size={18} />
          </button>
        </div>
      </footer>
      {place.id !== "earth" && (
        <section className="selected-place panel">
          <div className="eyebrow">
            {place.kind}
            <button
              aria-label="Close location information"
              onClick={() => setPlace(destinations[7])}
            >
              <X size={14} />
            </button>
          </div>
          <h2>{place.name}</h2>
          <span className="place-country">
            <MapPin size={12} />
            {place.country}
          </span>
          {place.description && expanded && <p>{place.description}</p>}
          <div className="place-buttons">
            <button onClick={save}>
              <Heart size={14} fill={favorite ? "currentColor" : "none"} />
              {favorite ? "Saved" : "Save place"}
            </button>
            <button
              aria-label="Fly to selected location"
              onClick={() => select(place)}
            >
              <Navigation size={14} />
              Fly to
            </button>
            {place.description && (
              <button
                aria-label="Toggle place description"
                onClick={() => setExpanded(!expanded)}
              >
                <ChevronRight size={15} className={expanded ? "rotated" : ""} />
              </button>
            )}
          </div>
        </section>
      )}
      {settingsOpen && (
        <SettingsPanel
          settings={settings}
          onChange={updateSettings}
          onClose={() => setSettingsOpen(false)}
        />
      )}
      {savedOpen && (
        <section className="panel saved-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">YOUR PERSONAL ATLAS</span>
              <h2>
                Saved places <small>{saved.length}</small>
              </h2>
            </div>
            <button
              className="icon-button"
              aria-label="Close saved places"
              onClick={() => setSavedOpen(false)}
            >
              <X size={18} />
            </button>
          </div>
          {saved.length ? (
            saved.map((p) => (
              <div className="saved-row" key={p.id}>
                <button
                  onClick={() => {
                    select(p);
                    setSavedOpen(false);
                  }}
                >
                  <MapPin size={16} />
                  <span>
                    {p.name}
                    <small>{p.country}</small>
                  </span>
                </button>
                <button
                  aria-label={`Remove ${p.name}`}
                  onClick={() => {
                    const next = saved.filter((s) => s.id !== p.id);
                    setSaved(next);
                    try {
                      localStorage.setItem(
                        "gt-favorites",
                        JSON.stringify(next),
                      );
                    } catch {
                      notify("Could not persist your saved places.");
                    }
                  }}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))
          ) : (
            <div className="saved-empty">
              <Bookmark size={28} />
              <h3>A world of possibilities.</h3>
              <p>Choose a place and tap the bookmark to keep it close.</p>
            </div>
          )}
        </section>
      )}
      {first && !tutorial && (
        <div className="welcome-toast">
          <span className="welcome-symbol">
            <Compass size={22} />
          </span>
          <div>
            <b>Welcome, fellow explorer.</b>
            <p>Drag to roam. Scroll to get closer. Or try your hands.</p>
          </div>
          <button onClick={() => setTutorial(true)}>
            Quick tour <ChevronRight size={14} />
          </button>
          <button
            className="icon-button"
            aria-label="Dismiss welcome"
            onClick={dismissTutorial}
          >
            <X size={15} />
          </button>
        </div>
      )}
      {(notice || tracking.error) && (
        <div className="notice" role="status">
          <span>{notice || tracking.error}</span>
          <button
            aria-label="Dismiss notification"
            onClick={() => {
              setNotice("");
              tracking.clearError();
            }}
          >
            <X size={15} />
          </button>
        </div>
      )}
      {tutorial && (
        <Tutorial first={first} onClose={dismissTutorial} onEnable={enable} />
      )}
      <div className="screen-reader-status" aria-live="polite">
        {place.name}. {mode} navigation. {tracking.status}
      </div>
    </main>
  );
}
