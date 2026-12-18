import { z } from "zod";
import {
  INCIDENT_CATEGORIES,
  INCIDENT_SEVERITIES,
  INCIDENT_SORT_FIELDS,
  INCIDENT_STATUSES,
} from "../constants/incidents.js";

const title = z.string().trim().min(5).max(120);
const description = z.string().trim().min(10).max(3000);
const category = z.enum(INCIDENT_CATEGORIES);
const affectedService = z.string().trim().min(1).max(100);
const severity = z.enum(INCIDENT_SEVERITIES);
const reportedBy = z.string().trim().min(2).max(100);

export const createIncidentSchema = z
  .object({
    title,
    description,
    category,
    affectedService,
    severity: severity.default("Low"),
    assignee: z.string().trim().max(100).optional(),
    reportedBy,
  })
  .strict();

export const updateIncidentSchema = z
  .object({
    title,
    description,
    category,
    affectedService,
    severity,
    status: z.enum(INCIDENT_STATUSES).optional(),
    assignee: z.string().trim().max(100).optional(),
    reportedBy,
    resolutionNotes: z.string().trim().max(3000).optional(),
  })
  .strict();

export const incidentIdSchema = z.object({
  id: z.string().regex(/^[0-9a-f]{24}$/i, "Invalid incident ID."),
});

export const incidentListQuerySchema = z
  .object({
    page: z.coerce.number().int().positive().max(1_000_000).default(1),
    limit: z.coerce.number().int().positive().max(50).default(10),
    search: z.string().trim().min(1).max(200).optional(),
    category: z.enum(INCIDENT_CATEGORIES).optional(),
    severity: z.enum(INCIDENT_SEVERITIES).optional(),
    status: z.enum(INCIDENT_STATUSES).optional(),
    assignee: z.string().trim().max(100).optional(),
    sortBy: z.enum(INCIDENT_SORT_FIELDS).default("createdAt"),
    sortOrder: z.enum(["asc", "desc"]).default("desc"),
  })
  .strict();
