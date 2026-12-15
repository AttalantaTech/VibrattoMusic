/**
 * The event rating's rules (criteria, when it opens, the band's overview) and,
 * while the API has no rating route, the demonstration storage in this
 * browser. Only ratingService reads and writes that storage; it goes away
 * when the routes exist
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

// Demonstration storage: ratings by the proposal's identificadorUnico
export const readDemoRatings = (): Record<string, EventRating> => {
	try {
		return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") as Record<
			string,
			EventRating
		>;
	} catch {
		return {};
	}
};

export const saveDemoRating = (proposalKey: string, rating: EventRating) => {
	try {
		localStorage.setItem(
			STORAGE_KEY,
			JSON.stringify({ ...readDemoRatings(), [proposalKey]: rating })
		);
	} catch {
		// Demonstration only: without storage the thank-you screen still shows
	}
};

export const clearDemoRating = (proposalKey: string) => {
	try {
		const all = readDemoRatings();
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

export interface RatingsOverview {
	total: number;
	/** Average overall score, one decimal; 0 without ratings */
	average: number;
	/** How many gave each overall score: index 0 = 1 star ... 4 = 5 stars */
	distribution: [number, number, number, number, number];
	/** Average of each criterion over the ratings that scored it */
	criteria: Array<{
		key: CriterionKey;
		label: string;
		average: number;
		count: number;
	}>;
	/** Of those who answered "would recommend", how many said yes */
	recommend: { yes: number; answered: number };
}

const oneDecimal = (value: number) => Math.round(value * 10) / 10;

/** The band's overview: what the "Avaliações" tab shows on top */
export const summarizeRatings = (
	ratings: ReadonlyArray<EventRating>
): RatingsOverview => {
	const distribution = [1, 2, 3, 4, 5].map(
		(star) => ratings.filter((rating) => rating.nota === star).length
	) as RatingsOverview["distribution"];

	const total = ratings.length;
	const average = total
		? oneDecimal(ratings.reduce((sum, rating) => sum + rating.nota, 0) / total)
		: 0;

	const criteria = CRITERIA.map(({ key, label }) => {
		const scores = ratings
			.map((rating) => rating.criterios[key])
			.filter((score): score is number => !!score);
		return {
			key,
			label,
			count: scores.length,
			average: scores.length
				? oneDecimal(
						scores.reduce((sum, score) => sum + score, 0) / scores.length
					)
				: 0,
		};
	});

	const answered = ratings.filter((rating) => rating.recomenda !== null);
	return {
		total,
		average,
		distribution,
		criteria,
		recommend: {
			yes: answered.filter((rating) => rating.recomenda).length,
			answered: answered.length,
		},
	};
};

/**
 * The finished events still waiting for the contractor's rating, latest event
 * first: the reminder in the notification bell and on "Contratações"
 */
export const eventsToRate = <
	T extends {
		identificadorUnico: string;
		status: { nome: string };
		dataFim?: string | null;
		dataInicio?: string | null;
	},
>(
	hires: ReadonlyArray<T>,
	given: Record<string, EventRating> | undefined,
	today = new Date()
): Array<T> =>
	hires
		.filter(
			(hire) => canRateEvent(hire, today) && !given?.[hire.identificadorUnico]
		)
		.sort((a, b) =>
			(b.dataFim || b.dataInicio || "").localeCompare(
				a.dataFim || a.dataInicio || ""
			)
		);
