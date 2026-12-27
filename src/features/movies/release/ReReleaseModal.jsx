import { useState } from "react";
import { createPortal } from "react-dom";
import { Modal } from "../../../components/ui/Modal";
import { useArchive } from "../../../context/ArchiveContext";
import { useToast } from "../../../context/ToastContext";
import { archiveService } from "../../../services/archive.service";
import { formatDate } from "../../../utils/formatters";
import { validReleaseDate } from "./release-groups";

export function ReReleaseModal({ movie, onClose }) {
  const { refresh, features } = useArchive();
  const toast = useToast();
  const [date, setDate] = useState(movie.status === "plan" ? movie.re_release_date || "" : "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const alreadyPlanned = movie.status === "plan";

  async function save(nextDate) {
    if (busy) return;
    if (features?.re_release_date !== true) {
      setError("Deploy the latest Apps Script, then refresh the page before saving a re-release.");
      return;
    }
    const pin = archiveService.askForPin();
    if (pin === null) return;
    if (!pin) { setError("PIN is required."); return; }
    setBusy(true);
    setError("");
    try {
      const result = await archiveService.writeAction("updateMovie", {
        id: movie.id,
        ...(nextDate ? { status: "plan" } : {}),
        re_release_date: nextDate || null,
      }, pin);
      if ((result?.movie?.re_release_date || "") !== nextDate) {
        throw new Error("The re-release date was not saved. Deploy the latest Apps Script and try again.");
      }
      await refresh();
      toast(nextDate ? "Re-release added to Planned." : "Re-release date removed.");
      onClose();
    } catch (nextError) {
      setError(nextError.message || "Could not save the re-release date.");
    } finally { setBusy(false); }
  }

  return createPortal(<Modal title="Plan a re-release" busy={busy} onClose={onClose} className="release-edit-modal">
    <form className="release-date-form" onSubmit={(event) => { event.preventDefault(); if (date) save(date); }}>
      <p>Set a cinema re-release date for <strong>{String(movie.title)}</strong>. The original release date stays {formatDate(validReleaseDate(movie.release_date), { fallback: "unknown" })}.</p>
      {!alreadyPlanned && <p>Saving moves this title to Planned. Its watch history stays in your archive.</p>}
      <label className="form-field"><span>Re-release date</span><input type="date" required value={date} disabled={busy} onChange={(event) => setDate(event.target.value)} /></label>
      {error && <p className="wm-field-error" role="alert">{error}</p>}
      <div className="release-date-actions">
        {movie.re_release_date && alreadyPlanned && <button type="button" className="text-button" disabled={busy} onClick={() => save("")}>Remove re-release date</button>}
        <button type="button" className="secondary-button" disabled={busy} onClick={onClose}>Cancel</button>
        <button type="submit" className="primary-button" disabled={busy || !date}>{busy ? "Saving…" : "Save date"}</button>
      </div>
    </form>
  </Modal>, document.body);
}
