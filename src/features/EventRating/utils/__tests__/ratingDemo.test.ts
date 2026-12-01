import { describe, expect, it } from "vitest";
import { eventHasHappened } from "../ratingDemo";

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
