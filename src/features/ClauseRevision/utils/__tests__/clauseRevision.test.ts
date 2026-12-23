import { describe, expect, it } from "vitest";
import { isClauseRevisable, sectionsToSave } from "../clauseRules";
import { wordDiff } from "../wordDiff";
import { buildStatusMessage } from "@/features/message/utils/messageTemplates";
import { isClauseRevisionCard, readClauseRevisionCard } from "../revisionCard";

const section = (titulo: string, editavel = true) => ({
	numero: 1,
	titulo,
	texto: "",
	editavel,
});

// Which clauses the contractor can ask to change: the back-end decides
describe("revisable clauses", () => {
	it("the ones marked not editable are locked", () => {
		expect(
			isClauseRevisable(section("CLÁUSULA PRIMEIRA – DO OBJETO", false))
		).toBe(false);
		expect(isClauseRevisable(section("Assinaturas", false))).toBe(false);
	});

	it("the editable ones can be revised", () => {
		expect(isClauseRevisable(section("CLÁUSULA SEXTA – DO FORO"))).toBe(true);
	});
});

// The band sees what the suggestion changes
describe("word difference", () => {
	it("marks what goes and what comes in", () => {
		expect(
			wordDiff("o foro da comarca de Valinhos", "o foro da comarca de Campinas")
		).toEqual([
			{ type: "same", text: "o foro da comarca de " },
			{ type: "removed", text: "Valinhos" },
			{ type: "added", text: "Campinas" },
		]);
	});

	it("joining what stays and comes in gives the suggestion back", () => {
		const after = "Fornecer bebidas e água durante toda a apresentação.";
		const parts = wordDiff(
			"Fornecer as bebidas durante a apresentação.",
			after
		);
		expect(
			parts
				.filter((part) => part.type !== "removed")
				.map((part) => part.text)
				.join("")
		).toBe(after);
	});

	it("the same text has no changes", () => {
		expect(wordDiff("igual", "igual")).toEqual([
			{ type: "same", text: "igual" },
		]);
	});
});

// The request travels in the chat card and comes back from it
describe("clause revision card", () => {
	it("the band reads back what the contractor asked, as typed", () => {
		const clauses = [
			{
				numero: 6,
				titulo: "CLÁUSULA SEXTA – DO FORO",
				original: "Foro de Valinhos.",
				sugestao: "Foro de <Campinas> & região.",
			},
			{
				numero: 3,
				titulo: "CLÁUSULA TERCEIRA – DOS ENCARGOS",
				original: "1.1. Sem vínculo.\n1.2. Perdas e danos.",
				sugestao: "1.1. Sem vínculo trabalhista.\n1.2. Perdas e danos.",
			},
		];
		const html = buildStatusMessage("clauseRevisionRequested", {
			recipientName: "Banda",
			clauses,
		});

		expect(isClauseRevisionCard(html)).toBe(true);
		expect(html).not.toContain("<Campinas>");
		expect(readClauseRevisionCard(html)).toEqual(clauses);
	});
});

// The save route replaces the whole list: what isn't sent is deleted
describe("clauses sent when the band applies a change", () => {
	const contract = [0, 3, 6, 10].map((numero) => ({
		numero,
		titulo: `Cláusula ${numero}`,
		texto: `texto ${numero}`,
		editavel: numero !== 0 && numero !== 10,
	}));

	it("sends every clause, with only the changed one swapped", () => {
		expect(
			sectionsToSave(contract, [{ numero: 6, texto: "novo foro" }])
		).toEqual([
			{ numero: 0, titulo: "Cláusula 0", texto: "texto 0" },
			{ numero: 3, titulo: "Cláusula 3", texto: "texto 3" },
			{ numero: 6, titulo: "Cláusula 6", texto: "novo foro" },
			{ numero: 10, titulo: "Cláusula 10", texto: "texto 10" },
		]);
	});
});
