import { Cartesian2, Cartesian3, Math as CMath, Viewer } from "cesium";
import type { Motion, Place } from "../types";
export class CameraController {
  constructor(public viewer: Viewer) {}
  fly(place: Place) {
    this.viewer.camera.flyTo({
      destination: Cartesian3.fromDegrees(
        place.lon,
        place.lat,
        place.id === "earth"
          ? 22000000
          : place.kind.toLowerCase() === "city"
            ? 35000
            : 180000,
      ),
      duration: 2.2,
      orientation: { heading: 0, pitch: -Math.PI / 2, roll: 0 },
    });
  }
  zoom(direction: number) {
    const c = this.viewer.camera;
    const height = c.positionCartographic.height;
    const amount = direction * Math.max(50, height * 0.28);
    c.moveForward(Math.max(height - 40000000, Math.min(height - 150, amount)));
    this.viewer.scene.requestRender();
  }
  motion(m: Motion) {
    const c = this.viewer.camera;
    const scale = Math.min(1, c.positionCartographic.height / 4000000);
    if (m.dx) c.rotate(Cartesian3.UNIT_Z, -m.dx * scale * 1.7);
    if (m.dy) c.rotate(c.right, m.dy * scale);
    if (m.zoom) this.zoom(m.zoom * 8);
    if (m.swipe) c.rotate(Cartesian3.UNIT_Z, -m.swipe * 0.12 * scale);
    this.viewer.scene.requestRender();
  }
  pick(x: number, y: number): Place | null {
    const scene = this.viewer.scene;
    const cart = this.viewer.camera.pickEllipsoid(
      new Cartesian2(x, y),
      scene.globe.ellipsoid,
    );
    if (!cart) return null;
    const c = scene.globe.ellipsoid.cartesianToCartographic(cart);
    return {
      id: `pick-${Date.now()}`,
      name: "Dropped pin",
      country: "Selected on the globe",
      kind: "Coordinates",
      lat: CMath.toDegrees(c.latitude),
      lon: CMath.toDegrees(c.longitude),
    };
  }
}
