import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { parseISO } from "date-fns";
import { musicalProductService } from "@/api";
import type { ProposalResponse } from "@/api/types";
import { musicalProductKeys } from "@/hooks/useMusicalProducts";
import { buildEvents } from "../utils/buildChecklist";
import type { ChecklistEvent } from "../types";

/**
 * The checklist event of one hired proposal (the Checklist tab of an event in
 * Meus shows). Same key as on the Checklist screen ("proposta-123"), so both
 * share the marks. Reads the agenda of the event's month, as the Checklist
 * screen does, to know whether the day is already blocked
 */
export const useProposalChecklistEvent = (
	profileId: number | undefined,
	proposal: ProposalResponse | null | undefined
): { event: ChecklistEvent | null; isLoading: boolean } => {
	const month = proposal?.dataInicio?.slice(0, 7) ?? null;

	// Same cache entry as useChecklistEvents for that month
	const schedule = useQuery({
		queryKey: [...musicalProductKeys.saveSchedule(), "month", profileId, month],
		queryFn: () =>
			musicalProductService.getSchedule(
				profileId ?? 0,
				parseISO(`${month}-01`)
			),
		enabled: !!profileId && !!month,
		staleTime: 60 * 1000,
	});

	const event = useMemo(
		() =>
			proposal
				? (buildEvents([proposal], schedule.data ?? []).find(
						(item) => item.key === `proposta-${proposal.id}`
					) ?? null)
				: null,
		[proposal, schedule.data]
	);

	return { event, isLoading: schedule.isLoading };
};
