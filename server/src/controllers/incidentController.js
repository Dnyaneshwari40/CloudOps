import {
  createIncident,
  deleteIncident,
  getIncident,
  getIncidentStats,
  listIncidents,
  updateIncident,
} from "../services/incidentService.js";

export async function list(request, response) {
  const result = await listIncidents(request.validated.query);
  response.json({ success: true, ...result });
}

export async function create(request, response) {
  const incident = await createIncident(request.validated.body);
  response.status(201).json({ success: true, data: incident });
}

export async function read(request, response) {
  const incident = await getIncident(request.validated.params.id);
  response.json({ success: true, data: incident });
}

export async function update(request, response) {
  const incident = await updateIncident(
    request.validated.params.id,
    request.validated.body,
  );
  response.json({ success: true, data: incident });
}

export async function remove(request, response) {
  await deleteIncident(request.validated.params.id);
  response.status(204).end();
}

export async function stats(_request, response) {
  const data = await getIncidentStats();
  response.json({ success: true, data });
}
