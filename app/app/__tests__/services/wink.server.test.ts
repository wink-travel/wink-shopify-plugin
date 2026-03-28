import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  fetchWinkToken,
  fetchWinkLayouts,
  getWinkAccessToken,
  getLayoutsForShop,
  verifyWinkCredentials,
  evictTokenCache,
  tokenCache,
} from "../../services/wink.server";

const mockFetch = vi.mocked(global.fetch);

function makeFetchResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 200 ? "OK" : "Error",
    json: async () => body,
    text: async () => JSON.stringify(body),
  } as unknown as Response;
}

describe("fetchWinkToken", () => {
  it("posts to the IAM token endpoint and returns the token response", async () => {
    const tokenPayload = {
      access_token: "test-token-abc",
      token_type: "Bearer",
      expires_in: 3600,
      scope: "inventory.read",
    };
    mockFetch.mockResolvedValueOnce(makeFetchResponse(tokenPayload));

    const result = await fetchWinkToken("client-id", "client-secret");

    expect(mockFetch).toHaveBeenCalledOnce();
    const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://iam.wink.travel/oauth2/token");
    expect(init.method).toBe("POST");
    expect((init.body as string)).toContain("grant_type=client_credentials");
    expect((init.body as string)).toContain("client_id=client-id");
    expect(result.access_token).toBe("test-token-abc");
    expect(result.expires_in).toBe(3600);
  });

  it("throws when the token response is not ok", async () => {
    mockFetch.mockResolvedValueOnce(makeFetchResponse({ error: "invalid_client" }, 401));

    await expect(fetchWinkToken("bad-id", "bad-secret")).rejects.toThrow(
      "Wink token request failed: 401"
    );
  });

  it("throws when access_token is missing in the response", async () => {
    mockFetch.mockResolvedValueOnce(makeFetchResponse({ token_type: "Bearer" }));

    await expect(fetchWinkToken("id", "secret")).rejects.toThrow(
      "Wink token response missing access_token"
    );
  });

  it("throws when fetch itself rejects (network error)", async () => {
    mockFetch.mockRejectedValueOnce(new Error("Network error"));

    await expect(fetchWinkToken("id", "secret")).rejects.toThrow("Network error");
  });
});

describe("getWinkAccessToken", () => {
  beforeEach(() => {
    tokenCache.clear();
  });

  it("fetches a new token when the cache is empty", async () => {
    mockFetch.mockResolvedValueOnce(
      makeFetchResponse({
        access_token: "fresh-token",
        token_type: "Bearer",
        expires_in: 3600,
        scope: "inventory.read",
      })
    );

    const token = await getWinkAccessToken("test.myshopify.com", "id", "secret");

    expect(token).toBe("fresh-token");
    expect(mockFetch).toHaveBeenCalledOnce();
  });

  it("returns cached token without fetching when still valid", async () => {
    // Prime the cache
    mockFetch.mockResolvedValueOnce(
      makeFetchResponse({
        access_token: "cached-token",
        token_type: "Bearer",
        expires_in: 3600,
        scope: "inventory.read",
      })
    );
    await getWinkAccessToken("test.myshopify.com", "id", "secret");
    expect(mockFetch).toHaveBeenCalledOnce();

    // Second call should use cache
    const token = await getWinkAccessToken("test.myshopify.com", "id", "secret");
    expect(token).toBe("cached-token");
    expect(mockFetch).toHaveBeenCalledOnce(); // still once
  });

  it("fetches a new token when the cached token has expired", async () => {
    // Manually insert an expired entry
    tokenCache.set("expired.myshopify.com", {
      accessToken: "old-token",
      expiresAt: Date.now() - 1000,
    });

    mockFetch.mockResolvedValueOnce(
      makeFetchResponse({
        access_token: "new-token",
        token_type: "Bearer",
        expires_in: 3600,
        scope: "inventory.read",
      })
    );

    const token = await getWinkAccessToken("expired.myshopify.com", "id", "secret");
    expect(token).toBe("new-token");
    expect(mockFetch).toHaveBeenCalledOnce();
  });

  it("uses separate cache entries per shop", async () => {
    mockFetch
      .mockResolvedValueOnce(
        makeFetchResponse({
          access_token: "shop-a-token",
          token_type: "Bearer",
          expires_in: 3600,
          scope: "inventory.read",
        })
      )
      .mockResolvedValueOnce(
        makeFetchResponse({
          access_token: "shop-b-token",
          token_type: "Bearer",
          expires_in: 3600,
          scope: "inventory.read",
        })
      );

    const tokenA = await getWinkAccessToken("shop-a.myshopify.com", "id-a", "secret-a");
    const tokenB = await getWinkAccessToken("shop-b.myshopify.com", "id-b", "secret-b");

    expect(tokenA).toBe("shop-a-token");
    expect(tokenB).toBe("shop-b-token");
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });
});

describe("evictTokenCache", () => {
  it("removes the cached token for the given shop", async () => {
    tokenCache.set("evict-test.myshopify.com", {
      accessToken: "some-token",
      expiresAt: Date.now() + 3600_000,
    });

    evictTokenCache("evict-test.myshopify.com");

    expect(tokenCache.has("evict-test.myshopify.com")).toBe(false);
  });

  it("does not throw when evicting a shop not in the cache", () => {
    expect(() => evictTokenCache("nonexistent.myshopify.com")).not.toThrow();
  });
});

describe("fetchWinkLayouts", () => {
  it("returns layout array directly when API returns an array", async () => {
    const layouts = [
      { id: "1", name: "Hotel Grid", type: "hotel" },
      { id: "2", name: "Villa List", type: "villa" },
    ];
    mockFetch.mockResolvedValueOnce(makeFetchResponse(layouts));

    const result = await fetchWinkLayouts("bearer-token");

    expect(result).toEqual(layouts);
    const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect((init.headers as Record<string, string>)["Authorization"]).toBe(
      "Bearer bearer-token"
    );
  });

  it("extracts layouts array when API returns wrapped object", async () => {
    const layouts = [{ id: "3", name: "Wrapped Layout", type: "hotel" }];
    mockFetch.mockResolvedValueOnce(makeFetchResponse({ layouts }));

    const result = await fetchWinkLayouts("bearer-token");

    expect(result).toEqual(layouts);
  });

  it("throws on non-ok response", async () => {
    mockFetch.mockResolvedValueOnce(makeFetchResponse({ message: "Unauthorized" }, 401));

    await expect(fetchWinkLayouts("bad-token")).rejects.toThrow(
      "Wink layouts request failed: 401"
    );
  });

  it("throws when response shape is unexpected", async () => {
    mockFetch.mockResolvedValueOnce(makeFetchResponse({ unexpected: "shape" }));

    await expect(fetchWinkLayouts("token")).rejects.toThrow(
      "Unexpected response shape from Wink layouts endpoint"
    );
  });
});

describe("getLayoutsForShop", () => {
  beforeEach(() => {
    tokenCache.clear();
  });

  it("obtains a token and then fetches layouts", async () => {
    mockFetch
      .mockResolvedValueOnce(
        makeFetchResponse({
          access_token: "token-xyz",
          token_type: "Bearer",
          expires_in: 3600,
          scope: "inventory.read",
        })
      )
      .mockResolvedValueOnce(
        makeFetchResponse([{ id: "10", name: "Layout A", type: "hotel" }])
      );

    const result = await getLayoutsForShop("shop.myshopify.com", "id", "secret");

    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(result[0].id).toBe("10");
  });
});

describe("verifyWinkCredentials", () => {
  it("returns true when credentials are valid", async () => {
    mockFetch.mockResolvedValueOnce(
      makeFetchResponse({
        access_token: "valid-token",
        token_type: "Bearer",
        expires_in: 3600,
        scope: "inventory.read",
      })
    );

    const result = await verifyWinkCredentials("good-id", "good-secret");
    expect(result).toBe(true);
  });

  it("throws when credentials are invalid", async () => {
    mockFetch.mockResolvedValueOnce(makeFetchResponse({ error: "invalid_client" }, 401));

    await expect(verifyWinkCredentials("bad-id", "bad-secret")).rejects.toThrow();
  });
});
