import { MemoryRouter } from "react-router-dom";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import DashboardPage from "../src/pages/DashboardPage.jsx";
import IncidentsPage from "../src/pages/IncidentsPage.jsx";
import IncidentForm from "../src/features/incidents/IncidentForm.jsx";
import ToastProvider from "../src/components/ToastProvider.jsx";
import http from "../src/api/http.js";

vi.mock("../src/api/http.js", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

function renderWithProviders(element) {
  return render(
    <MemoryRouter>
      <ToastProvider>{element}</ToastProvider>
    </MemoryRouter>,
  );
}

function incident(overrides = {}) {
  return {
    _id: "incident-1",
    title: "Database unavailable",
    description: "The primary database is not accepting connections.",
    category: "Database",
    affectedService: "billing-api",
    severity: "High",
    status: "Open",
    assignee: "platform",
    reportedBy: "on-call",
    resolutionNotes: "",
    resolvedAt: null,
    createdAt: "2026-12-18T10:00:00.000Z",
    updatedAt: "2026-12-18T10:00:00.000Z",
    ...overrides,
  };
}

function mockApi({ incidents = [], stats, total } = {}) {
  const dashboardStats = stats ?? {
    total: incidents.length,
    statusDistribution: { Open: 0, "In Progress": 0, Resolved: 0 },
    severityDistribution: { Low: 0, Medium: 0, High: 0, Critical: 0 },
    categoryDistribution: {
      Server: 0,
      Database: 0,
      Network: 0,
      Application: 0,
      Security: 0,
      Other: 0,
    },
    averageResolutionTimeMinutes: null,
  };

  http.get.mockImplementation((url, { params = {} } = {}) => {
    if (url === "/incidents/stats") {
      return Promise.resolve({ data: { data: dashboardStats } });
    }

    let rows = incidents;
    if (params.search) {
      const search = params.search.toLowerCase();
      rows = rows.filter(
        (item) =>
          item.title.toLowerCase().includes(search) ||
          item.description.toLowerCase().includes(search),
      );
    }
    if (params.category) rows = rows.filter((item) => item.category === params.category);
    if (params.severity) rows = rows.filter((item) => item.severity === params.severity);
    if (params.status) rows = rows.filter((item) => item.status === params.status);
    if (params.sortBy) {
      rows = [...rows].sort((left, right) => {
        const order = String(left[params.sortBy]).localeCompare(String(right[params.sortBy]));
        return params.sortOrder === "asc" ? order : -order;
      });
    }

    const page = Number(params.page ?? 1);
    const limit = Number(params.limit ?? 10);
    const totalCount = total ?? rows.length;
    return Promise.resolve({
      data: {
        data: rows.slice((page - 1) * limit, page * limit),
        pagination: {
          page,
          limit,
          total: totalCount,
          totalPages: Math.ceil(totalCount / limit),
        },
      },
    });
  });
}

const sampleStats = {
  total: 7,
  statusDistribution: { Open: 2, "In Progress": 3, Resolved: 2 },
  severityDistribution: { Low: 1, Medium: 2, High: 3, Critical: 1 },
  categoryDistribution: {
    Server: 1,
    Database: 2,
    Network: 1,
    Application: 1,
    Security: 1,
    Other: 1,
  },
  averageResolutionTimeMinutes: 90,
};

describe("incident frontend", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockApi();
    http.post.mockResolvedValue({ data: { data: incident({ _id: "new-incident" }) } });
    http.put.mockResolvedValue({ data: { data: incident({ status: "Resolved" }) } });
    http.delete.mockResolvedValue({ data: undefined });
  });

  it("renders dashboard metrics and chart sections from API statistics", async () => {
    mockApi({ stats: sampleStats });

    renderWithProviders(<DashboardPage />);

    const metrics = await screen.findByRole("region", { name: "Incident statistics" });
    await waitFor(() =>
      expect(within(metrics).getByText("7")).toBeInTheDocument(),
    );
    expect(within(metrics).getByText("7")).toBeInTheDocument();
    expect(within(metrics).getAllByText("2", { exact: true })).toHaveLength(2);
    expect(within(metrics).getByText("3")).toBeInTheDocument();
    expect(within(metrics).getByText("1.5 hr")).toBeInTheDocument();
    expect(screen.getByText("Severity distribution")).toBeInTheDocument();
    expect(screen.getByText("Category distribution")).toBeInTheDocument();
    expect(screen.getByText("Status distribution")).toBeInTheDocument();
  });

  it("creates an incident with required fields and no client-supplied status", async () => {
    const user = userEvent.setup();
    renderWithProviders(<IncidentForm />);

    expect(screen.getByLabelText(/Category/)).toBeRequired();
    expect(screen.getByLabelText(/Affected service/)).toBeRequired();
    await user.type(screen.getByLabelText(/Incident title/), "Database outage");
    await user.type(screen.getByLabelText(/Description/), "Primary database is unavailable.");
    await user.selectOptions(screen.getByLabelText(/Category/), "Database");
    await user.type(screen.getByLabelText(/Affected service/), "billing-api");
    await user.type(screen.getByLabelText(/Reported by/), "on-call");
    await user.click(screen.getByRole("button", { name: "Create incident" }));

    await waitFor(() => expect(http.post).toHaveBeenCalledOnce());
    expect(http.post).toHaveBeenCalledWith(
      "/incidents",
      expect.objectContaining({
        title: "Database outage",
        category: "Database",
        affectedService: "billing-api",
        severity: "Low",
        reportedBy: "on-call",
      }),
    );
    expect(http.post.mock.calls[0][1]).not.toHaveProperty("status");
  });

  it("requires resolution notes before transitioning In Progress to Resolved", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <IncidentForm incident={incident({ status: "In Progress" })} />,
    );

    await user.selectOptions(screen.getByLabelText(/Status/), "Resolved");
    const notes = screen.getByLabelText(/Resolution notes/);
    expect(notes).toBeRequired();
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(http.put).not.toHaveBeenCalled();

    await user.type(notes, "Database failover restored service.");
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(http.put).toHaveBeenCalledOnce());
    expect(http.put).toHaveBeenCalledWith(
      "/incidents/incident-1",
      expect.objectContaining({
        status: "Resolved",
        resolutionNotes: "Database failover restored service.",
      }),
    );
  });

  it("allows reopening a resolved incident without dropping its resolution notes", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <IncidentForm
        incident={incident({
          status: "Resolved",
          resolutionNotes: "Database failover restored service.",
          resolvedAt: "2026-12-18T11:00:00.000Z",
        })}
      />,
    );

    await user.selectOptions(screen.getByLabelText(/Status/), "Open");
    expect(screen.queryByLabelText(/Resolution notes/)).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(http.put).toHaveBeenCalledOnce());
    expect(http.put).toHaveBeenCalledWith(
      "/incidents/incident-1",
      expect.objectContaining({
        status: "Open",
        resolutionNotes: "Database failover restored service.",
      }),
    );
  });

  it("combines category and search filters in the list API request", async () => {
    const user = userEvent.setup();
    mockApi({
      incidents: [
        incident({ category: "Database" }),
        incident({
          _id: "incident-2",
          title: "Network packet loss",
          category: "Network",
          affectedService: "edge-router",
        }),
      ],
    });
    renderWithProviders(<IncidentsPage />);

    await user.type(screen.getByRole("textbox", { name: "Search incidents" }), "database");
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Filter by category" }),
      "Database",
    );

    await waitFor(() =>
      expect(http.get).toHaveBeenLastCalledWith(
        "/incidents",
        expect.objectContaining({
          params: expect.objectContaining({
            category: "Database",
            search: "database",
            page: "1",
          }),
        }),
      ),
    );
    expect(await screen.findAllByText("Database unavailable")).not.toHaveLength(0);
    expect(screen.queryByText("Network packet loss")).not.toBeInTheDocument();
  });

  it("sends search, sort, and pagination controls to the list API query", async () => {
    const user = userEvent.setup();
    mockApi({
      incidents: Array.from({ length: 20 }, (_, index) =>
        incident({ _id: `incident-${index}`, title: `Database incident ${index}` }),
      ),
      total: 20,
    });
    renderWithProviders(<IncidentsPage />);

    await user.type(screen.getByRole("textbox", { name: "Search incidents" }), "database");
    await waitFor(() =>
      expect(http.get).toHaveBeenLastCalledWith(
        "/incidents",
        expect.objectContaining({
          params: expect.objectContaining({ search: "database", page: "1" }),
        }),
      ),
    );
    await user.click(screen.getByRole("button", { name: "Sort by Severity" }));
    await waitFor(() =>
      expect(http.get).toHaveBeenLastCalledWith(
        "/incidents",
        expect.objectContaining({
          params: expect.objectContaining({
            sortBy: "severity",
            sortOrder: "asc",
            page: "1",
          }),
        }),
      ),
    );
    await user.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() =>
      expect(http.get).toHaveBeenLastCalledWith(
        "/incidents",
        expect.objectContaining({
          params: expect.objectContaining({ page: "2", sortBy: "severity" }),
        }),
      ),
    );
  });

  it("requires confirmation before deleting an incident", async () => {
    const user = userEvent.setup();
    mockApi({ incidents: [incident()] });
    renderWithProviders(<IncidentsPage />);

    await screen.findAllByText("Database unavailable");
    await user.click(screen.getAllByRole("button", { name: "Delete" })[0]);
    expect(screen.getByRole("dialog")).toHaveTextContent("Delete this incident?");
    expect(http.delete).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Delete incident" }));
    await waitFor(() => expect(http.delete).toHaveBeenCalledWith("/incidents/incident-1"));
    expect(screen.getByRole("status")).toHaveTextContent("Incident deleted.");
  });

  it("shows loading, error, and retry states while fetching incidents", async () => {
    const user = userEvent.setup();
    mockApi();
    http.get.mockRejectedValueOnce(new Error("API unavailable"));
    renderWithProviders(<IncidentsPage />);

    expect(screen.getByRole("status")).toHaveTextContent("Loading incidents...");
    expect(await screen.findByRole("alert")).toHaveTextContent("API unavailable");
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("No incidents yet")).toBeInTheDocument();
    expect(http.get).toHaveBeenCalledTimes(2);
  });

  it("retries dashboard statistics and renders the successful response", async () => {
    const user = userEvent.setup();
    let statsRequests = 0;
    http.get.mockImplementation((url, options) => {
      if (url === "/incidents/stats") {
        statsRequests += 1;
        if (statsRequests === 1) return Promise.reject(new Error("Stats unavailable"));
        return Promise.resolve({ data: { data: sampleStats } });
      }
      return Promise.resolve({
        data: {
          data: [],
          pagination: { page: 1, limit: 5, total: 0, totalPages: 0 },
        },
      });
    });
    renderWithProviders(<DashboardPage />);

    expect(await screen.findByRole("alert")).toHaveTextContent("Stats unavailable");
    await user.click(screen.getByRole("button", { name: "Try again" }));
    const metrics = await screen.findByRole("region", { name: "Incident statistics" });
    await waitFor(() => expect(within(metrics).getByText("7")).toBeInTheDocument());
    expect(statsRequests).toBe(2);
  });
});
