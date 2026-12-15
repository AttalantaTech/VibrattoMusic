import { describe, expect, it } from "vitest";
import {
	NO_DATE,
	defaultMonth,
	itemsOfMonth,
	monthKeyOf,
	monthLabel,
	monthOptions,
} from "../monthGroups";

type Item = { id: number; date: string | null };
const dateOf = (item: Item) => item.date;

const items: Array<Item> = [
	{ id: 1, date: "2026-12-20T00:00:00" },
	{ id: 2, date: "2026-11-05T00:00:00" },
	{ id: 3, date: "2026-12-01T00:00:00" },
	{ id: 4, date: null },
	{ id: 5, date: "2027-01-10T00:00:00" },
];

// Meus shows lists sales and events by the event's month (Felipe, 10/12)
describe("monthGroups", () => {
	it("reads the month from the date's text, so day 1 stays in its month", () => {
		expect(monthKeyOf("2026-12-01T00:00:00")).toBe("2026-12");
		expect(monthKeyOf("2026-12-01")).toBe("2026-12");
		expect(monthKeyOf(null)).toBe(NO_DATE);
		expect(monthKeyOf("")).toBe(NO_DATE);
	});

	it("names the month in Portuguese, capitalized", () => {
		expect(monthLabel("2026-12")).toBe("Dezembro de 2026");
		expect(monthLabel("2027-03")).toBe("Março de 2027");
		expect(monthLabel(NO_DATE)).toBe("Sem data");
	});

	it("lists only months that have items, newest first, no date last", () => {
		expect(monthOptions(items, dateOf)).toEqual([
			{ key: "2027-01", label: "Janeiro de 2027", count: 1 },
			{ key: "2026-12", label: "Dezembro de 2026", count: 2 },
			{ key: "2026-11", label: "Novembro de 2026", count: 1 },
			{ key: NO_DATE, label: "Sem data", count: 1 },
		]);
	});

	it("opens on the current month when it has something", () => {
		const today = new Date(2026, 11, 15);
		expect(defaultMonth(["2027-01", "2026-12", "2026-11"], today)).toBe(
			"2026-12"
		);
	});

	it("else on the next month that has something", () => {
		const today = new Date(2026, 11, 15);
		expect(defaultMonth(["2027-02", "2026-11"], today)).toBe("2027-02");
	});

	it("else on the latest past month, then on the undated ones", () => {
		const today = new Date(2026, 11, 15);
		expect(defaultMonth(["2026-10", "2026-11", NO_DATE], today)).toBe(
			"2026-11"
		);
		expect(defaultMonth([NO_DATE], today)).toBe(NO_DATE);
		expect(defaultMonth([], today)).toBeNull();
	});

	it("shows a month's items in the order of the days", () => {
		expect(
			itemsOfMonth(items, "2026-12", dateOf).map((item) => item.id)
		).toEqual([3, 1]);
		expect(itemsOfMonth(items, NO_DATE, dateOf).map((item) => item.id)).toEqual(
			[4]
		);
	});
});
