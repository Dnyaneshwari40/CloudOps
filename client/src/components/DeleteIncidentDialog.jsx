import { useEffect, useState } from "react";
import { deleteIncident } from "../api/incidents.js";
import { useToast } from "./ToastProvider.jsx";

export default function DeleteIncidentDialog({ incident, onClose, onDeleted }) {
  const [deleting, setDeleting] = useState(false);
  const notify = useToast();

  useEffect(() => {
    if (!incident) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !deleting) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [incident, deleting, onClose]);

  if (!incident) return null;

  async function handleDelete() {
    setDeleting(true);
    try {
      await deleteIncident(incident._id);
      notify("Incident deleted.");
      onDeleted();
    } catch (error) {
      notify(error.message, "error");
      setDeleting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[60] grid place-items-center bg-slate-950/50 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !deleting) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-dialog-title"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="grid h-11 w-11 place-items-center rounded-full bg-rose-50 text-rose-700">
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M4 7h16M10 11v6M14 11v6M5 7l1 14h12l1-14M9 7V4h6v3" />
          </svg>
        </div>
        <h2 id="delete-dialog-title" className="mt-4 text-lg font-bold text-slate-950">
          Delete this incident?
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          <span className="font-semibold">{incident.title}</span> will be permanently
          removed. This action cannot be undone.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            disabled={deleting}
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={handleDelete}
            className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
          >
            {deleting ? "Deleting..." : "Delete incident"}
          </button>
        </div>
      </section>
    </div>
  );
}
