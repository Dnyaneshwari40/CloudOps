import { useParams } from "react-router-dom";
import IncidentCreatePage from "./IncidentCreatePage.jsx";

export default function IncidentEditPage() {
  const { id } = useParams();
  return <IncidentCreatePage incidentId={id} />;
}
