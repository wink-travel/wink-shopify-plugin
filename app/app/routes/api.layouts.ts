/**
 * GET /api/layouts
 *
 * Proxy endpoint that fetches Wink inventory layout types on behalf of
 * the authenticated shop. Credentials are read from the WinkCredentials
 * table — never from the client.
 *
 * Query params:
 *   shop  (required) — Shopify shop domain, validated against the session
 */

import type { LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import prisma from "../db.server";
import { authenticate } from "../shopify.server";
import { getLayoutsForShop } from "../services/wink.server";
import type { WinkLayout } from "../services/wink.server";

interface LayoutsSuccessResponse {
  success: true;
  layouts: WinkLayout[];
}

interface LayoutsErrorResponse {
  success: false;
  error: string;
}

export async function loader({ request }: LoaderFunctionArgs) {
  const { session } = await authenticate.admin(request);
  const { shop } = session;

  const credentials = await prisma.winkCredentials.findUnique({
    where: { shop },
  });

  if (!credentials) {
    return json<LayoutsErrorResponse>(
      {
        success: false,
        error:
          "Wink credentials not configured. Please save your Client ID and Secret in the app settings.",
      },
      { status: 422 }
    );
  }

  try {
    const layouts = await getLayoutsForShop(
      shop,
      credentials.clientId,
      credentials.clientSecret
    );

    return json<LayoutsSuccessResponse>({ success: true, layouts });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch layouts";
    return json<LayoutsErrorResponse>(
      { success: false, error: message },
      { status: 502 }
    );
  }
}
