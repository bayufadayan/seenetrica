import { MovieCard } from "../../../components/common/MovieCard";
import { booleanValue, formatDate } from "../../../utils/formatters";
import { ReleaseMovieActions } from "./ReleaseMovieActions";

export function ReleaseMovieCard({ movie, timeline = false }) {
  const featured = timeline && booleanValue(movie.is_featured);
  return (
    <div className={`release-film-card${timeline ? " is-planned" : ""}${featured ? " is-featured" : ""}`}>
      <MovieCard
        key={movie.poster_url || "no-poster"}
        movie={movie}
        featured={featured}
        subtitle={timeline ? movie.media_type : `${movie.media_type} · ${formatDate(movie.release_date, { fallback: "Release date TBA" })}`}
      />
      <ReleaseMovieActions movie={movie} />
    </div>
  );
}
