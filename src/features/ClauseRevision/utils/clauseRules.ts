import type { ContractSection } from "@/api/types";

/**
 * Only the clauses the back-end marks editable go through a revision. Checked
 * on 23/12/2026: Introdução, Objeto, Valor e Forma de Pagamento (written from
 * the proposal's data) and Assinaturas come with editavel: false; changing
 * them only in the contract would make it say something else than the
 * proposal (date or value: reject asking for a counter-proposal)
 */
export const isClauseRevisable = (section: ContractSection): boolean =>
	section.editavel;

/** "4. Dos encargos" (the title as the contract shows it) */
export const clauseLabel = (
	section: Pick<ContractSection, "numero" | "titulo">
) => `${section.numero}. ${section.titulo}`;

/**
 * What goes to gravarSecoesContrato: EVERY clause of the contract, with the
 * changed ones swapped. The route replaces the whole list, so sending only
 * the changed ones deletes the others (found on 23/12/2026: proposals 373
 * and 374 were left with 5 of their 11 clauses)
 */
export const sectionsToSave = (
	sections: Array<ContractSection>,
	changes: Array<{ numero: number; texto: string }>
): Array<Pick<ContractSection, "numero" | "titulo" | "texto">> => {
	const changedText = new Map(
		changes.map((change) => [change.numero, change.texto])
	);
	return sections.map(({ numero, titulo, texto }) => ({
		numero,
		titulo,
		texto: changedText.get(numero) ?? texto,
	}));
};
