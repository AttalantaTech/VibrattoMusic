import { describe, expect, it } from "vitest";
import {
	RATING_TYPE_IDS,
	type RatingTypeIds,
	missingRatingTypes,
	ratingService,
	toRatingRequest,
} from "../ratingService";

const rating = {
	nota: 4,
	criterios: { pontualidade: 5, figurino: 3 },
	comentario: "Show ótimo",
	recomenda: true,
	data: "2026-12-15",
};

// The ids are made up: the real ones come from Cunha
const typeIds: RatingTypeIds = {
	geral: 10,
	pontualidade: 11,
	profissionalismo: 12,
	presencaPalco: 13,
	figurino: 14,
	repertorio: 15,
};

// Shape of POST produtomusical/{id}/avaliacao, as in Postman (15/12/2026)
describe("ratingService: the API's shape", () => {
	it("the overall score and each scored criterion go with their IdTipo", () => {
		expect(toRatingRequest(rating, typeIds)).toEqual({
			Comentario: "Show ótimo",
			Avaliacoes: [
				{ IdTipo: 10, Nota: 4 },
				{ IdTipo: 11, Nota: 5 },
				{ IdTipo: 14, Nota: 3 },
			],
		});
	});

	it("lists the scores still without an IdTipo", () => {
		expect(missingRatingTypes({ ...typeIds, figurino: null })).toEqual([
			"figurino",
		]);
		// Until Cunha registers the new criteria, none has an id
		expect(missingRatingTypes(RATING_TYPE_IDS)).toHaveLength(6);
	});
});

describe("ratingService: demonstration", () => {
	it("a rating sent is read back on both sides and can be cleared", async () => {
		localStorage.clear();
		const proposal = {
			identificadorUnico: "abc",
			produtoMusical: { id: 3, nome: "Banda" },
		};

		await ratingService.submit(proposal, rating);
		expect((await ratingService.listGiven()).abc).toEqual(rating);
		expect((await ratingService.listReceived(3)).abc).toEqual(rating);

		await ratingService.clearDemo("abc");
		expect((await ratingService.listGiven()).abc).toBeUndefined();
	});
});
