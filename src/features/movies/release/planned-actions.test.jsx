import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { ReleaseMovieCard } from "./ReleaseMovieCard";
import { getTmdbRefreshValues } from "./tmdb-refresh.util";
import { groupMoviesByReleaseMonth, plannedReleaseDate } from "./release-groups";

vi.mock("../../../context/ArchiveContext", () => ({ useArchive: () => ({ settings: {}, features: { planned_featured: true }, refresh: vi.fn() }) }));
vi.mock("../../../context/ToastContext", () => ({ useToast: () => vi.fn() }));

describe("planned featured titles", () => {
  const movie = { id: "one", title: "Film", status: "plan", media_type: "movie", release_date: "2026-12-20", is_featured: true };

  it("shows the marker for planned titles without showing it in the watchlist layout", () => {
    const planned = renderToStaticMarkup(<MemoryRouter><ReleaseMovieCard movie={movie} timeline /></MemoryRouter>);
    const watchlist = renderToStaticMarkup(<MemoryRouter><ReleaseMovieCard movie={{ ...movie, status: "watchlist" }} /></MemoryRouter>);
    expect(planned).toContain("Featured");
    expect(watchlist).not.toContain("release-featured-badge");
  });

  it("keeps sorting by release date even when a later title is featured", () => {
    const earlier = { ...movie, id: "two", title: "Earlier", release_date: "2026-12-15", is_featured: false };
    const groups = groupMoviesByReleaseMonth([movie, earlier], new Date(2026, 11, 1), plannedReleaseDate);
    expect(groups[0].movies.map((item) => item.id)).toEqual(["two", "one"]);
  });
});

describe("TMDB refresh", () => {
  it("uses the original movie date and poster independently of a re-release date", () => {
    const movie = { re_release_date: "2026-12-20" };
    const result = getTmdbRefreshValues(movie, { release_date: "2014-11-07", poster_path: "/poster.jpg" });
    expect(result).toEqual({ releaseDate: "2014-11-07", posterPath: "/poster.jpg", posterUrl: "https://image.tmdb.org/t/p/w500/poster.jpg" });
    expect(movie.re_release_date).toBe("2026-12-20");
  });

  it("uses the selected season's date and poster, and refuses to fall back to the whole series", () => {
    const details = { release_date: "2020-01-01", poster_path: "/show.jpg", seasons: [{ season_number: 2, air_date: "2023-12-01", poster_path: "/season.jpg" }] };
    expect(getTmdbRefreshValues({ season_number: 2 }, details)).toMatchObject({ releaseDate: "2023-12-01", posterPath: "/season.jpg" });
    expect(() => getTmdbRefreshValues({ season_number: 3 }, details)).toThrow("season");
    expect(getTmdbRefreshValues({}, { release_date: "2026-02-30" }).releaseDate).toBeNull();
  });
});
