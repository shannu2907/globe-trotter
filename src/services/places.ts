import type { Place } from "../types";
export const destinations: Place[] = [
  {
    id: "alps",
    name: "Swiss Alps",
    country: "Switzerland",
    lat: 46.577,
    lon: 8.005,
    kind: "Mountain range",
    description:
      "Snow-covered summits, emerald valleys, and a little perspective. Discover the heart of the European Alps.",
  },
  {
    id: "tokyo",
    name: "Tokyo",
    country: "Japan",
    lat: 35.6762,
    lon: 139.6503,
    kind: "City",
    description:
      "An extraordinary meeting of ancient tradition and a city that never stops looking ahead.",
  },
  {
    id: "grand-canyon",
    name: "Grand Canyon",
    country: "United States",
    lat: 36.1069,
    lon: -112.1129,
    kind: "National park",
    description:
      "Two billion years of Earth’s story, carved into a landscape like no other.",
  },
  {
    id: "santorini",
    name: "Santorini",
    country: "Greece",
    lat: 36.3932,
    lon: 25.4615,
    kind: "Island",
    description:
      "Volcanic cliffs and whitewashed villages above the deep blue Aegean.",
  },
  {
    id: "new-york",
    name: "New York",
    country: "United States",
    lat: 40.7128,
    lon: -74.006,
    kind: "City",
  },
  {
    id: "paris",
    name: "Paris",
    country: "France",
    lat: 48.8566,
    lon: 2.3522,
    kind: "City",
  },
  {
    id: "sydney",
    name: "Sydney",
    country: "Australia",
    lat: -33.8688,
    lon: 151.2093,
    kind: "City",
  },
  {
    id: "earth",
    name: "Planet Earth",
    country: "Our shared home",
    lat: 20,
    lon: 30,
    kind: "Overview",
    description:
      "195 countries. Seven continents. One extraordinary planet. Where will your curiosity take you?",
  },
];
export function parseFeature(f: unknown): Place | null {
  if (!f || typeof f !== "object") return null;
  const v = f as {
    geometry?: { coordinates?: number[] };
    properties?: Record<string, unknown>;
  };
  const c = v.geometry?.coordinates,
    p = v.properties;
  if (
    !c ||
    !p ||
    !Number.isFinite(c[0]) ||
    !Number.isFinite(c[1]) ||
    Math.abs(c[1]) > 90 ||
    Math.abs(c[0]) > 180
  )
    return null;
  return {
    id: `${c[0]}-${c[1]}`,
    name: String(p.name || p.city || "Unnamed place"),
    country: String(p.country || p.state || ""),
    lat: c[1],
    lon: c[0],
    kind: String(p.osm_value || "Place").replaceAll("_", " "),
  };
}
let lastRequest = 0;
export async function searchPlaces(
  query: string,
  signal: AbortSignal,
): Promise<Place[]> {
  const delay = Math.max(0, 1100 - (Date.now() - lastRequest));
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, delay);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(new DOMException("Aborted", "AbortError"));
      },
      { once: true },
    );
  });
  signal.throwIfAborted();
  lastRequest = Date.now();
  const url = new URL(
    import.meta.env.VITE_GEOCODING_URL || "https://photon.komoot.io/api/",
  );
  url.searchParams.set("q", query);
  url.searchParams.set("limit", "6");
  const response = await fetch(url, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
  });
  if (!response.ok)
    throw new Error(
      response.status === 429
        ? "Search is busy. Try again shortly."
        : "Search is temporarily unavailable.",
    );
  const data = await response.json();
  if (!Array.isArray(data.features))
    throw new Error("Invalid search response.");
  return data.features
    .map(parseFeature)
    .filter((p: Place | null): p is Place => p !== null);
}
