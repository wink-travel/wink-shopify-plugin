/**
 * POST /api/verify
 *
 * Verifies a Wink Client ID + Secret pair by attempting to obtain a token.
 * This endpoint is called from the CredentialsForm before saving.
 *
 * Request body (JSON):
 *   { clientId: string, clientSecret: string }
 */

import type { ActionFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import { verifyWinkCredentials } from "../services/wink.server";

interface VerifySuccessResponse {
  success: true;
}

interface VerifyErrorResponse {
  success: false;
  error: string;
}

export async function action({ request }: ActionFunctionArgs) {
  await authenticate.admin(request);

  if (request.method !== "POST") {
    return json<VerifyErrorResponse>(
      { success: false, error: "Method not allowed" },
      { status: 405 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json<VerifyErrorResponse>(
      { success: false, error: "Invalid JSON body" },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object") {
    return json<VerifyErrorResponse>(
      { success: false, error: "Request body must be a JSON object" },
      { status: 400 }
    );
  }

  const { clientId, clientSecret } = body as Record<string, unknown>;

  if (typeof clientId !== "string" || !clientId.trim()) {
    return json<VerifyErrorResponse>(
      { success: false, error: "clientId is required" },
      { status: 422 }
    );
  }

  if (typeof clientSecret !== "string" || !clientSecret.trim()) {
    return json<VerifyErrorResponse>(
      { success: false, error: "clientSecret is required" },
      { status: 422 }
    );
  }

  try {
    await verifyWinkCredentials(clientId.trim(), clientSecret.trim());
    return json<VerifySuccessResponse>({ success: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Credential verification failed";
    return json<VerifyErrorResponse>(
      { success: false, error: message },
      { status: 422 }
    );
  }
}
