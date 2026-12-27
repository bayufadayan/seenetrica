import { MovieCard } from "../../../components/common/MovieCard";
import { formatDate } from "../../../utils/formatters";
import { ReleaseMovieActions } from "./ReleaseMovieActions";
import { Star } from "lucide-react";
import { booleanValue } from "../../../utils/formatters";

export function ReleaseMovieCard({ movie, timeline = false }) {
  const featured = timeline && booleanValue(movie.is_featured);
  return (
    <div className={`release-film-card${timeline ? " is-planned" : ""}${featured ? " is-featured" : ""}`}>
      <MovieCard
        key={movie.poster_url || "no-poster"}
        movie={movie}
        subtitle={timeline ? movie.media_type : `${movie.media_type} · ${formatDate(movie.release_date, { fallback: "Release date TBA" })}`}
      />
      {featured && <span className="release-featured-badge"><Star aria-hidden="true" fill="currentColor" /> Featured</span>}
      <ReleaseMovieActions movie={movie} />
    </div>
  );
}
