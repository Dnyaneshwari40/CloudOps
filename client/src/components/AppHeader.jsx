import { useLocation } from "react-router-dom";

const pageTitles = [
  ["/incidents/new", "Create incident"],
  ["/incidents/", "Incident details"],
  ["/incidents", "Incidents"],
  ["/", "Overview"],
];

export default function AppHeader({ onMenuClick }) {
  const { pathname } = useLocation();
  const title =
    pathname.endsWith("/edit")
      ? "Edit incident"
      : pageTitles.find(([path]) =>
          path === "/" ? pathname === "/" : pathname.startsWith(path),
        )?.[1] ?? "Overview";

  return (
    <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Open navigation"
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
          onClick={onMenuClick}
        >
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <div>
          <p className="text-xs font-medium text-slate-500">Operations workspace</p>
          <h1 className="text-lg font-semibold text-slate-900">{title}</h1>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span className="hidden items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 sm:inline-flex">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          Incident response
        </span>
        <div className="grid h-10 w-10 place-items-center rounded-full bg-slate-900 text-sm font-semibold text-white">
          CO
        </div>
      </div>
    </header>
  );
}
