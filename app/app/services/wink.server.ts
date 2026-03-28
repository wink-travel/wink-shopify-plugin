/**
 * Wink Travel server-side service.
 * Handles OAuth2 client_credentials token fetching and layout list retrieval.
 * Tokens are cached in-memory per shop to avoid redundant token requests.
 */

const WINK_TOKEN_URL = "https://iam.wink.travel/oauth2/token";
const WINK_LAYOUTS_URL =
  "https://api.wink.travel/api/reference/layout-types";
const TOKEN_TTL_BUFFER_SECONDS = 60;

export interface WinkTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  scope: string;
}

export interface WinkLayout {
  id: string;
  name: string;
  type: string;
  description?: string;
}

export interface WinkLayoutsResponse {
  layouts: WinkLayout[];
}

interface CachedToken {
  accessToken: string;
  expiresAt: number; // unix ms
}

// In-memory token cache keyed by shop domain
const tokenCache = new Map<string, CachedToken>();

/**
 * Fetches a new OAuth2 token from the Wink IAM endpoint using client_credentials grant.
 */
export async function fetchWinkToken(
  clientId: string,
  clientSecret: string
): Promise<WinkTokenResponse> {
  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: clientId,
    client_secret: clientSecret,
    scope: "inventory.read",
  });

  const response = await fetch(WINK_TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: body.toString(),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "unknown error");
    throw new Error(
      `Wink token request failed: ${response.status} ${response.statusText} — ${errorText}`
    );
  }

  const data = (await response.json()) as WinkTokenResponse;

  if (!data.access_token) {
    throw new Error("Wink token response missing access_token");
  }

  return data;
}

/**
 * Returns a valid Bearer token for the given shop, using the in-memory cache
 * when the cached token is still within its TTL.
 */
export async function getWinkAccessToken(
  shop: string,
  clientId: string,
  clientSecret: string
): Promise<string> {
  const cached = tokenCache.get(shop);
  const nowMs = Date.now();

  if (cached && cached.expiresAt > nowMs) {
    return cached.accessToken;
  }

  const tokenResponse = await fetchWinkToken(clientId, clientSecret);

  const expiresAt =
    nowMs +
    (tokenResponse.expires_in - TOKEN_TTL_BUFFER_SECONDS) * 1000;

  tokenCache.set(shop, {
    accessToken: tokenResponse.access_token,
    expiresAt,
  });

  return tokenResponse.access_token;
}

/**
 * Evicts the cached token for a given shop.
 * Call this when credentials are updated so the next request fetches a fresh token.
 */
export function evictTokenCache(shop: string): void {
  tokenCache.delete(shop);
}

/**
 * Fetches the list of Wink inventory layout types.
 */
export async function fetchWinkLayouts(
  accessToken: string
): Promise<WinkLayout[]> {
  const response = await fetch(WINK_LAYOUTS_URL, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "unknown error");
    throw new Error(
      `Wink layouts request failed: ${response.status} ${response.statusText} — ${errorText}`
    );
  }

  const data = (await response.json()) as WinkLayout[] | WinkLayoutsResponse;

  // API may return an array directly or wrapped in { layouts: [...] }
  if (Array.isArray(data)) {
    return data;
  }

  if (data && typeof data === "object" && "layouts" in data) {
    return data.layouts;
  }

  throw new Error("Unexpected response shape from Wink layouts endpoint");
}

/**
 * Convenience: fetch layouts using shop-scoped credentials with token caching.
 */
export async function getLayoutsForShop(
  shop: string,
  clientId: string,
  clientSecret: string
): Promise<WinkLayout[]> {
  const accessToken = await getWinkAccessToken(shop, clientId, clientSecret);
  return fetchWinkLayouts(accessToken);
}

/**
 * Verifies that a given client ID + secret pair can obtain a valid token.
 * Returns true on success, throws on failure.
 */
export async function verifyWinkCredentials(
  clientId: string,
  clientSecret: string
): Promise<boolean> {
  await fetchWinkToken(clientId, clientSecret);
  return true;
}

// Exported for testing
export { tokenCache };
