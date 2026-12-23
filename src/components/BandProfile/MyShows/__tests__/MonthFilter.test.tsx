import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MonthFilter } from "../MonthFilter";
import type { MonthOption } from "../monthGroups";

const options: Array<MonthOption> = [
	{ key: "2027-01", label: "Janeiro de 2027", count: 1 },
	{ key: "2026-12", label: "Dezembro de 2026", count: 2 },
	{ key: "2026-10", label: "Outubro de 2026", count: 3 },
];

describe("MonthFilter", () => {
	it("shows the chosen month with how many items it has", () => {
		render(
			<MonthFilter options={options} value="2026-12" onChange={vi.fn()} />
		);
		expect(screen.getByText("Dezembro de 2026 (2)")).toBeInTheDocument();
	});

	it("walks only through months that have something", () => {
		const onChange = vi.fn();
		render(
			<MonthFilter options={options} value="2026-12" onChange={onChange} />
		);

		// November is empty: the month before December is October
		fireEvent.click(screen.getByRole("button", { name: "Mês anterior" }));
		expect(onChange).toHaveBeenLastCalledWith("2026-10");

		fireEvent.click(screen.getByRole("button", { name: "Próximo mês" }));
		expect(onChange).toHaveBeenLastCalledWith("2027-01");
	});

	it("stops at the first and the last month", () => {
		const { rerender } = render(
			<MonthFilter options={options} value="2027-01" onChange={vi.fn()} />
		);
		expect(screen.getByRole("button", { name: "Próximo mês" })).toBeDisabled();

		rerender(
			<MonthFilter options={options} value="2026-10" onChange={vi.fn()} />
		);
		expect(screen.getByRole("button", { name: "Mês anterior" })).toBeDisabled();
	});

	it("has no arrows to follow when every month is shown", () => {
		render(<MonthFilter options={options} value={null} onChange={vi.fn()} />);
		expect(screen.getByText("Todos os meses")).toBeInTheDocument();
		expect(screen.getByRole("button", { name: "Mês anterior" })).toBeDisabled();
		expect(screen.getByRole("button", { name: "Próximo mês" })).toBeDisabled();
	});
});
