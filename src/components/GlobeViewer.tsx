import { useEffect, useRef, useState } from "react";
import {
  Viewer,
  ImageryLayer,
  TileMapServiceImageryProvider,
  UrlTemplateImageryProvider,
  WebMercatorTilingScheme,
  buildModuleUrl,
  Color,
  Cartesian3,
  ScreenSpaceEventHandler,
  ScreenSpaceEventType,
  Math as CMath,
  Ion,
  createWorldTerrainAsync,
  EllipsoidTerrainProvider,
  createOsmBuildingsAsync,
  SceneMode,
  type Cesium3DTileset,
} from "cesium";
import "cesium/Build/Cesium/Widgets/widgets.css";
import { CameraController } from "../engine/camera";
import type { Place, Settings, Mode } from "../types";
interface Props {
  onReady: (controller: CameraController | null) => void;
  onPick: (place: Place) => void;
  onHeight: (height: number) => void;
  onNotice: (text: string) => void;
  place: Place;
  settings: Settings;
  mode: Mode;
  flat: boolean;
  satellite: boolean;
}
export function GlobeViewer({
  onReady,
  onPick,
  onHeight,
  onNotice,
  place,
  settings,
  mode,
  flat,
  satellite,
}: Props) {
  const host = useRef<HTMLDivElement>(null),
    viewer = useRef<Viewer | null>(null);
  const [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  const callbacks = useRef({ onReady, onPick, onHeight, onNotice });
  callbacks.current = { onReady, onPick, onHeight, onNotice };
  const token = import.meta.env.VITE_CESIUM_ION_TOKEN;
  useEffect(() => {
    let disposed = false;
    let handler: ScreenSpaceEventHandler | undefined;
    let unsubscribe: (() => void) | undefined;
    (async () => {
      try {
        const provider = await TileMapServiceImageryProvider.fromUrl(
          buildModuleUrl("Assets/Textures/NaturalEarthII"),
        );
        if (disposed) return;
        const v = new Viewer(host.current!, {
          baseLayer: new ImageryLayer(provider),
          baseLayerPicker: false,
          animation: false,
          timeline: false,
          geocoder: false,
          homeButton: false,
          sceneModePicker: false,
          navigationHelpButton: false,
          fullscreenButton: false,
          selectionIndicator: false,
          infoBox: false,
          requestRenderMode: true,
          maximumRenderTimeChange: Infinity,
          contextOptions: { webgl: { alpha: true } },
          skyBox: false,
          skyAtmosphere: undefined,
        });
        viewer.current = v;
        v.scene.backgroundColor = Color.TRANSPARENT;
        v.scene.globe.baseColor = Color.fromCssColorString("#18344a");
        v.scene.globe.enableLighting = false;
        v.scene.globe.maximumScreenSpaceError = 1.5;
        v.scene.globe.tileCacheSize = 300;
        v.scene.globe.showGroundAtmosphere = true;
        v.scene.screenSpaceCameraController.minimumZoomDistance = 150;
        v.scene.screenSpaceCameraController.maximumZoomDistance = 40000000;
        v.resolutionScale = Math.min(window.devicePixelRatio, 1.5);
        v.camera.setView({
          destination: Cartesian3.fromDegrees(20, 23, 22000000),
        });
        const controller = new CameraController(v);
        callbacks.current.onReady(controller);
        handler = new ScreenSpaceEventHandler(v.scene.canvas);
        handler.setInputAction((e: { position: { x: number; y: number } }) => {
          const picked = controller.pick(e.position.x, e.position.y);
          if (picked) callbacks.current.onPick(picked);
        }, ScreenSpaceEventType.LEFT_CLICK);
        v.camera.percentageChanged = 0.02;
        unsubscribe = v.camera.changed.addEventListener(() =>
          callbacks.current.onHeight(v.camera.positionCartographic.height),
        );
        setLoading(false);
      } catch (e) {
        if (!disposed) {
          setError(e instanceof Error ? e.message : "WebGL could not start.");
          setLoading(false);
        }
      }
    })();
    return () => {
      disposed = true;
      unsubscribe?.();
      handler?.destroy();
      callbacks.current.onReady(null);
      if (viewer.current && !viewer.current.isDestroyed())
        viewer.current.destroy();
      viewer.current = null;
    };
  }, []);
  useEffect(() => {
    const v = viewer.current;
    if (!v) return;
    v.entities.removeAll();
    if (settings.markers && place.id !== "earth")
      v.entities.add({
        position: Cartesian3.fromDegrees(place.lon, place.lat),
        point: {
          pixelSize: 12,
          color: Color.fromCssColorString("#9de9d6"),
          outlineColor: Color.WHITE,
          outlineWidth: 2,
          disableDepthTestDistance: Infinity,
        },
      });
    v.scene.requestRender();
  }, [place, settings.markers, loading]);
  useEffect(() => {
    const v = viewer.current;
    if (!v) return;
    const controls = v.scene.screenSpaceCameraController;
    controls.enableInputs = mode !== "gesture";
    v.resolutionScale =
      settings.quality === "high"
        ? Math.min(window.devicePixelRatio, 2)
        : Math.min(window.devicePixelRatio, 1.25);
    v.scene.requestRender();
  }, [mode, settings.quality, loading]);
  useEffect(() => {
    const v = viewer.current;
    if (!v) return;
    if (flat) v.scene.morphTo2D(1);
    else if (v.scene.mode !== SceneMode.SCENE3D) v.scene.morphTo3D(1);
  }, [flat, loading]);
  useEffect(() => {
    const v = viewer.current;
    if (!v || !satellite) return;
    const layer = v.imageryLayers.addImageryProvider(
      new UrlTemplateImageryProvider({
        url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        maximumLevel: 19,
        tilingScheme: new WebMercatorTilingScheme(),
        credit:
          "Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community",
      }),
    );
    layer.contrast = 1.12;
    layer.saturation = 1.08;
    layer.brightness = 1.0;
    layer.gamma = 0.95;
    let reported = false;
    const remove = layer.imageryProvider.errorEvent.addEventListener(() => {
      if (!reported) {
        reported = true;
        callbacks.current.onNotice(
          "Satellite tiles unavailable. Switch to Atlas for the bundled Earth map.",
        );
      }
    });
    v.scene.requestRender();
    return () => {
      remove();
      if (!v.isDestroyed()) v.imageryLayers.remove(layer, true);
    };
  }, [satellite, loading]);
  useEffect(() => {
    const v = viewer.current;
    if (!v) return;
    let cancelled = false;
    if (!settings.terrain) {
      v.terrainProvider = new EllipsoidTerrainProvider();
      return;
    }
    if (!token) {
      callbacks.current.onNotice(
        "Add VITE_CESIUM_ION_TOKEN to enable world terrain.",
      );
      return;
    }
    Ion.defaultAccessToken = token;
    createWorldTerrainAsync()
      .then((provider) => {
        if (!cancelled && !v.isDestroyed()) {
          v.terrainProvider = provider;
          v.scene.requestRender();
        }
      })
      .catch(() =>
        callbacks.current.onNotice(
          "Terrain could not load. The standard globe remains available.",
        ),
      );
    return () => {
      cancelled = true;
    };
  }, [settings.terrain, loading, token]);
  useEffect(() => {
    const v = viewer.current;
    if (!v || !settings.buildings) return;
    let cancelled = false;
    let tiles: Cesium3DTileset | undefined;
    if (!token) {
      callbacks.current.onNotice(
        "Add a Cesium ion token to enable OpenStreetMap buildings.",
      );
      return;
    }
    Ion.defaultAccessToken = token;
    createOsmBuildingsAsync()
      .then((t) => {
        if (cancelled || v.isDestroyed()) {
          t.destroy();
          return;
        }
        tiles = t;
        v.scene.primitives.add(t);
        v.scene.requestRender();
      })
      .catch(() =>
        callbacks.current.onNotice(
          "Buildings are unavailable with the current ion configuration.",
        ),
      );
    return () => {
      cancelled = true;
      if (tiles && !v.isDestroyed()) v.scene.primitives.remove(tiles);
    };
  }, [settings.buildings, loading, token]);
  return (
    <>
      <div
        ref={host}
        className="globe-canvas"
        aria-label="Interactive 3D Earth. Drag to rotate, scroll to zoom."
      />
      {loading && (
        <div className="globe-loading">
          <span className="loader" />
          Preparing your planet…
        </div>
      )}
      {error && (
        <div className="globe-error">
          <h2>Your globe couldn’t start</h2>
          <p>{error}</p>
          <p>
            Enable hardware acceleration and WebGL in a recent browser, then
            reload.
          </p>
          <button onClick={() => location.reload()}>Try again</button>
        </div>
      )}
    </>
  );
}
