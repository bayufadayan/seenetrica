import { describe, expect, it } from "vitest";
import { groupMoviesByReleaseMonth, plannedReleaseDate } from "./release-groups";

describe("planned re-release dates", () => {
  const original = { id: "one", title: "Interstellar", release_date: "2014-11-07", re_release_date: "2026-12-20" };
  const other = { id: "two", title: "Another film", release_date: "2026-12-15" };

  it("uses the re-release for Planned grouping and chronological order", () => {
    const groups = groupMoviesByReleaseMonth([original, other], new Date(2026, 11, 1), plannedReleaseDate);
    expect(groups.map((group) => group.key)).toEqual(["2026-12"]);
    expect(groups[0].movies.map((movie) => movie.id)).toEqual(["two", "one"]);
    expect(original.release_date).toBe("2014-11-07");
  });

  it("falls back to the original release when the re-release is removed", () => {
    expect(plannedReleaseDate({ ...original, re_release_date: null })).toBe("2014-11-07");
    expect(plannedReleaseDate({ release_date: null, re_release_date: null })).toBeNull();
    expect(plannedReleaseDate({ ...original, re_release_date: "2026-02-30" })).toBe("2014-11-07");
  });

  it("leaves default release grouping unchanged for Watchlist", () => {
    const groups = groupMoviesByReleaseMonth([original, other], new Date(2026, 11, 1));
    expect(groups.map((group) => group.key)).toEqual(["2014-11", "2026-12"]);
  });
});
