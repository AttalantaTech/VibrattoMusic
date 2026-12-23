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
