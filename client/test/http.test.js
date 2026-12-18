import axios from "axios";
import { describe, expect, it } from "vitest";
import http, { ApiError } from "../src/api/http.js";

describe("shared HTTP client error handling", () => {
  it("preserves Axios cancellation errors", async () => {
    const cancellation = new axios.CanceledError("canceled");

    await expect(
      http.get("/incidents", {
        adapter: () => Promise.reject(cancellation),
      }),
    ).rejects.toBe(cancellation);
    expect(axios.isCancel(cancellation)).toBe(true);
  });

  it("preserves ERR_CANCELED errors without converting them to API errors", async () => {
    const cancellation = Object.assign(new Error("canceled"), {
      code: "ERR_CANCELED",
    });

    await expect(
      http.get("/incidents", {
        adapter: () => Promise.reject(cancellation),
      }),
    ).rejects.toBe(cancellation);
    expect(cancellation).not.toBeInstanceOf(ApiError);
  });

  it("continues normalizing genuine API errors", async () => {
    const response = {
      status: 400,
      data: {
        message: "Validation failed.",
        errors: { title: "Title is required." },
      },
    };
    const failure = Object.assign(new Error("Request failed"), {
      response,
    });

    await expect(
      http.get("/incidents", {
        adapter: () => Promise.reject(failure),
      }),
    ).rejects.toMatchObject({
      name: "ApiError",
      message: "Validation failed.",
      status: 400,
      fieldErrors: { title: "Title is required." },
    });
  });
});
