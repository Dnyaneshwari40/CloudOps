import axios from "axios";

export class ApiError extends Error {
  constructor(message, status, fieldErrors = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? "http://localhost:5000/api",
  headers: { "Content-Type": "application/json" },
  timeout: 10000,
});

http.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isCancel(error) || error?.code === "ERR_CANCELED") {
      return Promise.reject(error);
    }

    const response = error.response;
    return Promise.reject(
      new ApiError(
        response?.data?.message ?? error.message ?? "The request failed.",
        response?.status,
        response?.data?.errors ?? {},
      ),
    );
  },
);

export default http;
