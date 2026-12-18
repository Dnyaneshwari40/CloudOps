import mongoose from "mongoose";
import {
  INCIDENT_CATEGORIES,
  INCIDENT_SEVERITIES,
  INCIDENT_STATUSES,
} from "../constants/incidents.js";

const incidentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 120,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 3000,
    },
    category: {
      type: String,
      required: true,
      enum: INCIDENT_CATEGORIES,
    },
    affectedService: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    severity: {
      type: String,
      required: true,
      enum: INCIDENT_SEVERITIES,
      default: "Low",
    },
    status: {
      type: String,
      required: true,
      enum: INCIDENT_STATUSES,
      default: "Open",
    },
    assignee: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    reportedBy: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    resolutionNotes: {
      type: String,
      trim: true,
      maxlength: 3000,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

incidentSchema.index({ status: 1, severity: 1, category: 1, createdAt: -1 });
incidentSchema.index({ assignee: 1, status: 1 });
incidentSchema.index({ title: "text", description: "text" });

const Incident = mongoose.model("Incident", incidentSchema);

export default Incident;
