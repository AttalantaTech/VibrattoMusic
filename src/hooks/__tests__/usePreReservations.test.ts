import { describe, expect, it } from "vitest";
import type { ProposalResponse, ScheduleApiResponse } from "@/api/types";
import { pendingPreReservations } from "../usePreReservations";

const proposal = (id: number, status: string, date: string) =>
	({
		id,
		status: { id: 1, nome: status },
		dataInicio: `${date}T00:00:00`,
		contratante: { id: 1, nome: "Maria Souza" },
		produtoMusicalContratante: null,
		tipoEvento: { id: 1, nome: "Casamento" },
	}) as unknown as ProposalResponse;

const day = (
	date: string,
	status: ScheduleApiResponse["status"],
	descriptions: Array<string> = []
) =>
	({
		data: `${date}T00:00:00`,
		status,
		compromissos: descriptions.map((descricao, index) => ({
			id: index + 1,
			titulo: "Evento",
			descricao,
			disponibilidadeOutrosEventos: true,
		})),
	}) as unknown as ScheduleApiResponse;

const TODAY = "2026-10-30";

// Dates promised by an accepted proposal that the agenda doesn't block yet
describe("pre-reservations", () => {
	it("an accepted proposal on a free day is a pre-reservation", () => {
		const result = pendingPreReservations(
			[proposal(1, "Aceita", "2026-12-20")],
			[day("2026-12-20", "Livre")],
			TODAY
		);
		expect(result).toHaveLength(1);
		expect(result[0]).toMatchObject({
			date: "2026-12-20",
			client: "Maria Souza",
		});
	});

	it("signed, waiting for payment and paid also count", () => {
		const result = pendingPreReservations(
			[
				proposal(1, "AguardandoPagamento", "2026-12-20"),
				proposal(2, "ContratacaoConcluida", "2026-12-21"),
			],
			[],
			TODAY
		);
		expect(result.map((r) => r.proposal.id)).toEqual([1, 2]);
	});

	it("is gone once the day is blocked (Ocupado)", () => {
		expect(
			pendingPreReservations(
				[proposal(1, "Aceita", "2026-12-20")],
				[day("2026-12-20", "Ocupado")],
				TODAY
			)
		).toEqual([]);
	});

	// Felipe, 10/12: confirmed allowing other events, the pre-reservation
	// stayed next to the event even after reloading
	it("is gone once its event is saved, even allowing other events", () => {
		expect(
			pendingPreReservations(
				[proposal(1, "Aceita", "2026-12-20")],
				[day("2026-12-20", "OcupadoComEspaco", ["Reserva da proposta nº 1"])],
				TODAY
			)
		).toEqual([]);
	});

	it("another event that allows others doesn't confirm the proposal", () => {
		const result = pendingPreReservations(
			[proposal(1, "Aceita", "2026-12-20")],
			[
				day("2026-12-20", "OcupadoComEspaco", [
					"Ensaio",
					"Reserva da proposta nº 12",
				]),
			],
			TODAY
		);
		expect(result.map((r) => r.proposal.id)).toEqual([1]);
	});

	it("the link survives a description the professional added to", () => {
		expect(
			pendingPreReservations(
				[proposal(7, "AguardandoPagamento", "2026-12-20")],
				[
					day("2026-12-20", "OcupadoComEspaco", [
						"Levar o som. Reserva da proposta nº 7",
					]),
				],
				TODAY
			)
		).toEqual([]);
	});

	it("pending, refused or past proposals don't count", () => {
		expect(
			pendingPreReservations(
				[
					proposal(1, "Pendente", "2026-12-20"),
					proposal(2, "Rejeitada", "2026-12-20"),
					proposal(3, "Aceita", "2026-10-01"),
				],
				[],
				TODAY
			)
		).toEqual([]);
	});

	it("comes sorted by date", () => {
		const result = pendingPreReservations(
			[
				proposal(1, "Aceita", "2027-01-10"),
				proposal(2, "Aceita", "2026-11-05"),
			],
			[],
			TODAY
		);
		expect(result.map((r) => r.date)).toEqual(["2026-11-05", "2027-01-10"]);
	});
});
