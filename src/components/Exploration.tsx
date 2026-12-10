import { Hand, ArrowUpRight, CameraOff } from "lucide-react";
import type { Mode, Place } from "../types";
import type { useHandTracking } from "../hooks/useHandTracking";
import { destinations } from "../services/places";
export function GestureCard({
  mode,
  tracking,
  preview,
  onEnable,
  onStop,
}: {
  mode: Mode;
  tracking: ReturnType<typeof useHandTracking>;
  preview: boolean;
  onEnable: () => void;
  onStop: () => void;
}) {
  return (
    <>
      {" "}
      <section
        className={`gesture-card panel ${mode !== "mouse" ? "tracking" : ""}`}
      >
        <div className="gesture-card-top">
          <span className="gesture-icon">
            <Hand size={20} strokeWidth={1.5} />
          </span>
          <span>
            <b>
              {mode === "mouse"
                ? "A new way to wander"
                : tracking.armed
                  ? "You’re in control"
                  : "Ready when you are"}
            </b>
            <small>
              {mode === "mouse"
                ? "LESS CLICKING. MORE EXPLORING."
                : tracking.status}
            </small>
          </span>
          <span className={`status-dot ${mode !== "mouse" ? "on" : ""}`} />
        </div>
        {mode === "mouse" ? (
          <>
            <p>
              Move the world with a wave of your hand.
              <br />
              Your next adventure starts with a gesture.
            </p>
            <button className="primary-button" onClick={onEnable}>
              <Hand size={15} /> Enable gesture mode <ArrowUpRight size={15} />
            </button>
            <div className="private">
              <span className="lock-dot" />
              Private by design. Processed on your device.
            </div>
          </>
        ) : (
          <>
            <video
              ref={tracking.video}
              className={preview ? "webcam" : "webcam hidden-preview"}
              autoPlay
              muted
              playsInline
              aria-label="Local webcam preview"
            />
            <div className="gesture-readout">
              <span className="live-dot" />
              {tracking.gesture}
              <small>
                {tracking.armed ? "INTERACTION ACTIVE" : "HOLD AN OPEN PALM"}
              </small>
            </div>
            <div className="gesture-hints">
              <span>Pinch to rotate</span>
              <span>Two hands to zoom</span>
            </div>
            <button className="text-button" onClick={() => onStop()}>
              <CameraOff size={14} /> Stop camera
            </button>
          </>
        )}
      </section>
      {/* The persistent video element lets asynchronous permission setup finish safely. */}
      {mode === "mouse" && (
        <video
          ref={tracking.video}
          className="hidden-preview"
          muted
          playsInline
        />
      )}
    </>
  );
}
export function DestinationStrip({
  selectedId,
  onSelect,
}: {
  selectedId: string;
  onSelect: (place: Place) => void;
}) {
  return (
    <>
      {" "}
      <section className="discover">
        <div className="section-label">
          <span>TAKE THE SCENIC ROUTE</span>
          <span className="discover-count">01 — 04</span>
        </div>
        <div className="destination-list">
          {destinations.slice(0, 4).map((p, i) => (
            <button
              className={`destination destination-${i} ${selectedId === p.id ? "chosen" : ""}`}
              key={p.id}
              onClick={() => onSelect(p)}
            >
              <span className="destination-image" />
              <span className="destination-shade" />
              <span className="destination-number">0{i + 1}</span>
              <span className="destination-text">
                <b>{p.name}</b>
                <small>{p.country}</small>
              </span>
              <span className="destination-arrow">
                <ArrowUpRight size={16} />
              </span>
            </button>
          ))}
        </div>
      </section>
    </>
  );
}
