import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LayoutPicker } from "../../components/LayoutPicker";
import type { WinkLayout } from "../../services/wink.server";

// Minimal Polaris mock
vi.mock("@shopify/polaris", () => ({
  Select: ({
    label,
    name,
    options,
    value,
    onChange,
    disabled,
    helpText,
    error,
  }: {
    label: string;
    name?: string;
    options: Array<{ label: string; value: string }>;
    value: string;
    onChange: (value: string) => void;
    disabled?: boolean;
    helpText?: string;
    error?: string;
  }) => (
    <div>
      <label htmlFor={name ?? "select"}>{label}</label>
      <select
        id={name ?? "select"}
        name={name}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        data-testid="layout-select"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {helpText && <span data-testid="help-text">{helpText}</span>}
      {error && <span data-testid="error-text">{error}</span>}
    </div>
  ),
}));

import React from "react";

const sampleLayouts: WinkLayout[] = [
  { id: "layout-1", name: "Hotel Grid", type: "hotel" },
  { id: "layout-2", name: "Villa List", type: "villa" },
];

describe("LayoutPicker", () => {
  it("renders the select with label", () => {
    const onChange = vi.fn();
    render(
      <LayoutPicker
        layouts={sampleLayouts}
        value=""
        onChange={onChange}
        label="Pick a Layout"
      />
    );

    expect(screen.getByLabelText("Pick a Layout")).toBeInTheDocument();
  });

  it("renders a placeholder option plus one option per layout", () => {
    const onChange = vi.fn();
    render(<LayoutPicker layouts={sampleLayouts} value="" onChange={onChange} />);

    const options = screen.getAllByRole("option");
    // 1 placeholder + 2 layouts
    expect(options).toHaveLength(3);
    expect(options[0].textContent).toContain("Select a layout");
    expect(options[1].textContent).toBe("Hotel Grid");
    expect(options[2].textContent).toBe("Villa List");
  });

  it("renders the select with the correct selected value", () => {
    const onChange = vi.fn();
    render(
      <LayoutPicker layouts={sampleLayouts} value="layout-2" onChange={onChange} />
    );

    const select = screen.getByTestId("layout-select") as HTMLSelectElement;
    expect(select.value).toBe("layout-2");
  });

  it("calls onChange with the new value when user selects an option", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<LayoutPicker layouts={sampleLayouts} value="" onChange={onChange} />);

    await user.selectOptions(screen.getByTestId("layout-select"), "layout-1");

    expect(onChange).toHaveBeenCalledWith("layout-1");
  });

  it("disables the select while loading is true", () => {
    render(
      <LayoutPicker layouts={sampleLayouts} value="" onChange={vi.fn()} loading />
    );

    const select = screen.getByTestId("layout-select");
    expect(select).toBeDisabled();
  });

  it("shows loading help text when loading is true", () => {
    render(
      <LayoutPicker layouts={sampleLayouts} value="" onChange={vi.fn()} loading />
    );

    expect(screen.getByTestId("help-text").textContent).toContain("Loading");
  });

  it("disables the select when layouts array is empty", () => {
    render(<LayoutPicker layouts={[]} value="" onChange={vi.fn()} />);

    expect(screen.getByTestId("layout-select")).toBeDisabled();
  });

  it("shows 'no layouts available' help text when layouts array is empty", () => {
    render(<LayoutPicker layouts={[]} value="" onChange={vi.fn()} />);

    expect(screen.getByTestId("help-text").textContent).toContain("No layouts");
  });

  it("renders error text when error prop is provided", () => {
    render(
      <LayoutPicker
        layouts={sampleLayouts}
        value=""
        onChange={vi.fn()}
        error="Something went wrong"
      />
    );

    expect(screen.getByTestId("error-text").textContent).toBe("Something went wrong");
  });

  it("uses default field name 'layoutId' when name is not specified", () => {
    render(<LayoutPicker layouts={sampleLayouts} value="" onChange={vi.fn()} />);

    const select = screen.getByTestId("layout-select") as HTMLSelectElement;
    expect(select.name).toBe("layoutId");
  });

  it("uses custom field name when name prop is specified", () => {
    render(
      <LayoutPicker
        layouts={sampleLayouts}
        value=""
        onChange={vi.fn()}
        name="customLayoutField"
      />
    );

    const select = screen.getByTestId("layout-select") as HTMLSelectElement;
    expect(select.name).toBe("customLayoutField");
  });
});
