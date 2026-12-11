import { describe, expect, it } from "vitest";
import { HOME_CATEGORIES } from "../categories";

// filtro/Categoria as the API returned it on 11/12/2026
const API_CATEGORIES: Record<string, string> = {
	"1": "Banda",
	"2": "Trio",
	"3": "Duo",
	"5": "Instrumentista Solo",
	"6": "DJ",
	"7": "Produtor",
	"8": "Engenheiro de Áudio",
	"9": "Staff (Roadie)",
	"10": "Coletivo",
};

// Home "Categorias" carousel
describe("Home category cards", () => {
	it("are the 5 agreed cards, in order", () => {
		expect(HOME_CATEGORIES.map((card) => card.key)).toEqual([
			"banda",
			"duo-trio",
			"instrumentista",
			"engenheiro-audio",
			"produtor-staff",
		]);
	});

	it("every category a card filters by exists in the API, with its name", () => {
		for (const card of HOME_CATEGORIES) {
			for (const category of card.categories) {
				expect(API_CATEGORIES[category.value]).toBe(category.label);
			}
		}
	});

	it("Duo + Trio and Produtor + Staff are joined cards", () => {
		const labels = (key: string) =>
			HOME_CATEGORIES.find((card) => card.key === key)?.categories.map(
				(category) => category.label
			);
		expect(labels("duo-trio")).toEqual(["Duo", "Trio"]);
		expect(labels("produtor-staff")).toEqual(["Produtor", "Staff (Roadie)"]);
	});
});
