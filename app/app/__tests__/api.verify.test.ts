import { describe, it, expect, vi, beforeEach } from "vitest";

/**
 * Unit tests for the api.verify action.
 */

const { mockAdminFn, mockVerifyFn } = vi.hoisted(() => ({
  mockAdminFn: vi.fn(),
  mockVerifyFn: vi.fn(),
}));

vi.mock("../shopify.server", () => ({
  default: {
    authenticate: { admin: mockAdminFn },
  },
  authenticate: { admin: mockAdminFn },
}));

vi.mock("../services/wink.server", () => ({
  verifyWinkCredentials: mockVerifyFn,
}));

import { action } from "../routes/api.verify";

function makePostRequest(body: unknown): Request {
  return new Request("http://localhost/api/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockAdminFn.mockResolvedValue({ session: { shop: "test.myshopify.com" } });
});

describe("POST /api/verify action", () => {
  it("returns 405 for non-POST requests", async () => {
    const request = new Request("http://localhost/api/verify", {
      method: "GET",
    });

    const response = await action({ request, params: {}, context: {} });
    const body = await response.json();

    expect(response.status).toBe(405);
    expect(body.success).toBe(false);
  });

  it("returns 400 for invalid JSON body", async () => {
    const request = new Request("http://localhost/api/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "not-json",
    });

    const response = await action({ request, params: {}, context: {} });
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.success).toBe(false);
  });

  it("returns 422 when clientId is missing", async () => {
    const response = await action({
      request: makePostRequest({ clientSecret: "secret" }),
      params: {},
      context: {},
    });
    const body = await response.json();

    expect(response.status).toBe(422);
    expect(body.success).toBe(false);
    expect(body.error).toContain("clientId");
  });

  it("returns 422 when clientSecret is missing", async () => {
    const response = await action({
      request: makePostRequest({ clientId: "id" }),
      params: {},
      context: {},
    });
    const body = await response.json();

    expect(response.status).toBe(422);
    expect(body.success).toBe(false);
    expect(body.error).toContain("clientSecret");
  });

  it("returns 422 when clientId is blank whitespace", async () => {
    const response = await action({
      request: makePostRequest({ clientId: "   ", clientSecret: "secret" }),
      params: {},
      context: {},
    });
    const body = await response.json();

    expect(response.status).toBe(422);
    expect(body.success).toBe(false);
  });

  it("returns 200 success when credentials are valid", async () => {
    mockVerifyFn.mockResolvedValueOnce(true);

    const response = await action({
      request: makePostRequest({ clientId: "good-id", clientSecret: "good-secret" }),
      params: {},
      context: {},
    });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.success).toBe(true);
    expect(mockVerifyFn).toHaveBeenCalledWith("good-id", "good-secret");
  });

  it("trims whitespace from clientId and clientSecret before verifying", async () => {
    mockVerifyFn.mockResolvedValueOnce(true);

    await action({
      request: makePostRequest({ clientId: "  id-with-spaces  ", clientSecret: "  secret  " }),
      params: {},
      context: {},
    });

    expect(mockVerifyFn).toHaveBeenCalledWith("id-with-spaces", "secret");
  });

  it("returns 422 when verification fails", async () => {
    mockVerifyFn.mockRejectedValueOnce(new Error("invalid_client"));

    const response = await action({
      request: makePostRequest({ clientId: "bad-id", clientSecret: "bad-secret" }),
      params: {},
      context: {},
    });
    const body = await response.json();

    expect(response.status).toBe(422);
    expect(body.success).toBe(false);
    expect(body.error).toContain("invalid_client");
  });
});
