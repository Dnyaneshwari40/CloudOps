import { useParams } from "react-router-dom";
import { ErrorState, LoadingState } from "../components/FeedbackStates.jsx";
import IncidentForm from "../features/incidents/IncidentForm.jsx";
import { useIncident } from "../hooks/useIncidentData.js";
import PageHeading from "./PageHeading.jsx";

export default function IncidentCreatePage({ incidentId: explicitIncidentId }) {
  const { id: routeId } = useParams();
  const incidentId = explicitIncidentId ?? routeId;
  const { incident, loading, error } = useIncident(incidentId ?? "");
  const isEditing = Boolean(incidentId);

  if (isEditing && loading) return <LoadingState label="Loading incident..." />;
  if (isEditing && error) return <ErrorState error={error} />;
  if (isEditing && !incident) return <ErrorState error={{ message: "Incident not found." }} />;

  return (
    <>
      <PageHeading
        eyebrow={isEditing ? "Update record" : "New report"}
        title={isEditing ? "Edit incident" : "Create incident"}
        description={isEditing
          ? "Update the response details or move this incident through its lifecycle."
          : "Capture the impact and route the issue to the right owner."}
      />
      <IncidentForm incident={incident} />
    </>
  );
}
