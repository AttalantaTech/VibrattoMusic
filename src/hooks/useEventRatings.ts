import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ProposalResponse } from "@/api/types";
import { ratingService } from "@/api/services/ratingService";
import type { EventRating } from "@/features/EventRating/utils/ratingDemo";

export const RATING_QUERY_KEYS = {
	all: ["event-ratings"] as const,
	given: () => [...RATING_QUERY_KEYS.all, "given"] as const,
	received: (productId: number | null | undefined) =>
		[...RATING_QUERY_KEYS.all, "received", productId] as const,
};

/** The ratings the user gave, by the proposal's identificadorUnico */
export const useRatingsGiven = (enabled = true) =>
	useQuery({
		queryKey: RATING_QUERY_KEYS.given(),
		queryFn: () => ratingService.listGiven(),
		enabled,
	});

/** The ratings a profile received, by the proposal's identificadorUnico */
export const useRatingsReceived = (productId: number | null | undefined) =>
	useQuery({
		queryKey: RATING_QUERY_KEYS.received(productId),
		queryFn: () => ratingService.listReceived(productId ?? 0),
		enabled: !!productId,
	});

/** Sends a rating; both sides' lists are read again */
export const useSubmitRating = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({
			proposal,
			rating,
		}: {
			proposal: Pick<ProposalResponse, "identificadorUnico" | "produtoMusical">;
			rating: EventRating;
		}) => ratingService.submit(proposal, rating),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: RATING_QUERY_KEYS.all }),
	});
};

/** Demonstration only: "Apagar e avaliar de novo" */
export const useClearDemoRating = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (identificadorUnico: string) =>
			ratingService.clearDemo(identificadorUnico),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: RATING_QUERY_KEYS.all }),
	});
};
