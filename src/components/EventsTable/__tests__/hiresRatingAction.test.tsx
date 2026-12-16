import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import type { EventsTableHiresRow } from "../types";
import { EventsTable } from "..";

const row = (rating?: EventsTableHiresRow["rating"]): EventsTableHiresRow => ({
	event: { id: "abc", title: "Banda", date: "2026-11-01" },
	status: "ContratacaoConcluida",
	statusComponent: <span>Contratação Concluída</span>,
	productName: "Banda",
	value: 1000,
	canSign: false,
	onSeeProposal: vi.fn(),
	onSeeContract: vi.fn(),
	rating,
});

const openMenu = (data: Array<EventsTableHiresRow>) => {
	render(<EventsTable mode="hires" dataProposals={data} />);
	fireEvent.click(screen.getAllByText("Detalhes")[0]!);
};

// The "Detalhes" menu of Contratações offers the rating of a finished event
// too (asked by Danilo on 15/12/2026), besides the dialogs
describe("Contratações: rating in the Detalhes menu", () => {
	it("a finished event not rated yet opens the rating", () => {
		const onOpen = vi.fn();
		openMenu([row({ given: null, onOpen })]);

		fireEvent.click(screen.getByText("Avaliação do evento"));

		expect(onOpen).toHaveBeenCalled();
	});

	it("an event already rated shows the score given", () => {
		openMenu([row({ given: 4, onOpen: vi.fn() })]);

		expect(screen.getByText("Ver avaliação (4/5)")).toBeTruthy();
	});

	it("no item when the event can't be rated", () => {
		openMenu([row()]);

		expect(screen.queryByText("Avaliação do evento")).toBeNull();
	});
});

// The same reminder as the count on "Contratações", on the event itself
// (asked by Danilo on 16/12/2026), so it's clear which one is waiting
describe("Contratações: which event waits for a rating", () => {
	it("marks the event not rated yet, and the mark opens the rating", () => {
		const onOpen = vi.fn();
		render(
			<EventsTable
				mode="hires"
				dataProposals={[row({ given: null, onOpen })]}
			/>
		);

		fireEvent.click(screen.getAllByText("Avalie este evento")[0]!);
		expect(onOpen).toHaveBeenCalled();
	});

	it("an event already rated shows its score, and the mark opens it", () => {
		const onOpen = vi.fn();
		render(
			<EventsTable mode="hires" dataProposals={[row({ given: 4, onOpen })]} />
		);
		expect(screen.queryByText("Avalie este evento")).toBeNull();

		fireEvent.click(screen.getAllByLabelText("Ver avaliação: 4 de 5")[0]!);
		expect(onOpen).toHaveBeenCalled();
	});

	it("no mark when the event can't be rated", () => {
		render(<EventsTable mode="hires" dataProposals={[row()]} />);
		expect(screen.queryByText("Avalie este evento")).toBeNull();
		expect(screen.queryByText(/Avaliado/)).toBeNull();
	});
});
