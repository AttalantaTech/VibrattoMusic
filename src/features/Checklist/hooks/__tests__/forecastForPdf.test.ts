import { describe, expect, it } from "vitest";
import { forecastForPdf, type EventForecast } from "../useEventForecast";

const base: EventForecast = {
	window: "available",
	opensOn: null,
	hasCity: true,
	forecast: null,
	isLoading: false,
	isError: false,
};

// The forecast line of both PDFs: it used to vanish without a word
describe("forecastForPdf", () => {
	it("prints the forecast with the screen's symbol", () => {
		const line = forecastForPdf({
			...base,
			forecast: {
				place: "Recife, Pernambuco",
				min: 24,
				max: 31,
				rainChance: 40,
				code: 0,
			},
		});
		expect(line?.text).toContain("31");
		expect(line?.symbol).toBeTruthy();
	});

	it("says when it opens for an event more than 16 days away", () => {
		expect(
			forecastForPdf({ ...base, window: "later", opensOn: "2027-01-05" })
		).toEqual({ text: "Disponível a partir de 05/01" });
	});

	it("prints nothing when there is no city or the event is past", () => {
		expect(
			forecastForPdf({
				...base,
				window: "later",
				opensOn: "2027-01-05",
				hasCity: false,
			})
		).toBeNull();
		expect(forecastForPdf({ ...base, window: "past" })).toBeNull();
	});
});
