import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Link } from "react-router-dom";
import { EmptyState, ErrorState, LoadingState } from "../components/FeedbackStates.jsx";
import SeverityBadge from "../components/SeverityBadge.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import { useIncidentList, useIncidentStats } from "../hooks/useIncidentData.js";
import { formatDate, formatResolutionTime } from "../utils/formatters.js";
import PageHeading from "./PageHeading.jsx";

const severityColors = {
  Low: "#94a3b8",
  Medium: "#3b82f6",
  High: "#f59e0b",
  Critical: "#e11d48",
};

const categoryColors = ["#0e7490", "#2563eb", "#7c3aed", "#0891b2", "#e11d48", "#64748b"];
const statusColors = {
  Open: "#e11d48",
  "In Progress": "#2563eb",
  Resolved: "#059669",
};

function MetricCard({ label, value, hint, tone, icon }) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-3 text-3xl font-bold tracking-tight text-slate-950">{value}</p>
        </div>
        <div className={`grid h-11 w-11 place-items-center rounded-xl ${tone}`}>
          <span className="text-lg font-bold" aria-hidden="true">{icon}</span>
        </div>
      </div>
      <p className="mt-3 text-xs text-slate-500">{hint}</p>
    </article>
  );
}

function ChartPanel({ title, description, children }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-5">
        <h3 className="font-bold text-slate-950">{title}</h3>
        <p className="mt-1 text-xs text-slate-500">{description}</p>
      </div>
      {children}
    </section>
  );
}

function ChartEmpty({ label }) {
  return (
    <div className="grid h-[250px] place-items-center rounded-xl bg-slate-50 text-sm text-slate-500">
      {label}
    </div>
  );
}

function IncidentSummary({ incident }) {
  return (
    <Link
      to={`/incidents/${incident._id}`}
      className="flex flex-col gap-3 py-4 transition hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between sm:px-2"
    >
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-slate-900">{incident.title}</p>
        <p className="mt-1 text-xs text-slate-500">
          {incident.category} · {incident.affectedService} · {formatDate(incident.createdAt)}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <SeverityBadge value={incident.severity} />
        <StatusBadge value={incident.status} />
      </div>
    </Link>
  );
}

export default function DashboardPage() {
  const { stats, loading, error, refetch } = useIncidentStats();
  const {
    data: recentIncidents,
    loading: incidentsLoading,
    error: incidentsError,
    refetch: refetchIncidents,
  } = useIncidentList({ page: 1, limit: 5, sortBy: "createdAt", sortOrder: "desc" });

  const severityData = stats
    ? Object.entries(stats.severityDistribution).map(([name, value]) => ({ name, value }))
    : [];
  const categoryData = stats
    ? Object.entries(stats.categoryDistribution).map(([name, value]) => ({ name, value }))
    : [];
  const statusData = stats
    ? Object.entries(stats.statusDistribution).map(([name, value]) => ({ name, value }))
    : [];

  return (
    <>
      <PageHeading
        eyebrow="Live operations"
        title="Incident overview"
        description="A clear view of current response activity and service risk."
        action={
          <Link
            to="/incidents/new"
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-slate-950 px-4 text-sm font-semibold text-white shadow-sm hover:bg-slate-800"
          >
            <span className="text-lg leading-none" aria-hidden="true">+</span>
            Report incident
          </Link>
        }
      />

      {error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : loading || !stats ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {["Total incidents", "Open incidents", "In progress", "Resolved", "Critical incidents", "Average resolution time"].map((item) => (
            <div key={item} className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white p-5">
              <div className="h-3 w-32 rounded bg-slate-200" />
              <div className="mt-5 h-8 w-20 rounded bg-slate-200" />
              <div className="mt-4 h-3 w-40 rounded bg-slate-100" />
            </div>
          ))}
        </div>
      ) : (
        <>
          <section aria-label="Incident statistics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <MetricCard
              label="Total Incidents"
              value={stats.total}
              hint="All recorded incidents"
              tone="bg-cyan-50 text-cyan-800"
              icon="∑"
            />
            <MetricCard
              label="Open Incidents"
              value={stats.statusDistribution.Open}
              hint="Awaiting investigation"
              tone="bg-rose-50 text-rose-700"
              icon="!"
            />
            <MetricCard
              label="In Progress"
              value={stats.statusDistribution["In Progress"]}
              hint="Currently being addressed"
              tone="bg-blue-50 text-blue-700"
              icon="↗"
            />
            <MetricCard
              label="Resolved"
              value={stats.statusDistribution.Resolved}
              hint="Successfully closed"
              tone="bg-emerald-50 text-emerald-700"
              icon="✓"
            />
            <MetricCard
              label="Critical Incidents"
              value={stats.severityDistribution.Critical}
              hint="Highest severity"
              tone="bg-rose-50 text-rose-700"
              icon="⚠"
            />
            <MetricCard
              label="Average Resolution Time"
              value={formatResolutionTime(stats.averageResolutionTimeMinutes)}
              hint="Based on resolved incidents"
              tone="bg-violet-50 text-violet-700"
              icon="◷"
            />
          </section>

          <section aria-label="Incident distributions" className="mt-6 grid gap-5 xl:grid-cols-3">
            <ChartPanel title="Severity distribution" description="Incidents grouped by priority level">
              {stats.total === 0 ? <ChartEmpty label="No severity data yet" /> : (
                <div className="relative">
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                      <Pie
                        data={severityData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={62}
                        outerRadius={88}
                        paddingAngle={3}
                        stroke="none"
                      >
                        {severityData.map((item) => (
                          <Cell key={item.name} fill={severityColors[item.name]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend verticalAlign="bottom" height={32} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-x-0 top-[78px] text-center">
                    <p className="text-2xl font-bold text-slate-950">{stats.total}</p>
                    <p className="text-[11px] text-slate-500">incidents</p>
                  </div>
                </div>
              )}
            </ChartPanel>

            <ChartPanel title="Category distribution" description="Affected systems and service areas">
              {stats.total === 0 ? <ChartEmpty label="No category data yet" /> : (
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={categoryData} layout="vertical" margin={{ left: 8, right: 12 }}>
                    <CartesianGrid stroke="#e2e8f0" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} axisLine={false} tickLine={false} />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={82}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#64748b", fontSize: 11 }}
                    />
                    <Tooltip cursor={{ fill: "#f8fafc" }} />
                    <Bar dataKey="value" name="Incidents" radius={[0, 5, 5, 0]} barSize={18}>
                      {categoryData.map((item, index) => (
                        <Cell key={item.name} fill={categoryColors[index % categoryColors.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </ChartPanel>

            <ChartPanel title="Status distribution" description="Current response lifecycle">
              {stats.total === 0 ? <ChartEmpty label="No status data yet" /> : (
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={statusData} margin={{ top: 8, right: 8, left: -20, bottom: 4 }}>
                    <CartesianGrid stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="name"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#64748b", fontSize: 10 }}
                    />
                    <YAxis allowDecimals={false} axisLine={false} tickLine={false} />
                    <Tooltip cursor={{ fill: "#f8fafc" }} />
                    <Bar dataKey="value" name="Incidents" radius={[5, 5, 0, 0]} barSize={34}>
                      {statusData.map((item) => (
                        <Cell key={item.name} fill={statusColors[item.name]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </ChartPanel>
          </section>
        </>
      )}

      <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
          <div>
            <h2 className="font-bold text-slate-950">Recently reported</h2>
            <p className="mt-1 text-xs text-slate-500">Latest incidents from the live register</p>
          </div>
          <Link to="/incidents" className="text-sm font-semibold text-cyan-800 hover:text-cyan-950">
            View all
          </Link>
        </div>
        {incidentsLoading ? (
          <div className="p-4"><LoadingState label="Loading recent incidents..." /></div>
        ) : incidentsError ? (
          <div className="p-4"><ErrorState error={incidentsError} onRetry={refetchIncidents} /></div>
        ) : recentIncidents.length === 0 ? (
          <EmptyState
            title="No incidents have been reported"
            description="When your team records an incident, the latest activity will appear here."
            action={<Link to="/incidents/new" className="text-sm font-semibold text-cyan-800">Report an incident</Link>}
          />
        ) : (
          <div className="divide-y divide-slate-100 px-4 sm:px-6">
            {recentIncidents.map((incident) => (
              <IncidentSummary key={incident._id} incident={incident} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
