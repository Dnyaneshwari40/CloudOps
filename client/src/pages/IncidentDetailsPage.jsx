import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import DeleteIncidentDialog from "../components/DeleteIncidentDialog.jsx";
import { EmptyState, ErrorState, LoadingState } from "../components/FeedbackStates.jsx";
import SeverityBadge from "../components/SeverityBadge.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import { useIncident } from "../hooks/useIncidentData.js";
import { formatDate } from "../utils/formatters.js";
import PageHeading from "./PageHeading.jsx";

function Detail({ label, children }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1.5 text-sm font-medium text-slate-800">{children || "—"}</dd>
    </div>
  );
}

export default function IncidentDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { incident, loading, error } = useIncident(id);
  const [incidentToDelete, setIncidentToDelete] = useState(null);

  if (loading) return <LoadingState label="Loading incident..." />;
  if (error) return <ErrorState error={error} />;
  if (!incident) {
    return (
      <EmptyState
        title="Incident not found"
        description="This incident may have been deleted or the link is invalid."
        action={<Link to="/incidents" className="font-semibold text-cyan-800">Back to incidents</Link>}
      />
    );
  }

  return (
    <>
      <PageHeading
        eyebrow={`${incident.category} · ${incident.affectedService}`}
        title={incident.title}
        description={`Reported ${formatDate(incident.createdAt)} · Updated ${formatDate(incident.updatedAt)}`}
        action={
          <div className="flex flex-wrap gap-2">
            <Link
              to={`/incidents/${incident._id}/edit`}
              className="rounded-lg bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Edit incident
            </Link>
            <button
              type="button"
              onClick={() => setIncidentToDelete(incident)}
              className="rounded-lg border border-rose-200 bg-white px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-50"
            >
              Delete
            </button>
          </div>
        }
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 pb-5">
            <SeverityBadge value={incident.severity} />
            <StatusBadge value={incident.status} />
          </div>
          <div className="py-6">
            <h2 className="text-sm font-bold text-slate-900">Incident description</h2>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-700">
              {incident.description}
            </p>
          </div>
          {incident.resolutionNotes && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <h2 className="text-sm font-bold text-emerald-900">
                {incident.status === "Resolved" ? "Resolution notes" : "Previous resolution notes"}
              </h2>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-emerald-900">
                {incident.resolutionNotes}
              </p>
            </div>
          )}
          <dl className="grid gap-x-6 gap-y-6 border-t border-slate-100 pt-6 sm:grid-cols-2">
            <Detail label="Affected service">{incident.affectedService}</Detail>
            <Detail label="Category">{incident.category}</Detail>
            <Detail label="Assignee">{incident.assignee || "Unassigned"}</Detail>
            <Detail label="Reported by">{incident.reportedBy}</Detail>
            <Detail label="Created">{formatDate(incident.createdAt)}</Detail>
            <Detail label="Resolved at">{incident.resolvedAt ? formatDate(incident.resolvedAt) : "Not resolved"}</Detail>
          </dl>
        </section>
        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-bold text-slate-900">Response status</p>
          <div className="mt-4"><StatusBadge value={incident.status} /></div>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {incident.status === "Resolved"
              ? "This incident is resolved. Reopen it from the edit form if the issue returns."
              : incident.status === "In Progress"
                ? "The incident is being investigated. Add resolution notes when resolving it."
                : "This incident is open and awaiting investigation."}
          </p>
          <Link to="/incidents" className="mt-5 inline-flex text-sm font-semibold text-cyan-800 hover:text-cyan-950">
            ← Back to incident list
          </Link>
        </aside>
      </div>
      <DeleteIncidentDialog
        incident={incidentToDelete}
        onClose={() => setIncidentToDelete(null)}
        onDeleted={() => navigate("/incidents", { replace: true })}
      />
    </>
  );
}
