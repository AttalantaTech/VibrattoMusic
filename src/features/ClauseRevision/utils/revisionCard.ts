import {
	CLAUSE_REVISION_TITLE,
	type RequestedClause,
} from "@/features/message/utils/messageTemplates";

export const isClauseRevisionCard = (html: string): boolean =>
	html.includes(CLAUSE_REVISION_TITLE);

/** "4. Dos encargos" → "Dos encargos" */
const withoutNumber = (title: string) => title.replace(/^\d+\.\s*/, "");

/**
 * The clauses asked in a "Pedido de ajuste de cláusula" card: the request
 * lives only in the chat message (the API has no place for it yet), so the
 * band's review reads it back from the card's data-* attributes
 */
export const readClauseRevisionCard = (
	html: string
): Array<RequestedClause> => {
	const page = new DOMParser().parseFromString(html, "text/html");
	return [...page.querySelectorAll<HTMLElement>("[data-clause-number]")]
		.map((box) => ({
			numero: Number(box.dataset["clauseNumber"]),
			titulo: withoutNumber(
				box.querySelector("[data-clause-title]")?.textContent?.trim() ?? ""
			),
			original: box.querySelector("[data-clause-original]")?.textContent ?? "",
			sugestao:
				box.querySelector("[data-clause-suggestion]")?.textContent ?? "",
		}))
		.filter((clause) => Number.isInteger(clause.numero) && clause.sugestao);
};
