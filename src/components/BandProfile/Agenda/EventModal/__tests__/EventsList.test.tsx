import { describe, expect, it, vi } from "vitest";
import {
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import type { AgendaEvent } from "../../types";
import { EventsList } from "../EventsList";

const event = (id: number, title: string, description = ""): AgendaEvent => ({
	id,
	title,
	description,
	date: new Date(2026, 11, 20),
	startTime: "20:00",
	endTime: "23:00",
	availabilityOtherEvents: false,
});

const renderList = (events: Array<AgendaEvent>, onDelete = vi.fn()) => {
	render(
		<Dialog open>
			<DialogContent>
				<EventsList
					date={new Date(2026, 11, 20)}
					events={events}
					onEdit={vi.fn()}
					onCreate={vi.fn()}
					onDelete={onDelete}
					onClose={vi.fn()}
				/>
			</DialogContent>
		</Dialog>
	);
	return onDelete;
};

// The trash icon deleted the event at once (Danilo's test, 15/12)
describe("deleting an agenda event", () => {
	it("asks before deleting", () => {
		const onDelete = renderList([event(1, "Casamento · Ana")]);

		fireEvent.click(screen.getByLabelText("Excluir o evento Casamento · Ana"));

		expect(screen.getByText("Excluir evento?")).toBeTruthy();
		expect(onDelete).not.toHaveBeenCalled();
	});

	it("cancel keeps the event", () => {
		const onDelete = renderList([event(1, "Casamento · Ana")]);

		fireEvent.click(screen.getByLabelText("Excluir o evento Casamento · Ana"));
		fireEvent.click(
			within(screen.getByRole("dialog", { name: "Excluir evento?" })).getByText(
				"Cancelar"
			)
		);

		expect(onDelete).not.toHaveBeenCalled();
	});

	it("deletes only after confirming", async () => {
		const onDelete = renderList(
			[event(1, "Ensaio"), event(2, "Casamento · Ana")],
			vi.fn(() => Promise.resolve())
		);

		fireEvent.click(screen.getByLabelText("Excluir o evento Casamento · Ana"));
		fireEvent.click(screen.getByText("Excluir evento", { selector: "button" }));

		await waitFor(() => {
			expect(onDelete).toHaveBeenCalledWith(2);
		});
	});

	it("warns that a proposal's event turns back into a pre-reservation", () => {
		renderList([event(1, "Aniversário", "Reserva da proposta nº 50")]);

		fireEvent.click(screen.getByLabelText("Excluir o evento Aniversário"));

		expect(screen.getByText(/volta a aparecer como pré-reserva/)).toBeTruthy();
	});
});
