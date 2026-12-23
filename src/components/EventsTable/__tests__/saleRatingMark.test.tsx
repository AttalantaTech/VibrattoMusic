import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import type { EventsTableSaleRow } from "../types";
import { EventsTable } from "..";

const sale = (
	extra: Pick<EventsTableSaleRow, "rating" | "awaitingRating"> = {}
): EventsTableSaleRow => ({
	event: { id: "abc", title: "Ana Souza", date: "2026-11-01" },
	aceitaContraProposta: false,
	status: "ContratacaoConcluida",
	statusComponent: <span>Contratação Concluída</span>,
	clientName: "Ana Souza",
	value: 1000,
	canSign: false,
	onCounterProposal: vi.fn(),
	onSeeProposal: vi.fn(),
	onSeeContract: vi.fn(),
	onEditContract: vi.fn(),
	onShareProposal: vi.fn(),
	...extra,
});

// Vendas shows which finished events were rated and which still wait
// (asked by Danilo on 16/12/2026), like Contratações does for who hired
describe("Vendas: the rating mark on the event", () => {
	it("an event not rated yet waits for the contractor", () => {
		render(
			<EventsTable mode="sale" dataSales={[sale({ awaitingRating: true })]} />
		);
		expect(screen.getAllByText("Aguardando avaliação").length).toBeGreaterThan(
			0
		);
		// The band doesn't rate: no call to action
		expect(screen.queryByText("Avalie este evento")).toBeNull();
	});

	it("a rated event shows its score, and the mark opens it", () => {
		const onOpen = vi.fn();
		render(
			<EventsTable
				mode="sale"
				dataSales={[sale({ rating: { given: 5, onOpen } })]}
			/>
		);
		expect(screen.queryByText("Aguardando avaliação")).toBeNull();

		fireEvent.click(screen.getAllByLabelText("Ver avaliação: 5 de 5")[0]!);
		expect(onOpen).toHaveBeenCalled();
	});

	it("no mark when the event can't be rated yet", () => {
		render(<EventsTable mode="sale" dataSales={[sale()]} />);
		expect(screen.queryByText("Aguardando avaliação")).toBeNull();
		expect(screen.queryByText(/Avaliado/)).toBeNull();
	});
});
