import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ShopSenseDashboard } from "@/components/ShopSenseDashboard";

describe("ShopSenseDashboard", () => {
  it("renders KPI summary, triage table, and promo studio on load", () => {
    render(<ShopSenseDashboard />);

    expect(screen.getByRole("heading", { name: /ShopSense/i })).toBeInTheDocument();
    const table = screen.getByRole("table");
    expect(within(table).getByText(/A2 Fresh Paneer/i)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Hyperlocal Promo Studio/i })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Copy Supplier Reorder List/i })
    ).toBeInTheDocument();
  });

  it("switches shop presets and updates inventory items", () => {
    render(<ShopSenseDashboard />);

    fireEvent.click(screen.getByRole("button", { name: "Artisan Bakery" }));
    const table = screen.getByRole("table");
    expect(within(table).getByText(/Sourdough Country Loaf/i)).toBeInTheDocument();
    expect(screen.getByDisplayValue("Crust & Crumb Bakehouse")).toBeInTheDocument();
  });

  it("filters triage table by status", () => {
    render(<ShopSenseDashboard />);

    fireEvent.click(screen.getByRole("button", { name: /Stockout Risk/i }));
    const table = screen.getByRole("table");
    expect(within(table).getByText(/Farm Fresh Milk/i)).toBeInTheDocument();
    expect(within(table).queryByText(/Truffle Olive Oil/i)).not.toBeInTheDocument();
  });

  it("opens and closes the Add / Import Stock modal", async () => {
    render(<ShopSenseDashboard />);

    fireEvent.click(screen.getByRole("button", { name: /Add \/ Import Stock/i }));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Close inventory dialog/i }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
