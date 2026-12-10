import { useEffect, useRef } from "react";
import {
  Hand,
  MousePointer2,
  X,
  Camera,
  SlidersHorizontal,
  Mountain,
  Building2,
  Eye,
  ChevronRight,
  MoveHorizontal,
  Pointer,
  ScanLine,
  Maximize,
  ShieldCheck,
} from "lucide-react";
import type { Settings, Mode } from "../types";
export function SettingsPanel({
  settings,
  onChange,
  onClose,
}: {
  settings: Settings;
  onChange: (s: Settings) => void;
  onClose: () => void;
}) {
  const toggle = (key: "preview" | "terrain" | "buildings" | "markers") =>
    onChange({ ...settings, [key]: !settings[key] });
  return (
    <section className="panel settings-panel" aria-label="Explorer settings">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">MAKE IT YOURS</span>
          <h2>Explorer settings</h2>
        </div>
        <button
          className="icon-button"
          aria-label="Close settings"
          onClick={onClose}
        >
          <X size={19} />
        </button>
      </div>
      <label className="slider-label">
        <span>
          <SlidersHorizontal size={16} />
          Gesture sensitivity
        </span>
        <b>{settings.sensitivity.toFixed(1)}×</b>
        <input
          aria-label="Gesture sensitivity"
          type="range"
          min="0.5"
          max="2"
          step="0.1"
          value={settings.sensitivity}
          onChange={(e) =>
            onChange({ ...settings, sensitivity: Number(e.target.value) })
          }
        />
      </label>
      <p className="muted">Lower sensitivity gives you finer control.</p>
      {(
        [
          ["preview", Camera, "Camera preview"],
          ["markers", Eye, "Location markers"],
          ["terrain", Mountain, "World terrain"],
          ["buildings", Building2, "3D buildings"],
        ] as const
      ).map(([key, Icon, label]) => (
        <button
          className="setting-row"
          key={key}
          onClick={() => toggle(key)}
          role="switch"
          disabled={
            (key === "terrain" || key === "buildings") &&
            !import.meta.env.VITE_CESIUM_ION_TOKEN
          }
          aria-checked={settings[key]}
        >
          <span>
            <Icon size={17} />
            {label}
          </span>
          <i className={`toggle ${settings[key] ? "on" : ""}`} />
        </button>
      ))}
      {!import.meta.env.VITE_CESIUM_ION_TOKEN && (
        <div className="terrain-help">
          <strong>Explore in 3D</strong>
          <p>
            Terrain and buildings require a Cesium ion access token. Add it to
            your local configuration and restart the app.
          </p>
          <a href="https://ion.cesium.com/" target="_blank" rel="noreferrer">
            Get a Cesium ion token ↗
          </a>
          <small>
            Set VITE_CESIUM_ION_TOKEN in .env.local. See the README for setup.
          </small>
        </div>
      )}
      <label className="quality">
        Rendering quality
        <select
          value={settings.quality}
          onChange={(e) =>
            onChange({
              ...settings,
              quality: e.target.value as Settings["quality"],
            })
          }
        >
          <option value="balanced">Balanced · recommended</option>
          <option value="high">High resolution</option>
        </select>
      </label>
      <div className="privacy-note">
        <ShieldCheck size={18} />
        <span>
          Your camera stays yours. Hand tracking runs locally. Video is never
          uploaded or recorded.
        </span>
      </div>
    </section>
  );
}
export function Tutorial({
  onClose,
  onEnable,
  first,
}: {
  onClose: () => void;
  onEnable: () => void;
  first: boolean;
}) {
  const dialog = useRef<HTMLElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const node = dialog.current;
    const buttons = node?.querySelectorAll<HTMLButtonElement>("button");
    buttons?.[0]?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && buttons?.length) {
        const first = buttons[0],
          last = buttons[buttons.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    node?.addEventListener("keydown", key);
    return () => {
      node?.removeEventListener("keydown", key);
      previous?.focus();
    };
  }, []);
  return (
    <div className="modal-backdrop">
      <section
        ref={dialog}
        className="tutorial panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tutorial-title"
      >
        <button
          className="icon-button modal-close"
          aria-label="Close tutorial"
          onClick={onClose}
        >
          <X size={20} />
        </button>
        <div className="tutorial-symbol">
          <Hand size={34} strokeWidth={1.2} />
        </div>
        <span className="eyebrow">A WORLD WITHIN REACH</span>
        <h1 id="tutorial-title">
          The world moves
          <br />
          with you.
        </h1>
        <p>
          Meet a new way to explore. A few simple gestures put the whole planet
          in your hands.
        </p>
        <div className="tutorial-grid">
          {[
            [Hand, "Open palm", "Hold steady to activate"],
            [Pointer, "Pinch & move", "Grab and rotate the globe"],
            [Maximize, "Two hands apart", "Get a little closer"],
            [ScanLine, "Point & hold", "Drop a pin after one second"],
          ].map(([Icon, title, description]) => {
            const I = Icon as typeof Hand;
            return (
              <div key={String(title)}>
                <I size={23} />
                <b>{String(title)}</b>
                <small>{String(description)}</small>
              </div>
            );
          })}
        </div>
        <div className="permission-copy">
          <Camera size={18} />
          <span>
            Enabling gestures asks for camera permission. Processing happens on
            your device; no video leaves your browser.
          </span>
        </div>
        <button className="primary-button" onClick={onEnable}>
          <Hand size={17} /> Enable gesture controls <ChevronRight size={17} />
        </button>
        <button className="text-button" onClick={onClose}>
          <MousePointer2 size={15} />
          {first ? "Explore with mouse first" : "Continue exploring"}
        </button>
        <div className="tutorial-footer">
          <MoveHorizontal size={13} /> Mouse, touch, and keyboard controls are
          always a click away.
        </div>
      </section>
    </div>
  );
}
export function ModePicker({
  mode,
  onChange,
}: {
  mode: Mode;
  onChange: (m: Mode) => void;
}) {
  return (
    <div className="mode-picker" aria-label="Navigation mode">
      {(["mouse", "gesture", "hybrid"] as Mode[]).map((m) => (
        <button
          key={m}
          className={mode === m ? "selected" : ""}
          onClick={() => onChange(m)}
        >
          {m === "mouse" ? (
            <MousePointer2 size={14} />
          ) : m === "gesture" ? (
            <Hand size={14} />
          ) : (
            <SlidersHorizontal size={14} />
          )}
          <span>{m[0].toUpperCase() + m.slice(1)}</span>
        </button>
      ))}
    </div>
  );
}
