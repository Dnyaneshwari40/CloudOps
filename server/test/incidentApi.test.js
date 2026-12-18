import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import request from "supertest";
import { MongoMemoryServer } from "mongodb-memory-server";
import app from "../src/app.js";
import Incident from "../src/models/Incident.js";

let mongo;

const incidentInput = (overrides = {}) => ({
  title: "Database unavailable",
  description: "The primary database is not accepting connections.",
  category: "Database",
  affectedService: "billing-api",
  severity: "High",
  reportedBy: "on-call",
  ...overrides,
});

async function createIncident(overrides = {}) {
  const response = await request(app)
    .post("/api/incidents")
    .send(incidentInput(overrides));
  expect(response.status).toBe(201);
  return response.body.data;
}

beforeAll(async () => {
  mongo = await MongoMemoryServer.create({
    instance: {
      launchTimeout: 120000
    }
  });

  await mongoose.connect(mongo.getUri());
}, 1200000);

beforeEach(async () => {
  await Incident.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();

  if (mongo) {
    await mongo.stop();
  }
}, 60000);

describe("incident API", () => {
  it("creates incidents as Open and applies the default severity", async () => {
    const response = await request(app)
      .post("/api/incidents")
      .send(incidentInput({ severity: undefined }));

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      category: "Database",
      affectedService: "billing-api",
      severity: "Low",
      status: "Open",
      resolvedAt: null,
    });
  });

  it("requires a category and affected service", async () => {
    const response = await request(app)
      .post("/api/incidents")
      .send(incidentInput({ category: undefined, affectedService: " " }));

    expect(response.status).toBe(400);
    expect(response.body.errors).toHaveProperty("category");
    expect(response.body.errors).toHaveProperty("affectedService");
  });

  it("validates category filters, page bounds, limit caps, and sortable fields", async () => {
    for (const query of [
      "category=Unknown",
      "page=0",
      "limit=51",
      "sortBy=__proto__",
      "sortOrder=sideways",
    ]) {
      const response = await request(app).get(`/api/incidents?${query}`);
      expect(response.status).toBe(400);
    }

    const defaults = await request(app).get("/api/incidents");
    expect(defaults.status).toBe(200);
    expect(defaults.body).toMatchObject({
      success: true,
      data: [],
      pagination: {
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0,
      },
    });
  });

  it("filters by category and safely searches titles and descriptions", async () => {
    await createIncident({ title: "Database timeout" });
    await createIncident({
      title: "Network packet loss",
      category: "Network",
      affectedService: "edge-router",
    });

    const filtered = await request(app).get("/api/incidents?category=Database");
    expect(filtered.status).toBe(200);
    expect(filtered.body.data).toHaveLength(1);
    expect(filtered.body.data[0].category).toBe("Database");

    const literalSearch = await request(app).get("/api/incidents?search=.*");
    expect(literalSearch.status).toBe(200);
    expect(literalSearch.body.data).toHaveLength(0);
  });

  it("paginates and sorts using validated query values", async () => {
    await createIncident({ title: "Incident Charlie" });
    await createIncident({ title: "Incident Alpha" });
    await createIncident({ title: "Incident Bravo" });

    const response = await request(app).get(
      "/api/incidents?page=2&limit=1&sortBy=title&sortOrder=asc",
    );

    expect(response.status).toBe(200);
    expect(response.body.data.map((incident) => incident.title)).toEqual([
      "Incident Bravo",
    ]);
    expect(response.body.pagination).toMatchObject({
      page: 2,
      limit: 1,
      total: 3,
      totalPages: 3,
    });
  });

  it("supports CRUD and enforces the incident lifecycle", async () => {
    const created = await createIncident();
    const invalidId = await request(app).get("/api/incidents/not-an-objectid");
    expect(invalidId.status).toBe(400);

    const read = await request(app).get(`/api/incidents/${created._id}`);
    expect(read.status).toBe(200);
    expect(read.body.data.title).toBe(created.title);

    const fields = incidentInput();
    const inProgress = await request(app)
      .put(`/api/incidents/${created._id}`)
      .send({ ...fields, status: "In Progress" });
    expect(inProgress.status).toBe(200);
    expect(inProgress.body.data.status).toBe("In Progress");

    const directResolve = await request(app)
      .put(`/api/incidents/${created._id}`)
      .send({ ...fields, status: "Resolved", resolutionNotes: "Fixed" });
    expect(directResolve.status).toBe(200);
    expect(directResolve.body.data.status).toBe("Resolved");
    expect(directResolve.body.data.resolutionNotes).toBe("Fixed");
    expect(directResolve.body.data.resolvedAt).toBeTruthy();

    const reopened = await request(app)
      .put(`/api/incidents/${created._id}`)
      .send({ ...fields, status: "Open" });
    expect(reopened.status).toBe(200);
    expect(reopened.body.data.status).toBe("Open");
    expect(reopened.body.data.resolvedAt).toBeNull();
    expect(reopened.body.data.resolutionNotes).toBe("Fixed");

    const deleted = await request(app).delete(`/api/incidents/${created._id}`);
    expect(deleted.status).toBe(204);
    const missing = await request(app).get(`/api/incidents/${created._id}`);
    expect(missing.status).toBe(404);
  });

  it("requires resolution notes and rejects unsupported transitions", async () => {
    const created = await createIncident();
    const fields = incidentInput();

    const directResolve = await request(app)
      .put(`/api/incidents/${created._id}`)
      .send({ ...fields, status: "Resolved", resolutionNotes: "Fixed" });
    expect(directResolve.status).toBe(409);

    const resolveWithoutNotes = await request(app)
      .put(`/api/incidents/${created._id}`)
      .send({ ...fields, status: "In Progress" });
    expect(resolveWithoutNotes.status).toBe(200);

    const missingNotes = await request(app)
      .put(`/api/incidents/${created._id}`)
      .send({ ...fields, status: "Resolved", resolutionNotes: " " });
    expect(missingNotes.status).toBe(400);
    expect(missingNotes.body.errors).toHaveProperty("resolutionNotes");

    const invalidTransition = await request(app)
      .put(`/api/incidents/${created._id}`)
      .send({ ...fields, status: "Open" });
    expect(invalidTransition.status).toBe(409);
  });

  it("routes stats before the incident ID route and returns distributions", async () => {
    const first = await createIncident();
    await createIncident({
      category: "Network",
      affectedService: "edge-router",
      severity: "Critical",
    });

    await request(app)
      .put(`/api/incidents/${first._id}`)
      .send({
        ...incidentInput(),
        status: "In Progress",
      });
    await request(app)
      .put(`/api/incidents/${first._id}`)
      .send({
        ...incidentInput(),
        status: "Resolved",
        resolutionNotes: "Database recovered.",
      });

    const response = await request(app).get("/api/incidents/stats");

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      total: 2,
      statusDistribution: { Open: 1, "In Progress": 0, Resolved: 1 },
      severityDistribution: { Low: 0, Medium: 0, High: 1, Critical: 1 },
      categoryDistribution: {
        Server: 0,
        Database: 1,
        Network: 1,
        Application: 0,
        Security: 0,
        Other: 0,
      },
    });
    expect(response.body.data.averageResolutionTimeMinutes).toEqual(
      expect.any(Number),
    );
    expect(response.body.data.averageResolutionTimeMinutes).toBeGreaterThanOrEqual(
      0,
    );
  });
});
