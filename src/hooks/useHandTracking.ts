import { useEffect, useRef, useState } from "react";
import type { HandLandmarker } from "@mediapipe/tasks-vision";
import { GestureEngine } from "../engine/gestures";
import type { Gesture, Motion } from "../types";
export function useHandTracking(
  enabled: boolean,
  sensitivity: number,
  onMotion: (motion: Motion) => void,
  onFailure: () => void,
  isSuppressed: () => boolean = () => false,
) {
  const video = useRef<HTMLVideoElement>(null);
  const callbacks = useRef({ onMotion, onFailure, sensitivity, isSuppressed });
  callbacks.current = { onMotion, onFailure, sensitivity, isSuppressed };
  const [status, setStatus] = useState("Camera off");
  const [gesture, setGesture] = useState<Gesture>("No hand");
  const [armed, setArmed] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!enabled) {
      setStatus("Camera off");
      setArmed(false);
      return;
    }
    let disposed = false,
      stream: MediaStream | undefined,
      model: HandLandmarker | undefined,
      frame = 0,
      last = 0,
      lastVideo = -1;
    const engine = new GestureEngine();
    let attachedVideo: HTMLVideoElement | null = null;
    setError("");
    setStatus("Starting camera…");
    const stop = () => {
      stream?.getTracks().forEach((t) => t.stop());
      cancelAnimationFrame(frame);
      model?.close();
      model = undefined;
      if (attachedVideo && attachedVideo.srcObject === stream)
        attachedVideo.srcObject = null;
    };
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia)
          throw new Error("Camera access requires HTTPS or localhost.");
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 640, height: 480, facingMode: "user" },
          audio: false,
        });
        if (disposed) {
          stop();
          return;
        }
        const v = video.current;
        if (!v) throw new Error("Camera preview could not initialize.");
        attachedVideo = v;
        v.srcObject = stream;
        await v.play();
        if (disposed) return;
        setStatus("Loading hand model…");
        const { FilesetResolver, HandLandmarker } =
          await import("@mediapipe/tasks-vision");
        if (disposed) return;
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.32/wasm",
        );
        if (disposed) return;
        model = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath:
              "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
            delegate: "CPU",
          },
          runningMode: "VIDEO",
          numHands: 2,
          minHandDetectionConfidence: 0.6,
          minTrackingConfidence: 0.65,
        });
        if (disposed) {
          stop();
          return;
        }
        const tick = (now: number) => {
          if (disposed) return;
          try {
            if (
              !document.hidden &&
              now - last > 65 &&
              v.readyState >= 2 &&
              v.currentTime !== lastVideo
            ) {
              last = now;
              lastVideo = v.currentTime;
              if (callbacks.current.isSuppressed()) {
                engine.reset();
                setArmed(false);
                setGesture("Hold steady");
                setStatus("Mouse control active");
                frame = requestAnimationFrame(tick);
                return;
              }
              const result = model!.detectForVideo(v, now);
              const output = engine.update(
                result.landmarks,
                now,
                callbacks.current.sensitivity,
              );
              setGesture(output.gesture);
              setArmed(output.armed);
              setStatus(
                result.landmarks.length
                  ? "Hand detected"
                  : "Looking for your hand",
              );
              callbacks.current.onMotion(output.motion);
            }
            frame = requestAnimationFrame(tick);
          } catch (e) {
            fail(e);
          }
        };
        frame = requestAnimationFrame(tick);
      } catch (e) {
        fail(e);
      }
    })();
    function fail(e: unknown) {
      if (disposed) return;
      const message =
        e instanceof Error
          ? e.name === "NotAllowedError"
            ? "Camera permission was denied. Allow camera access in your browser’s site settings, then try gesture mode again."
            : e.name === "NotFoundError"
              ? "No camera was found. Connect a webcam or continue exploring with mouse controls."
              : e.name === "NotReadableError"
                ? "Your camera is busy. Close other camera apps and try again."
                : e.message
          : "Hand tracking could not start.";
      setError(message);
      setStatus("Camera unavailable");
      stop();
      callbacks.current.onFailure();
    }
    const visibility = () => {
      if (document.hidden) {
        engine.reset();
        setArmed(false);
        setGesture("No hand");
        setStatus("Tracking paused");
      }
    };
    document.addEventListener("visibilitychange", visibility);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      disposed = true;
      stop();
    };
  }, [enabled]);
  return {
    video,
    status,
    gesture,
    armed,
    error,
    clearError: () => setError(""),
  };
}
