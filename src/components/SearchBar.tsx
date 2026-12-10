import { useEffect, useRef, useState } from "react";
import { Search, X, MapPin, Loader2, ArrowUpLeft } from "lucide-react";
import { destinations, searchPlaces } from "../services/places";
import type { Place } from "../types";
export function SearchBar({ onSelect }: { onSelect: (p: Place) => void }) {
  const [query, setQuery] = useState(""),
    [results, setResults] = useState<Place[]>([]),
    [open, setOpen] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [index, setIndex] = useState(0);
  const root = useRef<HTMLDivElement>(null),
    input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        input.current?.focus();
      }
      if (e.key === "Escape") setOpen(false);
    };
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", key);
    window.addEventListener("pointerdown", outside);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("pointerdown", outside);
    };
  }, []);
  useEffect(() => {
    setIndex(0);
    setError("");
    if (query.trim().length < 2) {
      setResults(destinations.filter((p) => p.id !== "earth").slice(0, 4));
      setBusy(false);
      return;
    }
    const controller = new AbortController();
    setBusy(true);
    const timer = setTimeout(
      () =>
        searchPlaces(query.trim(), controller.signal)
          .then(setResults)
          .catch((e) => {
            if (e.name === "AbortError") return;
            setError(e.message + " Showing matching featured places.");
            setResults(
              destinations.filter((p) =>
                `${p.name} ${p.country}`
                  .toLowerCase()
                  .includes(query.toLowerCase()),
              ),
            );
          })
          .finally(() => {
            if (!controller.signal.aborted) setBusy(false);
          }),
      650,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);
  const select = (p: Place) => {
    onSelect(p);
    setQuery("");
    setOpen(false);
    input.current?.blur();
  };
  return (
    <div className="search" ref={root}>
      <Search size={17} />
      <input
        ref={input}
        aria-label="Search places"
        role="combobox"
        aria-expanded={open}
        aria-controls="search-results"
        aria-activedescendant={
          open && results[index] ? `result-${index}` : undefined
        }
        placeholder="Where do you want to go?"
        value={query}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          const next = e.target.value;
          setQuery(next);
          if (next.trim().length >= 2) {
            setBusy(true);
            setResults([]);
          }
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setIndex((i) => Math.min(i + 1, Math.max(0, results.length - 1)));
          }
          if (e.key === "ArrowUp") {
            e.preventDefault();
            setIndex((i) => Math.max(i - 1, 0));
          }
          if (e.key === "Enter" && open && !busy && results[index]) {
            e.preventDefault();
            select(results[index]);
          }
        }}
      />
      {query ? (
        <button
          aria-label="Clear search"
          onClick={() => {
            setQuery("");
            input.current?.focus();
          }}
        >
          <X size={14} />
        </button>
      ) : (
        <kbd>⌘ K</kbd>
      )}
      {open && (
        <div className="search-results" id="search-results" role="listbox">
          <div className="eyebrow">
            {busy
              ? "SEARCHING THE WORLD"
              : query
                ? "SEARCH RESULTS"
                : "A LITTLE INSPIRATION"}
          </div>
          {error && <p className="search-error">{error}</p>}
          {busy ? (
            <div className="search-empty">
              <Loader2 className="spin" size={18} /> Finding your destination…
            </div>
          ) : results.length ? (
            results.map((p, i) => (
              <button
                id={`result-${i}`}
                role="option"
                aria-selected={i === index}
                className={i === index ? "active" : ""}
                key={p.id}
                onMouseEnter={() => setIndex(i)}
                onClick={() => select(p)}
              >
                <MapPin size={17} />
                <span>
                  {p.name}
                  <small>
                    {p.country} · {p.kind}
                  </small>
                </span>
                <ArrowUpLeft size={15} />
              </button>
            ))
          ) : (
            <p className="search-empty">
              No places found. Try a city or landmark.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
