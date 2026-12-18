import { StrictMode, useState } from "react";
import axios from "axios";
import { Link, MemoryRouter, Route, Routes } from "react-router-dom";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ToastProvider from "../src/components/ToastProvider.jsx";
import DashboardPage from "../src/pages/DashboardPage.jsx";
import IncidentDetailsPage from "../src/pages/IncidentDetailsPage.jsx";
import { useIncidentList } from "../src/hooks/useIncidentData.js";
import http from "../src/api/http.js";

vi.mock("../src/api/http.js", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

function incident(title, id = title.toLowerCase().replaceAll(" ", "-")) {
  return {
    _id: id,
    title,
    description: `${title} description.`,
    category: "Database",
    affectedService: "billing-api",
    severity: "Critical",
    status: "Open",
    assignee: "platform",
    reportedBy: "on-call",
    resolutionNotes: "",
    resolvedAt: null,
    createdAt: "2026-12-18T10:00:00.000Z",
    updatedAt: "2026-12-18T10:00:00.000Z",
  };
}

function statsResponse() {
  return {
    data: {
      success: true,
      data: {
        total: 1,
        statusDistribution: { Open: 1, "In Progress": 0, Resolved: 0 },
        severityDistribution: { Low: 0, Medium: 0, High: 0, Critical: 1 },
        categoryDistribution: {
          Server: 0,
          Database: 1,
          Network: 0,
          Application: 0,
          Security: 0,
          Other: 0,
        },
        averageResolutionTimeMinutes: null,
      },
    },
  };
}

function listResponse(items) {
  return {
    data: {
      success: true,
      data: items,
      pagination: {
        page: 1,
        limit: 5,
        total: items.length,
        totalPages: items.length ? 1 : 0,
      },
    },
  };
}

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

function IncidentListHarness() {
  const [search, setSearch] = useState("older");
  const { data, loading, error } = useIncidentList({
    search,
    page: 1,
    limit: 10,
    sortBy: "title",
    sortOrder: "asc",
  });

  return (
    <section>
      <button type="button" onClick={() => setSearch("latest")}>
        Search latest
      </button>
      {loading && <p role="status">Loading</p>}
      {error && <p role="alert">{error.message}</p>}
      <ul>{data.map((item) => <li key={item._id}>{item.title}</li>)}</ul>
    </section>
  );
}

describe("request lifecycle", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("loads both dashboard sections automatically after StrictMode cancels the first effects", async () => {
    const counts = new Map();
    const recent = incident("Atlas database incident");

    http.get.mockImplementation((url, { signal } = {}) => {
      const count = (counts.get(url) ?? 0) + 1;
      counts.set(url, count);
      if (count === 1) {
        return new Promise((resolve, reject) => {
          const cancel = () => reject(new axios.CanceledError("canceled"));
          if (signal.aborted) cancel();
          else signal.addEventListener("abort", cancel, { once: true });
        });
      }
      return Promise.resolve(
        url === "/incidents/stats" ? statsResponse() : listResponse([recent]),
      );
    });

    render(
      <StrictMode>
        <MemoryRouter>
          <DashboardPage />
        </MemoryRouter>
      </StrictMode>,
    );

    expect(await screen.findByText("Atlas database incident")).toBeInTheDocument();
    expect(await screen.findByText("Total Incidents")).toBeInTheDocument();
    expect(screen.getByText("Severity distribution")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(document.body).not.toHaveTextContent("canceled");
    expect(counts.get("/incidents/stats")).toBe(2);
    expect(counts.get("/incidents")).toBe(2);
  });

  it("does not allow an older successful list response or finally handler to replace a newer request", async () => {
    const user = userEvent.setup();
    const older = deferred();
    const latest = deferred();
    http.get.mockImplementation((_url, { params }) =>
      params.search === "older" ? older.promise : latest.promise,
    );

    render(<IncidentListHarness />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading");
    await user.click(screen.getByRole("button", { name: "Search latest" }));

    await waitFor(() => expect(http.get).toHaveBeenCalledTimes(2));
    older.resolve(listResponse([incident("Obsolete result")]));
    await waitFor(() => expect(screen.getByRole("status")).toBeInTheDocument());
    expect(screen.queryByText("Obsolete result")).not.toBeInTheDocument();

    latest.resolve(listResponse([incident("Latest result")]));
    expect(await screen.findByText("Latest result")).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("does not show an older request failure after a newer list response succeeds", async () => {
    const user = userEvent.setup();
    const older = deferred();
    const latest = deferred();
    http.get.mockImplementation((_url, { params }) =>
      params.search === "older" ? older.promise : latest.promise,
    );

    render(<IncidentListHarness />);
    await user.click(screen.getByRole("button", { name: "Search latest" }));
    await waitFor(() => expect(http.get).toHaveBeenCalledTimes(2));
    latest.resolve(listResponse([incident("Latest result")]));
    expect(await screen.findByText("Latest result")).toBeInTheDocument();
    older.reject(new Error("Obsolete network failure"));

    await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
    expect(screen.getByText("Latest result")).toBeInTheDocument();
    expect(screen.queryByText("Obsolete network failure")).not.toBeInTheDocument();
  });

  it("loads the current incident after navigation and ignores the obsolete route request", async () => {
    const user = userEvent.setup();
    const older = deferred();
    const latestIncident = incident("Current incident", "latest-id");
    http.get.mockImplementation((url) =>
      url === "/incidents/older-id"
        ? older.promise
        : Promise.resolve({ data: { success: true, data: latestIncident } }),
    );

    render(
      <MemoryRouter initialEntries={["/incidents/older-id"]}>
        <ToastProvider>
          <Link to="/incidents/latest-id">Open latest incident</Link>
          <Routes>
            <Route path="/incidents/:id" element={<IncidentDetailsPage />} />
          </Routes>
        </ToastProvider>
      </MemoryRouter>,
    );

    await user.click(screen.getByRole("link", { name: "Open latest incident" }));
    expect(await screen.findByRole("heading", { name: "Current incident" })).toBeInTheDocument();
    older.reject(new Error("Obsolete route failure"));

    await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
    expect(screen.getByRole("heading", { name: "Current incident" })).toBeInTheDocument();
    expect(http.get).toHaveBeenCalledWith(
      "/incidents/latest-id",
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });
});
