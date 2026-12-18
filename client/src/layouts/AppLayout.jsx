import { useState } from "react";
import { Outlet } from "react-router-dom";
import AppHeader from "../components/AppHeader.jsx";
import Sidebar from "../components/Sidebar.jsx";

export default function AppLayout() {
  const [navigationOpen, setNavigationOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        open={navigationOpen}
        onNavigate={() => setNavigationOpen(false)}
      />
      <div className="min-h-screen lg:pl-64">
        <AppHeader onMenuClick={() => setNavigationOpen(true)} />
        <main className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-8 sm:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
