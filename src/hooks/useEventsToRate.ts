import { useMemo } from "react";
import { useAuthStore } from "@/store/authStore";
import { useMusicalProductStore } from "@/store/musicalProduct/useMusicalProductStore";
import { useFilteredProposals } from "./useProposals";
import { useRatingsGiven } from "./useEventRatings";
import { eventsToRate } from "@/features/EventRating/utils/ratingDemo";

/**
 * The user's finished hirings not rated yet, for the reminders (bell and the
 * "Contratações" tab). Same hirer as the Contratações list: the active
 * profile when there is one, otherwise the person
 */
export const useEventsToRate = (enabled = true) => {
	const user = useAuthStore((state) => state.user);
	const { activeProduct } = useMusicalProductStore();
	const ready = enabled && !!user?.id;

	const { data: hires } = useFilteredProposals({
		status: ["ContratacaoConcluida"],
		IdContratante: activeProduct?.id ? null : user?.id,
		IdProdutoMusicalContratante: activeProduct?.id ?? null,
		enabled: ready,
	});
	const { data: given } = useRatingsGiven(ready);

	return useMemo(
		() => (ready && hires && given ? eventsToRate(hires.data, given) : []),
		[ready, hires, given]
	);
};
