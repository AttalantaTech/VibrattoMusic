/**
 * DEMONSTRATION ONLY: there's no rating route in the API yet, so the rating
 * stays in this browser. When the back-end has the route, this file goes away
 */
// Agreed with Felipe on 10/12/2026. "Qualidade da apresentação" left because
// the overall score already covers it; "Comunicação antes do evento" goes in
// the comment (or in Profissionalismo)
export const CRITERIA = [
	{ key: "pontualidade", label: "Pontualidade" },
	{ key: "profissionalismo", label: "Profissionalismo" },
	{ key: "presencaPalco", label: "Presença de palco" },
	{ key: "figurino", label: "Figurino" },
	{ key: "repertorio", label: "Repertório" },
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

/**
 * The event is finished: the hiring is "Contratação Concluída" and the event
 * already happened. There's no "Finalizado" status in the API, so it comes
 * from the date. The details dialog's button and the rating page both ask
 * this, so they never disagree
 */
export const canRateEvent = (
	proposal: {
		status: { nome: string };
		dataFim?: string | null;
		dataInicio?: string | null;
	},
	today = new Date()
): boolean =>
	proposal.status.nome === "ContratacaoConcluida" &&
	eventHasHappened(proposal.dataFim, proposal.dataInicio, today);
