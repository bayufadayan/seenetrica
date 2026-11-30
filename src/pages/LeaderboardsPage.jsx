import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Medal, Star, Trophy } from "lucide-react";
import { useArchive } from "../context/ArchiveContext";
import { LoadingState, ErrorState, EmptyState } from "../components/ui/States";
import { Poster } from "../components/ui/Poster";
import { formatRating } from "../utils/formatters";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import "./LeaderboardsPage.css";

export default function LeaderboardsPage() {
  useDocumentTitle("Leaderboards");
  const { movies, history, loading, error, settings } = useArchive();
  const entries = useMemo(() => {
    const watchedIds = new Set(history.map((entry) => String(entry.movie_id)));
    return movies.filter((movie) => movie.status === "watched" || watchedIds.has(String(movie.id)))
      .filter((movie) => /^\d{4}/.test(movie.release_date || ""))
      .map((movie) => ({ movie, releaseYear: movie.release_date.slice(0, 4) }));
  }, [movies, history]);
  const years = useMemo(
    () => [...new Set(entries.map((entry) => entry.releaseYear))].sort().reverse(),
    [entries],
  );
  const [yearChoice, setYearChoice] = useState("");
  const selectedYear = years.includes(yearChoice) ? yearChoice : years[0] || "";
  const ranked = useMemo(() => {
    const byMovie = new Map();
    entries.forEach((entry) => {
      if (entry.releaseYear !== selectedYear) return;
      const rating = Number(entry.movie.rating);
      if (entry.movie.rating === "" || entry.movie.rating == null || !Number.isFinite(rating)) return;
      const key = String(entry.movie.id);
      byMovie.set(key, { ...entry, rating });
    });
    return [...byMovie.values()].sort((a, b) => b.rating - a.rating || String(a.movie.title ?? "").localeCompare(String(b.movie.title ?? "")));
  }, [entries, selectedYear]);

  return (
    <main className="leaderboards-page page-shell">
      <header className="leaderboards-heading">
        <div className="leaderboards-heading-copy">
          <p className="eyebrow"><Trophy aria-hidden="true" /> YOUR WATCHED FILMS</p>
          <h1>Best of <span>{selectedYear || "the year"}.</span></h1>
          <p className="leaderboards-subtitle">Your highest rated watched titles, by release year.</p>
        </div>
        <label className="leaderboards-year">
          <span>Release year</span>
          <select aria-label="Leaderboard year" value={selectedYear} onChange={(event) => setYearChoice(event.target.value)} disabled={!years.length}>
            {years.length ? years.map((year) => <option key={year} value={year}>{year}</option>) : <option value="">No years yet</option>}
          </select>
        </label>
      </header>

      {loading ? <LoadingState>Loading your leaderboard…</LoadingState> : error ? <ErrorState>Your leaderboard could not be loaded.</ErrorState> : ranked.length ? (
        <>
          <div className="leaderboards-summary"><span>{ranked.length} {ranked.length === 1 ? "rated title" : "rated titles"}</span><span>Sorted by original rating</span></div>
          <section className="leaderboards-featured" aria-label={`Top films of ${selectedYear}`}>
            {ranked.slice(0, 3).map((entry, index) => <FeaturedFilm entry={entry} rank={index + 1} mode={settings?.rating_display} key={entry.movie.id} />)}
          </section>
          {ranked.length > 3 && <section className="leaderboards-rest" aria-label="More ranked films">
            <div className="leaderboards-list-heading"><h2>More from {selectedYear}</h2><span>{ranked.length - 3} titles</span></div>
            <ol start={4}>
              {ranked.slice(3).map((entry, index) => <RankedFilm entry={entry} rank={index + 4} mode={settings?.rating_display} key={entry.movie.id} />)}
            </ol>
          </section>}
        </>
      ) : <div className="leaderboards-empty"><Medal aria-hidden="true" /><EmptyState>{selectedYear ? `No rated watched films for ${selectedYear} yet.` : "Your rated watched films will appear here."}</EmptyState><Link to="/history">Go to history <ArrowUpRight aria-hidden="true" /></Link></div>}
    </main>
  );
}

function FeaturedFilm({ entry, rank, mode }) {
  return <article className={`leaderboard-featured-film leaderboard-rank-${rank}`}>
    <div className="leaderboard-card-heading">
      <span className="leaderboard-card-rank">{String(rank).padStart(2, "0")}</span>
      {rank === 1 && <span className="leaderboard-place"><Trophy aria-hidden="true" /> Top rated</span>}
      <span className="leaderboard-card-rule" aria-hidden="true" />
    </div>
    <div className="leaderboard-poster-wrap">
      <Link to={`/movies/${encodeURIComponent(entry.movie.id)}`} aria-label={`Open ${entry.movie.title}`}>
        <Poster key={entry.movie.poster_url} src={entry.movie.poster_url} alt={`${entry.movie.title} poster`} loading="lazy" />
      </Link>
    </div>
    <div className="leaderboard-featured-meta">
      <Link className="leaderboard-title" to={`/movies/${encodeURIComponent(entry.movie.id)}`}>{entry.movie.title}</Link>
      <span className="leaderboard-film-year">{entry.movie.release_date?.slice(0, 4) || "Year unknown"} · {entry.movie.media_type}</span>
      <span className="leaderboard-rating"><Star aria-hidden="true" fill="currentColor" /> {formatRating(entry.rating, mode)} <small>/ 10</small></span>
    </div>
  </article>;
}

function RankedFilm({ entry, rank, mode }) {
  return <li className="leaderboard-ranked-film">
    <span className="leaderboard-list-rank">{String(rank).padStart(2, "0")}</span>
    <Link className="leaderboard-list-poster" to={`/movies/${encodeURIComponent(entry.movie.id)}`}><Poster src={entry.movie.poster_url} alt="" loading="lazy" /></Link>
    <div className="leaderboard-list-copy"><Link to={`/movies/${encodeURIComponent(entry.movie.id)}`}>{entry.movie.title}</Link><span>{entry.movie.release_date?.slice(0, 4) || "Year unknown"} · {entry.movie.media_type}</span></div>
    <span className="leaderboard-rating"><Star aria-hidden="true" fill="currentColor" /> {formatRating(entry.rating, mode)} <small>/ 10</small></span>
  </li>;
}
