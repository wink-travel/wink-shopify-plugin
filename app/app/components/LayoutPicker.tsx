import { Select } from "@shopify/polaris";
import type { WinkLayout } from "../services/wink.server";

export interface LayoutPickerProps {
  /** All available layouts fetched from the Wink API */
  layouts: WinkLayout[];
  /** Currently selected layout ID */
  value: string;
  /** Called when the user selects a different layout */
  onChange: (value: string) => void;
  /** Whether the picker is in a loading state */
  loading?: boolean;
  /** Error message to display below the select */
  error?: string;
  /** Optional form field name for use inside a <Form> */
  name?: string;
  /** Label text */
  label?: string;
}

function buildOptions(layouts: WinkLayout[]) {
  const placeholder = { label: "— Select a layout —", value: "" };
  const options = layouts.map((layout) => ({
    label: layout.name,
    value: layout.id,
  }));
  return [placeholder, ...options];
}

/**
 * Reusable Polaris Select component for picking a Wink inventory layout.
 * Renders a disabled state while layouts are loading.
 */
export function LayoutPicker({
  layouts,
  value,
  onChange,
  loading = false,
  error,
  name = "layoutId",
  label = "Inventory Layout",
}: LayoutPickerProps) {
  const options = buildOptions(layouts);

  return (
    <Select
      label={label}
      name={name}
      options={options}
      value={value}
      onChange={onChange}
      disabled={loading || layouts.length === 0}
      helpText={
        loading
          ? "Loading layouts…"
          : layouts.length === 0
          ? "No layouts available. Check your Wink credentials."
          : "Select the Wink inventory layout to display."
      }
      error={error}
    />
  );
}
