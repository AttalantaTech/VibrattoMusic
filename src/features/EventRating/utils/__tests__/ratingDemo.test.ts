import { describe, expect, it } from "vitest";
import { CRITERIA, canRateEvent, eventHasHappened } from "../ratingDemo";

describe("event rating: when it opens", () => {
	const today = new Date(2026, 10, 30); // 30/11/2026

	it("opens from the day after the event", () => {
		expect(eventHasHappened("2026-11-29T00:00:00", null, today)).toBe(true);
		expect(eventHasHappened("2026-11-30T00:00:00", null, today)).toBe(false);
		expect(eventHasHappened("2026-12-05", null, today)).toBe(false);
	});

	it("an event over several days counts from its last day", () => {
		expect(eventHasHappened("2026-11-30", "2026-11-28", today)).toBe(false);
	});

	it("without an end date uses the start; without dates stays closed", () => {
		expect(eventHasHappened(null, "2026-11-28", today)).toBe(true);
		expect(eventHasHappened(null, null, today)).toBe(false);
	});
});

describe("event rating: who can rate", () => {
	const today = new Date(2026, 11, 15); // 15/12/2026
	const proposal = (nome: string, dataInicio: string) => ({
		status: { nome },
		dataInicio,
		dataFim: null,
	});

	it("only a concluded hiring whose event already happened", () => {
		expect(
			canRateEvent(proposal("ContratacaoConcluida", "2026-12-14"), today)
		).toBe(true);
		expect(
			canRateEvent(proposal("ContratacaoConcluida", "2026-12-15"), today)
		).toBe(false);
	});

	it("an event that happened without a concluded hiring stays closed", () => {
		for (const status of ["Aceita", "AguardandoPagamento", "Cancelada"]) {
			expect(canRateEvent(proposal(status, "2026-12-01"), today)).toBe(false);
		}
	});
});

describe("event rating: criteria (meeting with Felipe, 10/12/2026)", () => {
	it("asks the five agreed criteria, in this order", () => {
		expect(CRITERIA.map((criterion) => criterion.label)).toEqual([
			"Pontualidade",
			"Profissionalismo",
			"Presença de palco",
			"Figurino",
			"Repertório",
		]);
	});
});
