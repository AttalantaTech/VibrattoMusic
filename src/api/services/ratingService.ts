import type { ProposalResponse } from "../types";
import {
	CRITERIA,
	type CriterionKey,
	type EventRating,
	clearDemoRating,
	readDemoRatings,
	saveDemoRating,
} from "@/features/EventRating/utils/ratingDemo";

/**
 * The event ratings. The only place that will talk to the API: the screens go
 * through the hooks in useEventRatings, so switching from the demonstration
 * (this browser) to the real routes changes this file only.
 *
 * What the API has so far (Postman "AvaliarEvento", seen 15/12/2026):
 *   POST produtomusical/{idProdutoMusical}/avaliacao
 *   { "Comentario": "...", "Avaliacoes": [{ "IdTipo": 1, "Nota": 5 }, ...] }
 * Still with Cunha: the new criteria's IdTipo, the proposal the rating is for,
 * "recomenda", reading a rating back and listing a profile's ratings.
 */

/** Body of POST produtomusical/{id}/avaliacao */
export interface RatingRequest {
	Comentario: string;
	Avaliacoes: Array<{ IdTipo: number; Nota: number }>;
}

/**
 * Each score's IdTipo in the API. null = not registered yet: types 1 to 8 are
 * the old criteria; Cunha registers the five agreed on 10/12/2026
 */
export type RatingTypeIds = Record<"geral" | CriterionKey, number | null>;

export const RATING_TYPE_IDS: RatingTypeIds = {
	geral: null,
	pontualidade: null,
	profissionalismo: null,
	presencaPalco: null,
	figurino: null,
	repertorio: null,
};

/** Scores without an IdTipo yet: sending them would lose them */
export const missingRatingTypes = (typeIds: RatingTypeIds = RATING_TYPE_IDS) =>
	(Object.keys(typeIds) as Array<keyof RatingTypeIds>).filter(
		(key) => typeIds[key] === null
	);

/** The screen's rating in the API's shape; blank criteria aren't sent */
export const toRatingRequest = (
	rating: EventRating,
	typeIds: RatingTypeIds = RATING_TYPE_IDS
): RatingRequest => {
	const scores: Array<{ IdTipo: number | null; Nota: number | undefined }> = [
		{ IdTipo: typeIds.geral, Nota: rating.nota },
		...CRITERIA.map(({ key }) => ({
			IdTipo: typeIds[key],
			Nota: rating.criterios[key],
		})),
	];

	return {
		Comentario: rating.comentario,
		Avaliacoes: scores.flatMap(({ IdTipo, Nota }) =>
			IdTipo !== null && Nota ? [{ IdTipo, Nota }] : []
		),
	};
};

/** Ratings keyed by the proposal's identificadorUnico */
export type RatingsByEvent = Record<string, EventRating>;

export const ratingService = {
	/**
	 * The ratings the user gave (Contratações, the rating page).
	 * API: route still to be defined (or a "rated" field on the proposal)
	 */
	async listGiven(): Promise<RatingsByEvent> {
		return Promise.resolve(readDemoRatings());
	},

	/**
	 * The ratings a profile received (Meus shows › Avaliações, Vendas).
	 * API: route still to be defined (e.g. GET produtomusical/{id}/avaliacao)
	 */
	async listReceived(productId: number): Promise<RatingsByEvent> {
		// The demonstration keeps every rating of this browser together; the
		// screens already keep only the profile's own events
		void productId;
		return Promise.resolve(readDemoRatings());
	},

	/**
	 * Sends a rating. API: POST produtomusical/{proposal.produtoMusical.id}/
	 * avaliacao with toRatingRequest(rating), once the proposal goes with it
	 */
	async submit(
		proposal: Pick<ProposalResponse, "identificadorUnico" | "produtoMusical">,
		rating: EventRating
	): Promise<void> {
		saveDemoRating(proposal.identificadorUnico, rating);
		return Promise.resolve();
	},

	/** Demonstration only: rate the same event again. The API won't allow it */
	async clearDemo(identificadorUnico: string): Promise<void> {
		clearDemoRating(identificadorUnico);
		return Promise.resolve();
	},
};
