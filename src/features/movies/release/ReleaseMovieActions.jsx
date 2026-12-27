import { BookmarkPlus, CalendarDays, EllipsisVertical, RefreshCw, Star } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useArchive } from "../../../context/ArchiveContext";
import { useToast } from "../../../context/ToastContext";
import { Modal } from "../../../components/ui/Modal";
import { archiveService } from "../../../services/archive.service";
import { tmdbService } from "../../../services/tmdb.service";
import { ReReleaseModal } from "./ReReleaseModal";
import { booleanValue } from "../../../utils/formatters";
import { getTmdbRefreshValues } from "./tmdb-refresh.util";

export function ReleaseMovieActions({ movie }) {
  const { refresh, features } = useArchive();
  const toast = useToast();
  const menuRef = useRef(null);
  const triggerRef = useRef(null);
  const popupRef = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState(null);
  const [dateOpen, setDateOpen] = useState(false);
  const [reReleaseOpen, setReReleaseOpen] = useState(false);
  const [releaseDate, setReleaseDate] = useState("");
  const [busy, setBusy] = useState(false);
  const hasTmdb = movie.external_source === "tmdb" && Number(movie.external_id) > 0;
  const isPlanned = movie.status === "plan";
  const featured = booleanValue(movie.is_featured);

  useEffect(() => {
    if (!menuOpen) return;
    function handleOutside(event) {
      if (!menuRef.current?.contains(event.target) && !popupRef.current?.contains(event.target)) setMenuOpen(false);
    }
    function handleEscape(event) {
      if (event.key === "Escape") { setMenuOpen(false); triggerRef.current?.focus(); }
    }
    document.addEventListener("pointerdown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [menuOpen]);

  useLayoutEffect(() => {
    if (!menuOpen || !isPlanned) return undefined;
    function positionMenu() {
      const anchor = triggerRef.current?.getBoundingClientRect();
      const popup = popupRef.current?.getBoundingClientRect();
      if (!anchor || !popup) return;
      const margin = 8;
      const below = window.innerHeight - anchor.bottom - margin;
      const top = below >= popup.height + 6
        ? anchor.bottom + 6
        : Math.max(margin, anchor.top - popup.height - 6);
      const left = Math.max(margin, Math.min(anchor.right - popup.width, window.innerWidth - popup.width - margin));
      setMenuPosition({ top, left });
    }
    positionMenu();
    window.addEventListener("resize", positionMenu);
    window.addEventListener("scroll", positionMenu, true);
    return () => {
      window.removeEventListener("resize", positionMenu);
      window.removeEventListener("scroll", positionMenu, true);
    };
  }, [menuOpen, isPlanned]);

  useEffect(() => {
    if (!menuOpen || !isPlanned) return undefined;
    const frame = requestAnimationFrame(() => popupRef.current?.querySelector("button:not(:disabled)")?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, [menuOpen, isPlanned]);

  function askForPin() {
    const pin = archiveService.askForPin();
    if (pin === "") toast("PIN is required.", "error");
    return pin;
  }

  async function saveReleaseDate(event) {
    event.preventDefault();
    if (busy) return;
    const pin = askForPin();
    if (!pin) return;

    setBusy(true);
    try {
      await archiveService.writeAction("updateMovie", {
        id: movie.id,
        release_date: releaseDate || null,
      }, pin);
      await refresh();
      setDateOpen(false);
      toast("Release date updated.");
    } catch (error) {
      toast(error.message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function refreshPoster() {
    if (!hasTmdb || busy) return;
    setMenuOpen(false);
    setBusy(true);
    try {
      const details = await tmdbService.getDetails(movie.external_id, movie.media_type);
      const { posterPath, posterUrl } = getTmdbRefreshValues(movie, details);
      if (!posterPath) throw new Error("TMDB has no poster available for this title.");
      if (posterPath === movie.poster_path && posterUrl === movie.poster_url) {
        toast("The poster is already up to date.");
        return;
      }

      const pin = askForPin();
      if (!pin) return;
      await archiveService.writeAction("updateMovie", {
        id: movie.id,
        poster_path: posterPath,
        poster_url: posterUrl,
      }, pin);
      await refresh();
      toast("Poster refreshed from TMDB.");
    } catch (error) {
      toast(error.message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function refreshReleaseDate() {
    if (!hasTmdb || busy) return;
    setMenuOpen(false);
    setBusy(true);
    try {
      const details = await tmdbService.getDetails(movie.external_id, movie.media_type);
      const { releaseDate: nextDate } = getTmdbRefreshValues(movie, details);
      if (!nextDate) throw new Error("TMDB has no valid release date for this title.");
      if (nextDate === movie.release_date) { toast("The original release date is already up to date."); return; }
      const pin = askForPin();
      if (!pin) return;
      await archiveService.writeAction("updateMovie", { id: movie.id, release_date: nextDate }, pin);
      await refresh();
      toast("Original release date updated from TMDB.");
    } catch (error) { toast(error.message, "error"); }
    finally { setBusy(false); }
  }

  async function setFeatured() {
    if (busy) return;
    setMenuOpen(false);
    if (features?.planned_featured !== true) {
      toast("Deploy the latest Apps Script, then refresh before marking a title as featured.", "error");
      return;
    }
    const pin = askForPin();
    if (!pin) return;
    setBusy(true);
    try {
      const result = await archiveService.writeAction("updateMovie", { id: movie.id, is_featured: !featured }, pin);
      if (typeof result?.movie?.is_featured !== "boolean" || result.movie.is_featured !== !featured) {
        throw new Error("Featured status was not saved. Deploy the latest Apps Script and try again.");
      }
      await refresh();
      toast(featured ? "Featured mark removed." : "Marked as featured.");
    } catch (error) { toast(error.message, "error"); }
    finally { setBusy(false); }
  }

  async function moveToWatchlist() {
    if (busy) return;
    setMenuOpen(false);
    const pin = askForPin();
    if (!pin) return;
    setBusy(true);
    try {
      await archiveService.writeAction("updateMovie", { id: movie.id, status: "watchlist" }, pin);
      await refresh();
      toast("Moved to Watchlist.");
    } catch (error) { toast(error.message, "error"); }
    finally { setBusy(false); }
  }

  const menu = (
    <div ref={popupRef} className={`release-actions-menu ${isPlanned ? "is-floating" : ""}`} style={isPlanned ? { top: menuPosition?.top ?? 0, left: menuPosition?.left ?? 0, visibility: menuPosition ? "visible" : "hidden" } : undefined} role="group" aria-label={`${movie.title} actions`}>
      {isPlanned && <button type="button" onClick={setFeatured}><Star aria-hidden="true" fill={featured ? "currentColor" : "none"} /> {featured ? "Remove featured" : "Mark as featured"}</button>}
      {isPlanned && <button type="button" disabled={!hasTmdb} title={hasTmdb ? "Check TMDB for the latest poster" : "Available for TMDB entries only"} onClick={refreshPoster}><RefreshCw aria-hidden="true" /> Update poster</button>}
      {isPlanned && <button type="button" disabled={!hasTmdb} title={hasTmdb ? "Update the original release date from TMDB" : "Available for TMDB entries only"} onClick={refreshReleaseDate}><CalendarDays aria-hidden="true" /> Update original release date</button>}
      {isPlanned && <button type="button" onClick={moveToWatchlist}><BookmarkPlus aria-hidden="true" /> Move to Watchlist</button>}
      {isPlanned && <button type="button" onClick={() => { setMenuOpen(false); setReReleaseOpen(true); }}><CalendarDays aria-hidden="true" /> {movie.re_release_date ? "Edit re-release date" : "Set re-release date"}</button>}
      {!isPlanned && <button type="button" onClick={() => { setReleaseDate(movie.release_date || ""); setDateOpen(true); setMenuOpen(false); }}><CalendarDays aria-hidden="true" /> Edit original release date</button>}
      {!isPlanned && <button type="button" disabled={!hasTmdb} title={hasTmdb ? "Check TMDB for the latest poster" : "Available for TMDB entries only"} onClick={refreshPoster}><RefreshCw aria-hidden="true" /> Refresh poster</button>}
    </div>
  );

  return (
    <>
      <div className="release-card-actions" ref={menuRef}>
        <button
          ref={triggerRef}
          type="button"
          className="release-actions-trigger"
          aria-label={`Actions for ${movie.title}`}
          aria-expanded={menuOpen}
          disabled={busy}
          onClick={() => { setMenuPosition(null); setMenuOpen((current) => !current); }}
        >
          {busy ? <RefreshCw aria-hidden="true" className="release-spin" /> : <EllipsisVertical aria-hidden="true" />}
        </button>
        {menuOpen && (isPlanned ? createPortal(menu, document.body) : menu)}
      </div>
      {reReleaseOpen && <ReReleaseModal movie={movie} onClose={() => setReReleaseOpen(false)} />}
      {dateOpen && createPortal(
        <Modal title="Edit original release date" busy={busy} onClose={() => setDateOpen(false)} className="release-edit-modal">
          <form onSubmit={saveReleaseDate} className="release-date-form">
            <p>Update the original release date for <strong>{movie.title}</strong>. To plan a re-release, use the separate re-release option.</p>
            <label className="form-field">
              <span>Release date</span>
              <input type="date" value={releaseDate} onChange={(event) => setReleaseDate(event.target.value)} />
            </label>
            <div className="release-date-actions">
              <button type="button" className="secondary-button" disabled={busy} onClick={() => setDateOpen(false)}>Cancel</button>
              <button type="submit" className="primary-button" disabled={busy}>{busy ? "Saving…" : "Save date"}</button>
            </div>
          </form>
        </Modal>,
        document.body,
      )}
    </>
  );
}
