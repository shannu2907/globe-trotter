// @vitest-environment jsdom
import { it, expect, vi, afterEach } from "vitest";
import { render, waitFor, cleanup } from "@testing-library/react";
import { useHandTracking } from "../hooks/useHandTracking";
vi.mock("@mediapipe/tasks-vision", () => ({
  FilesetResolver: { forVisionTasks: vi.fn(() => new Promise(() => {})) },
  HandLandmarker: { createFromOptions: vi.fn() },
}));
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
function Camera({ enabled }: { enabled: boolean }) {
  const h = useHandTracking(
    enabled,
    1,
    () => {},
    () => {},
  );
  return <video ref={h.video} />;
}
it("stops every webcam track when gesture mode is disabled", async () => {
  const stop = vi.fn();
  const getUserMedia = vi
    .fn()
    .mockResolvedValue({ getTracks: () => [{ stop }, { stop }] });
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: { getUserMedia },
  });
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
  const { rerender } = render(<Camera enabled />);
  await waitFor(() =>
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled(),
  );
  rerender(<Camera enabled={false} />);
  expect(stop).toHaveBeenCalledTimes(2);
});
it("stops a stream that resolves after unmount", async () => {
  const stop = vi.fn();
  let resolve!: (stream: unknown) => void;
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: {
      getUserMedia: vi.fn(
        () =>
          new Promise((r) => {
            resolve = r;
          }),
      ),
    },
  });
  const { unmount } = render(<Camera enabled />);
  unmount();
  resolve({ getTracks: () => [{ stop }] });
  await waitFor(() => expect(stop).toHaveBeenCalledOnce());
});
it("does not request webcam permission in mouse mode", () => {
  const getUserMedia = vi.fn();
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: { getUserMedia },
  });
  render(<Camera enabled={false} />);
  expect(getUserMedia).not.toHaveBeenCalled();
});
