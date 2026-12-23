import { format, parseISO } from "date-fns";
import type { ProposalResponse } from "@/api/types";

// Day only: a bare date would shift a day back in UTC-3
export const formatDay = (date: string | null | undefined) =>
	date ? format(parseISO(date.slice(0, 10)), "dd/MM/yyyy") : "-";

/** "Aniversários · 28/11/2026" */
export const eventLabel = (
	proposal: Pick<ProposalResponse, "tipoEvento" | "dataInicio">
) =>
	`${proposal.tipoEvento?.nome ?? "Evento"} · ${formatDay(proposal.dataInicio)}`;

/**
 * Who hired, as the band sees it: the hiring profile (a band hiring another
 * one), the person, or the name typed in a standalone proposal
 */
export const raterName = (
	proposal: Pick<
		ProposalResponse,
		"produtoMusicalContratante" | "contratante" | "nomeContratante"
	>
) =>
	proposal.produtoMusicalContratante?.nome ||
	proposal.contratante?.nome ||
	proposal.nomeContratante ||
	"Contratante";
