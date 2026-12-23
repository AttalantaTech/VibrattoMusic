import { useCallback, useMemo } from "react";
import type { ProposalResponse } from "@/api/types";
import { useFilteredProposals } from "@/hooks/useProposals";
import { proposalIdFromDescription } from "@/utils/agendaProposalLink";

/**
 * The professional's proposals, to find the one behind each agenda event
 * (its status and the "Visualizar evento" button). All statuses: a proposal
 * cancelled or expired after the date was blocked must show it too
 */
export const useAgendaProposals = (productId: number | undefined) => {
	const { data } = useFilteredProposals({
		IdProdutoMusical: productId ?? null,
		enabled: !!productId,
	});

	const byId = useMemo(
		() =>
			new Map(
				(data?.data ?? []).map((proposal) => [proposal.id, proposal] as const)
			),
		[data]
	);

	/** The proposal an event was booked from, if it has one and it's loaded */
	const proposalOf = useCallback(
		(event: { description?: string }): ProposalResponse | undefined => {
			const id = proposalIdFromDescription(event.description);
			return id === null ? undefined : byId.get(id);
		},
		[byId]
	);

	return { proposalOf };
};
