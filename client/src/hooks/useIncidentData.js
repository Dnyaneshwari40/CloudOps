import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  fetchIncident,
  fetchIncidents,
  fetchIncidentStats,
} from "../api/incidents.js";

function isCanceledRequest(error) {
  return (
    error?.name === "AbortError" ||
    axios.isCancel(error) ||
    error?.code === "ERR_CANCELED"
  );
}

export function useIncidentList(query) {
  const queryString = useMemo(
    () =>
      new URLSearchParams(
        Object.entries(query).filter(
          ([, value]) => value !== undefined && value !== null && value !== "",
        ),
      ).toString(),
    [query],
  );
  const [result, setResult] = useState({
    data: [],
    pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const refetch = useCallback(() => setRefreshKey((current) => current + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setLoading(true);
    setError(null);
    fetchIncidents(Object.fromEntries(new URLSearchParams(queryString)), controller.signal)
      .then((nextResult) => {
        if (active) setResult(nextResult);
      })
      .catch((requestError) => {
        if (active && !isCanceledRequest(requestError)) {
          setError(requestError);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [queryString, refreshKey]);

  return { ...result, loading, error, refetch };
}

export function useIncident(id) {
  const [incident, setIncident] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    if (!id) {
      setIncident(null);
      setError(null);
      setLoading(false);
      return () => {
        active = false;
        controller.abort();
      };
    }

    setIncident(null);
    setLoading(true);
    setError(null);
    fetchIncident(id, controller.signal)
      .then((nextIncident) => {
        if (active) setIncident(nextIncident);
      })
      .catch((requestError) => {
        if (active && !isCanceledRequest(requestError)) {
          setError(requestError);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [id]);

  return { incident, loading, error };
}

export function useIncidentStats() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const refetch = useCallback(() => setRefreshKey((current) => current + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setLoading(true);
    setError(null);
    fetchIncidentStats(controller.signal)
      .then((nextStats) => {
        if (active) setStats(nextStats);
      })
      .catch((requestError) => {
        if (active && !isCanceledRequest(requestError)) {
          setError(requestError);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [refreshKey]);

  return { stats, loading, error, refetch };
}
