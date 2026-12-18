import Incident from "../models/Incident.js";
import AppError from "../utils/AppError.js";
import {
  INCIDENT_CATEGORIES,
  INCIDENT_SEVERITIES,
  INCIDENT_STATUSES,
} from "../constants/incidents.js";

const allowedTransitions = {
  Open: ["In Progress"],
  "In Progress": ["Resolved"],
  Resolved: ["Open"],
};

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function listIncidents(query) {
  const filter = {};
  for (const field of ["category", "severity", "status", "assignee"]) {
    if (query[field] !== undefined) filter[field] = query[field];
  }
  if (query.search) {
    const search = new RegExp(escapeRegex(query.search), "i");
    filter.$or = [{ title: search }, { description: search }];
  }

  const direction = query.sortOrder === "asc" ? 1 : -1;
  const sort = { [query.sortBy]: direction, _id: direction };
  const skip = (query.page - 1) * query.limit;
  const [data, total] = await Promise.all([
    Incident.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(query.limit)
      .lean(),
    Incident.countDocuments(filter),
  ]);

  return {
    data,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
}

export async function createIncident(input) {
  const incident = await Incident.create({ ...input, status: "Open" });
  return incident;
}

export async function getIncident(id) {
  const incident = await Incident.findById(id);
  if (!incident) throw new AppError("Incident not found.", 404);
  return incident;
}

export async function updateIncident(id, input) {
  const incident = await getIncident(id);
  const nextStatus = input.status ?? incident.status;

  if (nextStatus !== incident.status) {
    const allowed = allowedTransitions[incident.status] ?? [];
    if (!allowed.includes(nextStatus)) {
      throw new AppError(
        `Cannot transition incident from ${incident.status} to ${nextStatus}.`,
        409,
      );
    }
  }

  if (nextStatus === "Resolved") {
    const resolutionNotes =
      input.resolutionNotes ?? incident.resolutionNotes ?? "";
    if (!resolutionNotes.trim()) {
      throw new AppError("Resolution notes are required to resolve an incident.", 400, {
        resolutionNotes: "Resolution notes are required.",
      });
    }
    incident.resolutionNotes = resolutionNotes.trim();
    if (incident.status !== "Resolved") {
      incident.resolvedAt = new Date();
    }
  } else if (input.resolutionNotes !== undefined) {
    incident.resolutionNotes = input.resolutionNotes;
  }

  if (incident.status === "Resolved" && nextStatus === "Open") {
    incident.resolvedAt = null;
  }

  for (const field of [
    "title",
    "description",
    "category",
    "affectedService",
    "severity",
    "assignee",
    "reportedBy",
  ]) {
    if (input[field] !== undefined) incident[field] = input[field];
  }
  incident.status = nextStatus;

  await incident.save();
  return incident;
}

export async function deleteIncident(id) {
  const incident = await Incident.findByIdAndDelete(id);
  if (!incident) throw new AppError("Incident not found.", 404);
}

function distribution(records, values) {
  const counts = Object.fromEntries(values.map((value) => [value, 0]));
  for (const record of records) counts[record._id] = record.count;
  return counts;
}

export async function getIncidentStats() {
  const [total, statusRecords, severityRecords, categoryRecords, resolutionRecords] =
    await Promise.all([
      Incident.countDocuments(),
      Incident.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      Incident.aggregate([
        { $group: { _id: "$severity", count: { $sum: 1 } } },
      ]),
      Incident.aggregate([
        { $group: { _id: "$category", count: { $sum: 1 } } },
      ]),
      Incident.aggregate([
        {
          $match: {
            status: "Resolved",
            resolvedAt: { $type: "date" },
            createdAt: { $type: "date" },
          },
        },
        {
          $group: {
            _id: null,
            averageMinutes: {
              $avg: { $divide: [{ $subtract: ["$resolvedAt", "$createdAt"] }, 60000] },
            },
          },
        },
      ]),
    ]);

  return {
    total,
    statusDistribution: distribution(statusRecords, INCIDENT_STATUSES),
    severityDistribution: distribution(severityRecords, INCIDENT_SEVERITIES),
    categoryDistribution: distribution(categoryRecords, INCIDENT_CATEGORIES),
    averageResolutionTimeMinutes:
      resolutionRecords.length > 0
        ? Math.round(resolutionRecords[0].averageMinutes * 100) / 100
        : null,
  };
}
