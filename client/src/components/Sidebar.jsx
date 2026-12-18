import { NavLink } from "react-router-dom";

const links = [
  { to: "/", label: "Overview", icon: "M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z" },
  {
    to: "/incidents",
    label: "Incidents",
    icon: "M12 9v4m0 4h.01M10.3 3.9 1.8 18.5A1.7 1.7 0 0 0 3.3 21h17.4a1.7 1.7 0 0 0 1.5-2.5L13.7 3.9a2 2 0 0 0-3.4 0z",
  },
];

export default function Sidebar({ open, onNavigate }) {
  return (
    <>
      {open && (
        <button
          aria-label="Close navigation"
          className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden"
          onClick={onNavigate}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-800 bg-slate-950 text-slate-100 transition-transform lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-20 items-center gap-3 border-b border-slate-800 px-6">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-cyan-400 text-slate-950">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" aria-hidden="true">
              <path
                d="M4 13.5h5L12 5l3 14 2.5-5.5H21"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight">CloudOps</p>
            <p className="text-xs text-slate-400">Incident center</p>
          </div>
        </div>
        <nav className="space-y-1 px-3 py-6" aria-label="Main navigation">
          <p className="px-3 pb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Workspace
          </p>
          {links.map(({ to, label, icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? "bg-slate-800 text-white"
                    : "text-slate-400 hover:bg-slate-900 hover:text-slate-100"
                }`
              }
            >
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d={icon} />
              </svg>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto border-t border-slate-800 p-5">
          <div className="rounded-xl bg-slate-900 p-4">
            <p className="text-xs font-semibold text-slate-200">Operations ready</p>
            <p className="mt-1 text-xs leading-5 text-slate-400">
              Track incidents and restore service with confidence.
            </p>
          </div>
          <p className="mt-4 text-xs text-slate-500">CloudOps · Incident Management</p>
        </div>
      </aside>
    </>
  );
}
