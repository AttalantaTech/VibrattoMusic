import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { addDays, format } from "date-fns";
import { DatePicker } from "../DatePicker";

// A day ahead in the same month (or today on the last day), clickable
const pickableDay = () => {
	const today = new Date();
	const next = addDays(today, 1);
	return next.getMonth() === today.getMonth() ? next : today;
};

const renderPicker = (availabilityUnknown: boolean) =>
	render(
		<DatePicker
			mode="check-availability"
			onSelectDate={vi.fn()}
			currentMonth={new Date()}
			events={[]}
			availabilityUnknown={availabilityUnknown}
		/>
	);

const clickDay = (day: Date) => {
	const cells = screen.getAllByText(format(day, "d"));
	fireEvent.click(
		cells[cells.length > 1 && day.getDate() < 15 ? 0 : cells.length - 1]
	);
};

describe("DatePicker – agenda that could not be loaded", () => {
	it("shows the notice instead of the color legend", () => {
		renderPicker(true);

		expect(
			screen.getByText(/Não foi possível carregar a disponibilidade/)
		).toBeTruthy();
		expect(screen.queryByText("Disponível")).toBeNull();
	});

	it("doesn't call the picked day available", () => {
		renderPicker(true);
		const day = pickableDay();

		clickDay(day);

		expect(
			screen.getByText(`${format(day, "dd/MM")} selecionada`)
		).toBeTruthy();
		expect(screen.queryByText(/· Disponível/)).toBeNull();
	});

	it("keeps the legend when the agenda loaded", () => {
		renderPicker(false);

		expect(
			screen.queryByText(/Não foi possível carregar a disponibilidade/)
		).toBeNull();
		expect(screen.getByText("Disponível")).toBeTruthy();
	});
});
