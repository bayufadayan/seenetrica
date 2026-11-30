import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const source = readFileSync(new URL("../apps-script/Code.gs", import.meta.url), "utf8");

function createBackend() {
  const state = { properties: {}, movies: [{ id: "MOV-1", title: "Existing", external_source: "tmdb", external_id: 123, media_type: "movie", rating: 8.7, review: "Keep this", status: "watchlist" }], history: [], writes: 0 };
  const api = new Function("state", `
    ${source}
    const PropertiesService = { getScriptProperties: () => ({ getProperty: (key) => state.properties[key], setProperty: (key, value) => { state.properties[key] = value; } }) };
    const LockService = { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) };
    readSheet = (name) => name === SHEET_NAMES.MOVIES ? structuredClone(state.movies) : structuredClone(state.history);
    writeSheetRecords = (name, records) => { if (name === SHEET_NAMES.MOVIES) state.movies = records; else state.history = records; state.writes++; };
    appendRecord = (_name, record) => { state.history.push(record); };
    createUniqueId = () => "HIS-1";
    createUniqueIdFromRecords = (records, prefix) => prefix + "-" + (records.length + 1);
    getRecordById = (_name, id) => state.movies.find((movie) => movie.id === id);
    updateRecord = (_name, id, updated) => { state.movies = state.movies.map((movie) => movie.id === id ? updated : movie); };
    nowString = () => "2026-11-29T12:00:00Z";
    return { getSettings, updateSettings, logViewing, addViewing, createMovies };
  `)(state);
  return { state, ...api };
}

describe("rating persistence", () => {
  it("defaults to detail and saves validated settings in script properties", () => {
    const api = createBackend();
    expect(api.getSettings().rating_display).toBe("detail");
    expect(api.updateSettings({ rating_display: "half" }).rating_display).toBe("half");
    expect(api.getSettings().rating_display).toBe("half");
    expect(() => api.updateSettings({ rating_display: "invalid" })).toThrow("Invalid");
    expect(api.getSettings().rating_display).toBe("half");
  });

  it("preserves existing ratings when logging without one and updates them only when supplied", () => {
    const api = createBackend();
    const viewing = { watched_at: "2026-11-29", watched_in_theater: false };
    api.logViewing({ movie_id: "MOV-1", viewing });
    expect(api.state.movies[0]).toMatchObject({ rating: 8.7, review: "Keep this", status: "watched" });
    api.logViewing({ movie_id: "MOV-1", viewing, rating: 0 });
    expect(api.state.movies[0]).toMatchObject({ rating: 0, review: "Keep this" });
    expect(api.state.history).toHaveLength(2);
    expect(() => api.logViewing({ movie_id: "MOV-1", viewing, rating: 11 })).toThrow();
    expect(api.state.history).toHaveLength(2);
  });

  it("handles a rating on the movie detail viewing form without changing it when omitted", () => {
    const api = createBackend();
    api.addViewing({ movie_id: "MOV-1", date_unknown: true });
    expect(api.state.movies[0].rating).toBe(8.7);
    expect(api.state.history[0].watched_at).toBe("");
    api.addViewing({ movie_id: "MOV-1", date_unknown: true, rating: 9.7 });
    expect(api.state.movies[0].rating).toBe(9.7);
    expect(() => api.addViewing({ movie_id: "MOV-1", date_unknown: true, rating: -1 })).toThrow();
    expect(api.state.history).toHaveLength(2);
  });

  it("updates an existing movie in a batch only when a rating was provided", () => {
    const api = createBackend();
    const item = { movie: { title: "Existing", external_source: "tmdb", external_id: 123, media_type: "movie", status: "watched", rating: null }, viewing: { watched_at: "2026-11-01" } };
    api.createMovies({ items: [item] });
    expect(api.state.movies[0]).toMatchObject({ rating: 8.7, review: "Keep this" });
    api.createMovies({ items: [{ ...item, movie: { ...item.movie, rating: 0 } }] });
    expect(api.state.movies[0]).toMatchObject({ rating: 0, review: "Keep this" });
  });
});
