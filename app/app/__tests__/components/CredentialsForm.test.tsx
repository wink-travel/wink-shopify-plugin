import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CredentialsForm } from "../../components/CredentialsForm";

// Minimal Polaris mock so tests don't need a full AppProvider
vi.mock("@shopify/polaris", async () => {
  const actual = await vi.importActual<typeof import("@shopify/polaris")>(
    "@shopify/polaris"
  );
  return {
    ...actual,
    // Override components that require AppProvider context
    TextField: ({
      label,
      name,
      type = "text",
      value,
      onChange,
      helpText,
      requiredIndicator,
      connectedRight,
    }: {
      label: string;
      name?: string;
      type?: string;
      value: string;
      onChange: (v: string) => void;
      helpText?: string;
      requiredIndicator?: boolean;
      connectedRight?: React.ReactNode;
    }) => (
      <div>
        <label htmlFor={name ?? label}>
          {label}
          {requiredIndicator && " *"}
        </label>
        <input
          id={name ?? label}
          name={name}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          data-testid={name ?? label}
        />
        {helpText && <span>{helpText}</span>}
        {connectedRight}
      </div>
    ),
    Button: ({
      children,
      onClick,
      submit,
      loading,
      disabled,
      accessibilityLabel,
    }: {
      children: React.ReactNode;
      onClick?: () => void;
      submit?: boolean;
      loading?: boolean;
      disabled?: boolean;
      accessibilityLabel?: string;
    }) => (
      <button
        type={submit ? "submit" : "button"}
        onClick={onClick}
        disabled={disabled ?? loading}
        aria-label={accessibilityLabel}
        data-loading={loading}
      >
        {loading ? "Loading..." : children}
      </button>
    ),
    BlockStack: ({ children }: { children: React.ReactNode }) => (
      <div>{children}</div>
    ),
    FormLayout: ({ children }: { children: React.ReactNode }) => (
      <div>{children}</div>
    ),
  };
});

import React from "react";

describe("CredentialsForm", () => {
  it("renders both input fields and the save button", () => {
    render(<CredentialsForm isSaving={false} />);

    expect(screen.getByTestId("clientId")).toBeInTheDocument();
    expect(screen.getByTestId("clientSecret")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /save credentials/i })).toBeInTheDocument();
  });

  it("prefills the clientId field when initialClientId is provided", () => {
    render(<CredentialsForm isSaving={false} initialClientId="pre-filled-id" />);

    const clientIdInput = screen.getByTestId("clientId") as HTMLInputElement;
    expect(clientIdInput.value).toBe("pre-filled-id");
  });

  it("does not prefill the clientSecret field", () => {
    render(<CredentialsForm isSaving={false} initialClientId="some-id" />);

    const secretInput = screen.getByTestId("clientSecret") as HTMLInputElement;
    expect(secretInput.value).toBe("");
  });

  it("disables the save button while isSaving is true", () => {
    render(<CredentialsForm isSaving={true} />);

    // When loading, the mock Button renders "Loading..." instead of "Save Credentials"
    const saveButton = screen.getByRole("button", { name: /loading/i });
    expect(saveButton).toBeDisabled();
  });

  it("disables save button when fields are empty", () => {
    render(<CredentialsForm isSaving={false} />);

    const saveButton = screen.getByRole("button", { name: /save credentials/i });
    expect(saveButton).toBeDisabled();
  });

  it("enables save button when both fields have values", async () => {
    const user = userEvent.setup();
    render(<CredentialsForm isSaving={false} />);

    await user.type(screen.getByTestId("clientId"), "my-client-id");
    await user.type(screen.getByTestId("clientSecret"), "my-secret");

    const saveButton = screen.getByRole("button", { name: /save credentials/i });
    expect(saveButton).not.toBeDisabled();
  });

  it("toggles the secret field visibility when the show/hide button is clicked", async () => {
    const user = userEvent.setup();
    render(<CredentialsForm isSaving={false} />);

    const secretInput = screen.getByTestId("clientSecret") as HTMLInputElement;
    expect(secretInput.type).toBe("password");

    const toggleButton = screen.getByRole("button", { name: /show secret/i });
    await user.click(toggleButton);

    expect(secretInput.type).toBe("text");
    expect(screen.getByRole("button", { name: /hide secret/i })).toBeInTheDocument();
  });

  it("updates clientId state when user types", async () => {
    const user = userEvent.setup();
    render(<CredentialsForm isSaving={false} />);

    const clientIdInput = screen.getByTestId("clientId") as HTMLInputElement;
    await user.type(clientIdInput, "new-client-id");

    expect(clientIdInput.value).toBe("new-client-id");
  });

  it("renders clientId and clientSecret as named form fields", () => {
    render(<CredentialsForm isSaving={false} />);

    const clientIdInput = screen.getByTestId("clientId") as HTMLInputElement;
    const secretInput = screen.getByTestId("clientSecret") as HTMLInputElement;

    expect(clientIdInput.name).toBe("clientId");
    expect(secretInput.name).toBe("clientSecret");
  });
});
