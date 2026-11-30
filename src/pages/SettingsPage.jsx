import { useState } from "react";
import { useArchive } from "../context/ArchiveContext";
import { useToast } from "../context/ToastContext";
import { archiveService } from "../services/archive.service";
import { LoadingState, ErrorState } from "../components/ui/States";
import { normalizeRatingMode } from "../features/rating/rating.util";
import { formatRating } from "../utils/formatters";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import "../features/rating/rating.css";

const choices = [
  { id: "detail", title: "Detailed", description: "Show the original rating as entered." },
  { id: "half", title: "Half points", description: "Round down to the nearest 0.5." },
  { id: "whole", title: "Whole numbers", description: "Round down to a whole number." },
];

export default function SettingsPage() {
  useDocumentTitle("Settings");
  const { settings, loading, error, refresh, applySettings } = useArchive();
  const toast = useToast();
  const [choice, setChoice] = useState(null);
  const [busy, setBusy] = useState(false);
  const saved = normalizeRatingMode(settings?.rating_display);
  const selected = choice ?? saved;

  async function save(event) {
    event.preventDefault();
    if (busy || selected === saved) return;
    const pin = archiveService.askForPin();
    if (pin === null) return;
    if (!pin) { toast("PIN is required.", "error"); return; }
    setBusy(true);
    try {
      const result = await archiveService.writeAction("updateSettings", { rating_display: selected }, pin);
      if (result?.rating_display !== selected) throw new Error("The server did not save this setting. Deploy the updated Apps Script and try again.");
      applySettings(result);
      setChoice(null);
      await refresh();
      toast("Rating display saved.");
    } catch (nextError) { toast(nextError.message, "error"); }
    finally { setBusy(false); }
  }

  return <main className="rating-settings-page page-shell">
    <header className="rating-settings-heading"><p className="eyebrow">MAKE IT YOURS</p><h1>Settings<span style={{ color: "var(--accent)" }}>.</span></h1><p>Choose how your ratings appear across Seenetrica.</p></header>
    {loading ? <LoadingState>Loading settings…</LoadingState> : error ? <ErrorState>Settings could not be loaded.</ErrorState> : <form className="rating-settings-section" onSubmit={save}>
      <h2>Rating display</h2><p>Your original rating stays the same. This setting syncs across your devices.</p>
      <fieldset className="rating-settings-choices" disabled={busy}><legend className="sr-only">Rating display style</legend>
        {choices.map((item) => <label className={`rating-settings-choice ${selected === item.id ? "is-selected" : ""}`} key={item.id}>
          <input type="radio" name="rating-display" value={item.id} checked={selected === item.id} onChange={() => setChoice(item.id)} />
          <span><strong>{item.title}</strong><small>{item.description}</small></span><b>{formatRating(9.7, item.id)}</b>
        </label>)}
      </fieldset>
      <button className="primary-button" type="submit" disabled={busy || selected === saved}>{busy ? "Saving…" : "Save settings"}</button>
    </form>}
  </main>;
}
