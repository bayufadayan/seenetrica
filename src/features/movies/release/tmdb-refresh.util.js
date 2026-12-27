import { validReleaseDate } from "./release-groups";

export function getTmdbRefreshValues(movie, details) {
  const seasonNumber = Number(movie.season_number);
  const season = seasonNumber > 0
    ? details.seasons?.find((item) => item.season_number === seasonNumber)
    : null;
  if (seasonNumber > 0 && !season) throw new Error("This season could not be found on TMDB.");
  const posterPath = season ? season.poster_path : details.poster_path;
  const releaseDate = season ? season.air_date : details.release_date;
  return {
    posterPath: posterPath || null,
    posterUrl: posterPath ? `https://image.tmdb.org/t/p/w500${posterPath}` : null,
    releaseDate: validReleaseDate(releaseDate),
  };
}
