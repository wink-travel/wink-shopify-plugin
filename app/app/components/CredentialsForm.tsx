import { useState } from "react";
import { BlockStack, Button, FormLayout, TextField } from "@shopify/polaris";

export interface CredentialsFormProps {
  /** When true the save button shows a spinner and is disabled */
  isSaving: boolean;
  /** Initial value for the client ID field (secret is never pre-filled) */
  initialClientId?: string;
}

/**
 * Polaris form for entering Wink API Client ID and Client Secret.
 * Renders as uncontrolled hidden inputs so values are submitted via Remix <Form>.
 */
export function CredentialsForm({
  isSaving,
  initialClientId = "",
}: CredentialsFormProps) {
  const [clientId, setClientId] = useState(initialClientId);
  const [clientSecret, setClientSecret] = useState("");
  const [showSecret, setShowSecret] = useState(false);

  return (
    <BlockStack gap="400">
      <FormLayout>
        <TextField
          label="Wink Client ID"
          name="clientId"
          value={clientId}
          onChange={setClientId}
          autoComplete="off"
          helpText="Found in your Wink Partner Portal under API credentials."
          requiredIndicator
        />
        <TextField
          label="Wink Client Secret"
          name="clientSecret"
          type={showSecret ? "text" : "password"}
          value={clientSecret}
          onChange={setClientSecret}
          autoComplete="off"
          helpText="Keep this value secret. It is stored encrypted on the server."
          requiredIndicator
          connectedRight={
            <Button
              onClick={() => setShowSecret((prev) => !prev)}
              accessibilityLabel={showSecret ? "Hide secret" : "Show secret"}
            >
              {showSecret ? "Hide" : "Show"}
            </Button>
          }
        />
      </FormLayout>

      <Button
        variant="primary"
        submit
        loading={isSaving}
        disabled={isSaving || !clientId.trim() || !clientSecret.trim()}
      >
        Save Credentials
      </Button>
    </BlockStack>
  );
}
