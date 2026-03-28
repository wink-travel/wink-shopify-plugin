import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
} from "@remix-run/node";
import { json } from "@remix-run/node";
import {
  Form,
  useActionData,
  useLoaderData,
  useNavigation,
} from "@remix-run/react";
import {
  Banner,
  BlockStack,
  Button,
  Card,
  InlineStack,
  Layout,
  Page,
  Text,
} from "@shopify/polaris";
import prisma from "../db.server";
import { authenticate } from "../shopify.server";
import { evictTokenCache, verifyWinkCredentials } from "../services/wink.server";
import { CredentialsForm } from "../components/CredentialsForm";

interface LoaderData {
  shop: string;
  hasCredentials: boolean;
  clientId: string | null;
}

interface ActionData {
  success?: boolean;
  error?: string;
}

export async function loader({ request }: LoaderFunctionArgs) {
  const { session } = await authenticate.admin(request);
  const { shop } = session;

  const credentials = await prisma.winkCredentials.findUnique({
    where: { shop },
    select: { clientId: true },
  });

  return json<LoaderData>({
    shop,
    hasCredentials: credentials !== null,
    clientId: credentials?.clientId ?? null,
  });
}

export async function action({ request }: ActionFunctionArgs) {
  const { session } = await authenticate.admin(request);
  const { shop } = session;

  const formData = await request.formData();
  const clientId = String(formData.get("clientId") ?? "").trim();
  const clientSecret = String(formData.get("clientSecret") ?? "").trim();

  if (!clientId || !clientSecret) {
    return json<ActionData>(
      { error: "Client ID and Client Secret are both required." },
      { status: 422 }
    );
  }

  try {
    await verifyWinkCredentials(clientId, clientSecret);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unknown verification error";
    return json<ActionData>(
      {
        error: `Could not verify credentials with Wink: ${message}`,
      },
      { status: 422 }
    );
  }

  await prisma.winkCredentials.upsert({
    where: { shop },
    create: { shop, clientId, clientSecret },
    update: { clientId, clientSecret },
  });

  // Evict cached token so next API call uses new credentials
  evictTokenCache(shop);

  return json<ActionData>({ success: true });
}

export default function AppIndex() {
  const { shop, hasCredentials, clientId } = useLoaderData<LoaderData>();
  const actionData = useActionData<ActionData>();
  const navigation = useNavigation();
  const isSaving = navigation.state === "submitting";

  return (
    <Page
      title="Wink Travel Integration"
      subtitle={`Connected shop: ${shop}`}
    >
      <BlockStack gap="500">
        {actionData?.success && (
          <Banner tone="success" title="Credentials saved">
            <p>
              Your Wink credentials have been verified and saved. You can now
              use the Wink theme blocks in your store.
            </p>
          </Banner>
        )}

        {actionData?.error && (
          <Banner tone="critical" title="Error saving credentials">
            <p>{actionData.error}</p>
          </Banner>
        )}

        <Layout>
          <Layout.Section>
            <Card>
              <BlockStack gap="400">
                <Text as="h2" variant="headingMd">
                  Wink API Credentials
                </Text>
                <Text as="p" variant="bodyMd" tone="subdued">
                  Enter your Wink Travel API credentials to enable the travel
                  inventory blocks in your theme. You can obtain these from the
                  Wink Partner Portal at{" "}
                  <a
                    href="https://wink.travel"
                    target="_blank"
                    rel="noreferrer"
                  >
                    wink.travel
                  </a>
                  .
                </Text>

                {hasCredentials && (
                  <Banner tone="info" title="Credentials configured">
                    <p>
                      Client ID <strong>{clientId}</strong> is saved. Update
                      below to change credentials.
                    </p>
                  </Banner>
                )}

                <Form method="post">
                  <CredentialsForm isSaving={isSaving} />
                </Form>
              </BlockStack>
            </Card>
          </Layout.Section>

          <Layout.Section variant="oneThird">
            <Card>
              <BlockStack gap="300">
                <Text as="h2" variant="headingMd">
                  Next Steps
                </Text>
                <BlockStack gap="200">
                  <Text as="p" variant="bodyMd">
                    1. Save your Wink credentials above.
                  </Text>
                  <Text as="p" variant="bodyMd">
                    2. Enable the <strong>Wink App Embed</strong> in your theme
                    customizer to automatically inject Wink scripts.
                  </Text>
                  <Text as="p" variant="bodyMd">
                    3. Add Wink content blocks to any page in the theme editor.
                  </Text>
                </BlockStack>
                <InlineStack gap="300">
                  <Button
                    url={`https://${shop}/admin/themes/current/editor`}
                    target="_blank"
                  >
                    Open Theme Editor
                  </Button>
                </InlineStack>
              </BlockStack>
            </Card>
          </Layout.Section>
        </Layout>
      </BlockStack>
    </Page>
  );
}
