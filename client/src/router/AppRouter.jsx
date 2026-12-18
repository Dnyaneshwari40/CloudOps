import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { LoadingState } from "../components/FeedbackStates.jsx";
import AppLayout from "../layouts/AppLayout.jsx";
import IncidentCreatePage from "../pages/IncidentCreatePage.jsx";
import IncidentDetailsPage from "../pages/IncidentDetailsPage.jsx";
import IncidentEditPage from "../pages/IncidentEditPage.jsx";
import IncidentsPage from "../pages/IncidentsPage.jsx";

const DashboardPage = lazy(() => import("../pages/DashboardPage.jsx"));

export default function AppRouter() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route
          index
          element={
            <Suspense fallback={<LoadingState label="Loading dashboard..." />}>
              <DashboardPage />
            </Suspense>
          }
        />
        <Route path="incidents" element={<IncidentsPage />} />
        <Route path="incidents/new" element={<IncidentCreatePage />} />
        <Route path="incidents/:id" element={<IncidentDetailsPage />} />
        <Route path="incidents/:id/edit" element={<IncidentEditPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
