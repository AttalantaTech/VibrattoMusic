/**
 * DEMONSTRATION ONLY: there's no rating route in the API yet, so the rating
 * stays in this browser. When the back-end has the route, this file goes away
 */
export const CRITERIA = [
	{ key: "pontualidade", label: "Pontualidade" },
	{ key: "apresentacao", label: "Qualidade da apresentação" },
	{ key: "comunicacao", label: "Comunicação antes do evento" },
	{ key: "profissionalismo", label: "Profissionalismo" },
] as const;

export type CriterionKey = (typeof CRITERIA)[number]["key"];

export const RATING_LABELS = [
	"Ruim",
	"Regular",
	"Bom",
	"Muito bom",
	"Excelente",
] as const;

export const COMMENT_MAX = 500;

export interface EventRating {
	nota: number;
	criterios: Partial<Record<CriterionKey, number>>;
	comentario: string;
	recomenda: boolean | null;
	data: string;
}

const STORAGE_KEY = "vibratto-event-rating-demo";

const readAll = (): Record<string, EventRating> => {
	try {
		return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") as Record<
			string,
			EventRating
		>;
	} catch {
		return {};
	}
};

export const getDemoRating = (proposalKey: string): EventRating | null =>
	readAll()[proposalKey] ?? null;

export const saveDemoRating = (proposalKey: string, rating: EventRating) => {
	try {
		localStorage.setItem(
			STORAGE_KEY,
			JSON.stringify({ ...readAll(), [proposalKey]: rating })
		);
	} catch {
		// Demonstration only: without storage the thank-you screen still shows
	}
};

export const clearDemoRating = (proposalKey: string) => {
	try {
		const all = readAll();
		delete all[proposalKey];
		localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
	} catch {
		// nothing to clear
	}
};

/** The event already happened: from the day after it ends */
export const eventHasHappened = (
	dataFim: string | null | undefined,
	dataInicio: string | null | undefined,
	today = new Date()
): boolean => {
	const day = (dataFim || dataInicio)?.slice(0, 10);
	if (!day) return false;
	const todayIso = [
		today.getFullYear(),
		String(today.getMonth() + 1).padStart(2, "0"),
		String(today.getDate()).padStart(2, "0"),
	].join("-");
	return day < todayIso;
};
