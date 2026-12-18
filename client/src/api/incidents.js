import http from "./http.js";

export async function fetchIncidents(params = {}, signal) {
  const response = await http.get("/incidents", { params, signal });
  return response.data;
}

export async function fetchIncident(id, signal) {
  const response = await http.get(`/incidents/${id}`, { signal });
  return response.data.data;
}

export async function createIncident(input) {
  const response = await http.post("/incidents", input);
  return response.data.data;
}

export async function updateIncident(id, input) {
  const response = await http.put(`/incidents/${id}`, input);
  return response.data.data;
}

export async function deleteIncident(id) {
  await http.delete(`/incidents/${id}`);
}

export async function fetchIncidentStats(signal) {
  const response = await http.get("/incidents/stats", { signal });
  return response.data.data;
}
