import { useState } from "react";
import { Link } from "react-router-dom";
import DeleteIncidentDialog from "../components/DeleteIncidentDialog.jsx";
import { EmptyState, ErrorState, LoadingState } from "../components/FeedbackStates.jsx";
import SeverityBadge from "../components/SeverityBadge.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import { useIncidentList } from "../hooks/useIncidentData.js";
import { formatDate } from "../utils/formatters.js";
import PageHeading from "./PageHeading.jsx";
import {
  INCIDENT_CATEGORIES,
  INCIDENT_SEVERITIES,
  INCIDENT_STATUSES,
} from "../features/incidents/constants.js";

const initialFilters = {
  search: "",
  category: "",
  severity: "",
  status: "",
  page: 1,
  limit: 10,
  sortBy: "createdAt",
  sortOrder: "desc",
};

const selectClass =
  "h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none focus:border-cyan-600 focus:ring-4 focus:ring-cyan-100";

function SortButton({ label, field, filters, onSort }) {
  const active = filters.sortBy === field;
  return (
    <button
      type="button"
      onClick={() => onSort(field)}
      className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-slate-950"
      aria-label={`Sort by ${label}`}
    >
      {label}
      <span className={active ? "text-cyan-700" : "text-slate-300"} aria-hidden="true">
        {active ? (filters.sortOrder === "asc" ? "↑" : "↓") : "↕"}
      </span>
    </button>
  );
}

function IncidentActions({ incident, onDelete }) {
  return (
    <div className="flex items-center justify-end gap-2 whitespace-nowrap">
      <Link
        to={`/incidents/${incident._id}`}
        className="rounded-md px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-950"
      >
        View
      </Link>
      <Link
        to={`/incidents/${incident._id}/edit`}
        className="rounded-md px-2 py-1 text-xs font-semibold text-cyan-800 hover:bg-cyan-50"
      >
        Edit
      </Link>
      <button
        type="button"
        onClick={() => onDelete(incident)}
        className="rounded-md px-2 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
      >
        Delete
      </button>
    </div>
  );
}

export default function IncidentsPage() {
  const [filters, setFilters] = useState(initialFilters);
  const [incidentToDelete, setIncidentToDelete] = useState(null);
  const { data, pagination, loading, error, refetch } = useIncidentList(filters);

  function changeFilter(name, value) {
    setFilters((current) => ({ ...current, [name]: value, page: 1 }));
  }

  function changeSort(field) {
    setFilters((current) => ({
      ...current,
      sortBy: field,
      sortOrder:
        current.sortBy === field && current.sortOrder === "asc" ? "desc" : "asc",
      page: 1,
    }));
  }

  return (
    <>
      <PageHeading
        eyebrow="Incident register"
        title="All incidents"
        description="Search, prioritize, and manage reported service interruptions."
        action={
          <Link
            to="/incidents/new"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-slate-950 px-4 text-sm font-semibold text-white shadow-sm hover:bg-slate-800"
          >
            <span className="text-lg leading-none" aria-hidden="true">+</span>
            New incident
          </Link>
        }
      />

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 lg:flex-row lg:items-center">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Search incidents</span>
            <svg
              viewBox="0 0 24 24"
              className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-4-4" />
            </svg>
            <input
              value={filters.search}
              onChange={(event) => changeFilter("search", event.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 pl-9 pr-3 text-sm outline-none placeholder:text-slate-400 focus:border-cyan-600 focus:ring-4 focus:ring-cyan-100 lg:max-w-sm"
              placeholder="Search title or description..."
              maxLength={200}
            />
          </label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:flex">
            <select
              aria-label="Filter by category"
              value={filters.category}
              onChange={(event) => changeFilter("category", event.target.value)}
              className={selectClass}
            >
              <option value="">All categories</option>
              {INCIDENT_CATEGORIES.map((category) => <option key={category}>{category}</option>)}
            </select>
            <select
              aria-label="Filter by severity"
              value={filters.severity}
              onChange={(event) => changeFilter("severity", event.target.value)}
              className={selectClass}
            >
              <option value="">All severities</option>
              {INCIDENT_SEVERITIES.map((severity) => <option key={severity}>{severity}</option>)}
            </select>
            <select
              aria-label="Filter by status"
              value={filters.status}
              onChange={(event) => changeFilter("status", event.target.value)}
              className={`${selectClass} col-span-2 sm:col-span-1`}
            >
              <option value="">All statuses</option>
              {INCIDENT_STATUSES.map((status) => <option key={status}>{status}</option>)}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="p-4"><LoadingState label="Loading incidents..." /></div>
        ) : error ? (
          <div className="p-4"><ErrorState error={error} onRetry={refetch} /></div>
        ) : data.length === 0 ? (
          <EmptyState
            title={filters.search || filters.category || filters.severity || filters.status
              ? "No matching incidents"
              : "No incidents yet"}
            description={filters.search || filters.category || filters.severity || filters.status
              ? "Try adjusting or clearing your filters."
              : "Create your first incident to start tracking service health."}
            action={!filters.search && !filters.category && !filters.severity && !filters.status ? (
              <Link to="/incidents/new" className="text-sm font-semibold text-cyan-800 hover:text-cyan-950">
                Create an incident
              </Link>
            ) : undefined}
          />
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th scope="col" className="px-5 py-3.5">
                      <SortButton label="Incident" field="title" filters={filters} onSort={changeSort} />
                    </th>
                    <th scope="col" className="px-4 py-3.5">Category / service</th>
                    <th scope="col" className="px-4 py-3.5">
                      <SortButton label="Severity" field="severity" filters={filters} onSort={changeSort} />
                    </th>
                    <th scope="col" className="px-4 py-3.5">
                      <SortButton label="Status" field="status" filters={filters} onSort={changeSort} />
                    </th>
                    <th scope="col" className="px-4 py-3.5">Assignee</th>
                    <th scope="col" className="px-4 py-3.5">
                      <SortButton label="Updated" field="updatedAt" filters={filters} onSort={changeSort} />
                    </th>
                    <th scope="col" className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.map((incident) => (
                    <tr key={incident._id} className="hover:bg-slate-50/70">
                      <td className="max-w-[260px] px-5 py-4">
                        <Link to={`/incidents/${incident._id}`} className="block truncate font-semibold text-slate-900 hover:text-cyan-800">
                          {incident.title}
                        </Link>
                        <p className="mt-1 truncate text-xs text-slate-500">{incident.description}</p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-medium text-slate-800">{incident.category}</p>
                        <p className="mt-1 text-xs text-slate-500">{incident.affectedService}</p>
                      </td>
                      <td className="px-4 py-4"><SeverityBadge value={incident.severity} /></td>
                      <td className="px-4 py-4"><StatusBadge value={incident.status} /></td>
                      <td className="px-4 py-4 text-slate-600">{incident.assignee || "Unassigned"}</td>
                      <td className="whitespace-nowrap px-4 py-4 text-xs text-slate-500">{formatDate(incident.updatedAt)}</td>
                      <td className="px-4 py-4">
                        <IncidentActions incident={incident} onDelete={setIncidentToDelete} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-slate-100 md:hidden">
              {data.map((incident) => (
                <article key={incident._id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <Link to={`/incidents/${incident._id}`} className="font-semibold text-slate-900">
                      {incident.title}
                    </Link>
                    <SeverityBadge value={incident.severity} />
                  </div>
                  <p className="line-clamp-2 text-sm text-slate-600">{incident.description}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge value={incident.status} />
                    <span className="text-xs text-slate-500">{incident.category} · {incident.affectedService}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
                    <span className="text-xs text-slate-500">{incident.assignee || "Unassigned"} · {formatDate(incident.updatedAt)}</span>
                    <IncidentActions incident={incident} onDelete={setIncidentToDelete} />
                  </div>
                </article>
              ))}
            </div>
          </>
        )}

        <footer className="flex flex-col gap-3 border-t border-slate-200 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <p className="text-xs text-slate-500" aria-live="polite">
            {pagination.total === 0
              ? "No incidents to show"
              : `Showing ${(pagination.page - 1) * pagination.limit + 1}–${Math.min(
                  pagination.page * pagination.limit,
                  pagination.total,
                )} of ${pagination.total} incidents`}
          </p>
          <div className="flex items-center justify-between gap-2 sm:justify-end">
            <label className="flex items-center gap-2 text-xs text-slate-500">
              Rows
              <select
                aria-label="Rows per page"
                className="h-9 rounded-lg border border-slate-300 bg-white px-2 text-sm text-slate-700"
                value={filters.limit}
                onChange={(event) => setFilters((current) => ({
                  ...current,
                  limit: Number(event.target.value),
                  page: 1,
                }))}
              >
                {[10, 25, 50].map((limit) => <option key={limit} value={limit}>{limit}</option>)}
              </select>
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={loading || filters.page <= 1}
                onClick={() => setFilters((current) => ({ ...current, page: current.page - 1 }))}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>
              <span className="self-center text-xs text-slate-500">
                Page {pagination.page} of {Math.max(pagination.totalPages, 1)}
              </span>
              <button
                type="button"
                disabled={loading || filters.page >= pagination.totalPages}
                onClick={() => setFilters((current) => ({ ...current, page: current.page + 1 }))}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </footer>
      </section>

      <DeleteIncidentDialog
        incident={incidentToDelete}
        onClose={() => setIncidentToDelete(null)}
        onDeleted={() => {
          setIncidentToDelete(null);
          if (data.length === 1 && filters.page > 1) {
            setFilters((current) => ({ ...current, page: current.page - 1 }));
          } else {
            refetch();
          }
        }}
      />
    </>
  );
}
