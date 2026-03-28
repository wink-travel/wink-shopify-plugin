import { describe, it, expect, vi, beforeEach } from "vitest";

/**
 * Unit tests for the api.layouts loader.
 *
 * Because the loader depends on Shopify auth and Prisma, both are mocked.
 * We test the branching logic:
 *   - no credentials → 422 with error message
 *   - valid credentials → 200 with layout list
 *   - Wink API failure → 502 with error message
 */

// Use vi.hoisted so the mock factory can reference the fns before hoisting
const { mockAdminFn, mockFindUniqueFn, mockGetLayoutsFn } = vi.hoisted(() => ({
  mockAdminFn: vi.fn(),
  mockFindUniqueFn: vi.fn(),
  mockGetLayoutsFn: vi.fn(),
}));

vi.mock("../shopify.server", () => ({
  default: {
    authenticate: { admin: mockAdminFn },
  },
  authenticate: { admin: mockAdminFn },
}));

vi.mock("../db.server", () => ({
  default: {
    winkCredentials: { findUnique: mockFindUniqueFn },
  },
}));

vi.mock("../services/wink.server", () => ({
  getLayoutsForShop: mockGetLayoutsFn,
}));

import { loader } from "../routes/api.layouts";

function makeRequest(): Request {
  return new Request("http://localhost/api/layouts");
}

function makeSession(shop = "test.myshopify.com") {
  return { session: { shop } };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("GET /api/layouts loader", () => {
  it("returns 422 when no Wink credentials are found for the shop", async () => {
    mockAdminFn.mockResolvedValue(makeSession());
    mockFindUniqueFn.mockResolvedValue(null);

    const response = await loader({ request: makeRequest(), params: {}, context: {} });
    const body = await response.json();

    expect(response.status).toBe(422);
    expect(body.success).toBe(false);
    expect(body.error).toContain("credentials not configured");
  });

  it("returns layouts array on success", async () => {
    const mockLayouts = [
      { id: "1", name: "Hotel Grid", type: "hotel" },
      { id: "2", name: "Villa List", type: "villa" },
    ];

    mockAdminFn.mockResolvedValue(makeSession());
    mockFindUniqueFn.mockResolvedValue({
      id: "cred-1",
      shop: "test.myshopify.com",
      clientId: "client-id",
      clientSecret: "client-secret",
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    mockGetLayoutsFn.mockResolvedValue(mockLayouts);

    const response = await loader({ request: makeRequest(), params: {}, context: {} });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.layouts).toEqual(mockLayouts);
  });

  it("returns 502 when the Wink API call fails", async () => {
    mockAdminFn.mockResolvedValue(makeSession());
    mockFindUniqueFn.mockResolvedValue({
      id: "cred-1",
      shop: "test.myshopify.com",
      clientId: "client-id",
      clientSecret: "client-secret",
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    mockGetLayoutsFn.mockRejectedValue(new Error("Upstream timeout"));

    const response = await loader({ request: makeRequest(), params: {}, context: {} });
    const body = await response.json();

    expect(response.status).toBe(502);
    expect(body.success).toBe(false);
    expect(body.error).toContain("Upstream timeout");
  });

  it("passes shop, clientId, and clientSecret to getLayoutsForShop", async () => {
    mockAdminFn.mockResolvedValue(makeSession("my-shop.myshopify.com"));
    mockFindUniqueFn.mockResolvedValue({
      id: "cred-2",
      shop: "my-shop.myshopify.com",
      clientId: "cid-123",
      clientSecret: "csecret-456",
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    mockGetLayoutsFn.mockResolvedValue([]);

    await loader({ request: makeRequest(), params: {}, context: {} });

    expect(mockGetLayoutsFn).toHaveBeenCalledWith(
      "my-shop.myshopify.com",
      "cid-123",
      "csecret-456"
    );
  });
});
