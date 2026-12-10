export type Mode = "mouse" | "gesture" | "hybrid";
export interface Place {
  id: string;
  name: string;
  country: string;
  lat: number;
  lon: number;
  kind: string;
  description?: string;
}
export interface Settings {
  sensitivity: number;
  preview: boolean;
  quality: "balanced" | "high";
  terrain: boolean;
  buildings: boolean;
  markers: boolean;
}
export interface Landmark {
  x: number;
  y: number;
  z: number;
}
export type Gesture =
  | "No hand"
  | "Open palm"
  | "Pinch"
  | "Point"
  | "Fist"
  | "Two hands"
  | "Hold steady";
export interface Motion {
  dx: number;
  dy: number;
  zoom: number;
  point?: { x: number; y: number };
  swipe?: number;
}
