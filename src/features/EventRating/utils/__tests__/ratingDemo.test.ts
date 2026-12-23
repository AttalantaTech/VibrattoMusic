import { describe, expect, it } from "vitest";
import {
	CRITERIA,
	canRateEvent,
	eventHasHappened,
	eventsToRate,
	summarizeRatings,
	type EventRating,
} from "../ratingDemo";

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

describe("event rating: the band's overview", () => {
	const rating = (
		nota: number,
		criterios: EventRating["criterios"],
		recomenda: boolean | null
	): EventRating => ({
		nota,
		criterios,
		recomenda,
		comentario: "",
		data: "2026-12-15",
	});

	it("averages the overall score and counts each score", () => {
		const overview = summarizeRatings([
			rating(5, {}, true),
			rating(4, {}, true),
			rating(4, {}, null),
		]);

		expect(overview.total).toBe(3);
		expect(overview.average).toBe(4.3);
		expect(overview.distribution).toEqual([0, 0, 0, 2, 1]);
	});

	it("each criterion averages only the ratings that scored it", () => {
		const overview = summarizeRatings([
			rating(5, { pontualidade: 5, figurino: 3 }, null),
			rating(3, { pontualidade: 2 }, null),
		]);
		const byKey = Object.fromEntries(
			overview.criteria.map((criterion) => [criterion.key, criterion])
		);

		expect(byKey.pontualidade).toMatchObject({ average: 3.5, count: 2 });
		expect(byKey.figurino).toMatchObject({ average: 3, count: 1 });
		expect(byKey.repertorio).toMatchObject({ average: 0, count: 0 });
	});

	it("recommendation counts only who answered it", () => {
		const overview = summarizeRatings([
			rating(5, {}, true),
			rating(2, {}, false),
			rating(4, {}, null),
		]);

		expect(overview.recommend).toEqual({ yes: 1, answered: 2 });
	});

	it("without ratings everything is zero", () => {
		expect(summarizeRatings([])).toMatchObject({ total: 0, average: 0 });
	});
});

describe("event rating: reminders", () => {
	const today = new Date(2026, 11, 15); // 15/12/2026
	const hire = (
		identificadorUnico: string,
		nome: string,
		dataInicio: string
	) => ({
		identificadorUnico,
		status: { nome },
		dataInicio,
		dataFim: null,
	});
	const rated: Record<string, EventRating> = {
		done: {
			nota: 5,
			criterios: {},
			comentario: "",
			recomenda: null,
			data: "2026-12-10",
		},
	};

	it("only finished hirings not rated yet, latest event first", () => {
		const pending = eventsToRate(
			[
				hire("old", "ContratacaoConcluida", "2026-11-01"),
				hire("done", "ContratacaoConcluida", "2026-11-20"),
				hire("recent", "ContratacaoConcluida", "2026-11-28"),
				hire("future", "ContratacaoConcluida", "2026-12-20"),
				hire("open", "AguardandoPagamento", "2026-11-10"),
			],
			rated,
			today
		);

		expect(pending.map((item) => item.identificadorUnico)).toEqual([
			"recent",
			"old",
		]);
	});

	it("before the ratings are read nothing is lost", () => {
		expect(
			eventsToRate(
				[hire("a", "ContratacaoConcluida", "2026-11-01")],
				undefined,
				today
			)
		).toHaveLength(1);
	});
});
