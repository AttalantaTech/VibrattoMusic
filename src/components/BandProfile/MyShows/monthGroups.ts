import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";

/** "2026-12": the month of an event, the unit of the month's closing */
export type MonthKey = string;

/** Items with no event date go together at the end of the list */
export const NO_DATE: MonthKey = "sem-data";

/**
 * The event's month, read from the date's text ("2026-12-20T00:00:00" →
 * "2026-12"). Parsing it as a Date would shift a day-1 event to the month
 * before in UTC-3
 */
export const monthKeyOf = (date?: string | null): MonthKey =>
	date && /^\d{4}-\d{2}/.test(date) ? date.slice(0, 7) : NO_DATE;

/** "Dezembro de 2026" */
export const monthLabel = (key: MonthKey): string => {
	if (key === NO_DATE) return "Sem data";
	const label = format(parseISO(`${key}-01`), "MMMM 'de' yyyy", {
		locale: ptBR,
	});
	return label.charAt(0).toUpperCase() + label.slice(1);
};

export type MonthOption = {
	key: MonthKey;
	label: string;
	count: number;
};

/**
 * The months that have something, newest first ("Sem data" last), with how
 * many items each one has
 */
export const monthOptions = <T>(
	items: Array<T>,
	dateOf: (item: T) => string | null | undefined
): Array<MonthOption> => {
	const counts = new Map<MonthKey, number>();
	for (const item of items) {
		const key = monthKeyOf(dateOf(item));
		counts.set(key, (counts.get(key) ?? 0) + 1);
	}

	return [...counts.entries()]
		.sort(([a], [b]) => {
			if (a === NO_DATE) return 1;
			if (b === NO_DATE) return -1;
			return b.localeCompare(a);
		})
		.map(([key, count]) => ({ key, label: monthLabel(key), count }));
};

/**
 * The month the list opens on: the current one if it has something, else the
 * next one that has, else the latest past one. null = nothing to show
 */
export const defaultMonth = (
	keys: Array<MonthKey>,
	today: Date = new Date()
): MonthKey | null => {
	const dated = keys.filter((key) => key !== NO_DATE).sort();
	const current = format(today, "yyyy-MM");

	return (
		dated.find((key) => key >= current) ??
		dated[dated.length - 1] ??
		(keys.includes(NO_DATE) ? NO_DATE : null)
	);
};

/**
 * The items of one month in the order of the days, so the list reads like
 * the calendar. Same day: the order they came in
 */
export const itemsOfMonth = <T>(
	items: Array<T>,
	month: MonthKey,
	dateOf: (item: T) => string | null | undefined
): Array<T> =>
	items
		.filter((item) => monthKeyOf(dateOf(item)) === month)
		.sort((a, b) =>
			(dateOf(a)?.slice(0, 10) ?? "").localeCompare(
				dateOf(b)?.slice(0, 10) ?? ""
			)
		);
