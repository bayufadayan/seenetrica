import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const source = readFileSync(new URL("../apps-script/Code.gs", import.meta.url), "utf8");

function backend() {
  const state = { movie: { id: "MOV-1", title: "Interstellar", external_source: "tmdb", external_id: 157336, media_type: "movie", release_date: "2014-11-07", rating: 9.7, review: "Favorite", status: "watched", created_at: "2020-01-01" }, migration: 0, locked: false };
  const api = new Function("state", `
    ${source}
    const LockService = { getScriptLock: () => ({ waitLock() { state.locked = true; }, releaseLock() { state.locked = false; } }) };
    ensureCategorizedSheets = () => { if (state.locked) throw new Error("Migration inside lock"); state.migration++; };
    getRecordById = (_name, id) => id === state.movie.id ? { ...state.movie } : null;
    updateRecord = (_name, _id, movie) => { state.movie = movie; };
    nowString = () => "2026-11-29T12:00:00Z";
    return { updateMovie, normalizeMovieInput, MOVIE_HEADERS };
  `)(state);
  return { state, ...api };
}

describe("re-release storage", () => {
  it("stores a separate date while keeping original release, rating and review", () => {
    const api = backend();
    const result = api.updateMovie({ id: "MOV-1", status: "plan", re_release_date: "2026-12-20" });
    expect(api.state.migration).toBe(1);
    expect(api.MOVIE_HEADERS).toContain("re_release_date");
    expect(result.movie).toMatchObject({ release_date: "2014-11-07", re_release_date: "2026-12-20", status: "plan", rating: 9.7, review: "Favorite" });
  });

  it("preserves the date on unrelated edits and allows explicit removal", () => {
    const api = backend();
    api.updateMovie({ id: "MOV-1", status: "plan", re_release_date: "2026-12-20" });
    api.updateMovie({ id: "MOV-1", title: "Interstellar edited" });
    expect(api.state.movie.re_release_date).toBe("2026-12-20");
    api.updateMovie({ id: "MOV-1", re_release_date: null });
    expect(api.state.movie.re_release_date).toBeNull();
    expect(api.state.movie.release_date).toBe("2014-11-07");
  });

  it("rejects an invalid date before changing the movie", () => {
    const api = backend();
    expect(() => api.updateMovie({ id: "MOV-1", re_release_date: "tomorrow" })).toThrow("Re-release date");
    expect(() => api.updateMovie({ id: "MOV-1", re_release_date: "2026-02-30" })).toThrow("valid calendar date");
    expect(api.state.movie.release_date).toBe("2014-11-07");
    expect(api.state.movie.status).toBe("watched");
  });

  it("adds and removes a featured mark without changing dates, rating or status", () => {
    const api = backend();
    api.updateMovie({ id: "MOV-1", status: "plan", re_release_date: "2026-12-20" });
    api.updateMovie({ id: "MOV-1", is_featured: true });
    expect(api.state.movie).toMatchObject({ is_featured: true, status: "plan", release_date: "2014-11-07", re_release_date: "2026-12-20", rating: 9.7 });
    expect(api.MOVIE_HEADERS).toContain("is_featured");
    expect(api.state.migration).toBe(2);
    api.updateMovie({ id: "MOV-1", is_featured: false });
    expect(api.state.movie.is_featured).toBe(false);
    expect(api.state.movie.re_release_date).toBe("2026-12-20");
  });

  it("updates the original date and moves to Watchlist without altering the re-release date", () => {
    const api = backend();
    api.updateMovie({ id: "MOV-1", status: "plan", re_release_date: "2026-12-20" });
    api.updateMovie({ id: "MOV-1", release_date: "2014-11-05" });
    api.updateMovie({ id: "MOV-1", status: "watchlist" });
    expect(api.state.movie).toMatchObject({ status: "watchlist", release_date: "2014-11-05", re_release_date: "2026-12-20", rating: 9.7, review: "Favorite" });
  });
});
