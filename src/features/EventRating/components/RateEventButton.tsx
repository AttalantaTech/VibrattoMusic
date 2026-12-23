import { useState } from "react";
import { Star } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import type { ProposalResponse } from "@/api/types";
import { Button } from "@/components/ui/Button/Button";
import { canRateEvent } from "../utils/ratingDemo";
import { useRatingsGiven, useRatingsReceived } from "@/hooks/useEventRatings";
import { RatingDialog } from "./RatingDialog";
import { DemoTag } from "@/components/ui/DemoBanner/DemoBanner";

interface RateEventButtonProps {
	proposal: ProposalResponse;
	/** Who hired rates it; the band only sees the rating once it exists */
	isContractor: boolean;
	/** Closes the dialog before going to the rating page */
	onClose: () => void;
	size?: "sm";
}

/**
 * Contractor: "Avaliação do evento" once the event is over, or "Avaliado ·
 * n/5" after it was rated (opens the rating page). Band: "Ver avaliação · n/5"
 * once rated, opening what was answered over the dialog. Decided with Felipe
 * on 10/12/2026: in the event's details, not in a menu. It sits in all three
 * dialogs (progress, proposal and contract): the lists open any of them.
 * Demonstration: the rating lives in this browser until the API has a route
 */
export const RateEventButton = ({
	proposal,
	isContractor,
	onClose,
	size,
}: RateEventButtonProps) => {
	const navigate = useNavigate();
	const [showRating, setShowRating] = useState(false);
	const canRate = canRateEvent(proposal);
	// Who hired reads the ratings they gave; the band, the ones its profile got
	const { data: given } = useRatingsGiven(canRate && isContractor);
	const { data: received } = useRatingsReceived(
		canRate && !isContractor ? proposal.produtoMusical.id : null
	);

	if (!canRate) return null;

	const givenRating =
		(isContractor ? given : received)?.[proposal.identificadorUnico] ?? null;

	if (!isContractor) {
		if (!givenRating) return null;
		return (
			<>
				<Button
					size={size}
					variant="outline"
					onClick={() => {
						setShowRating(true);
					}}
				>
					<Star className="mr-2 h-4 w-4 text-yellow-500" fill="currentColor" />
					Ver avaliação · {givenRating.nota}/5
					<DemoTag className="ml-2" />
				</Button>
				<RatingDialog
					rated={showRating ? { proposal, rating: givenRating } : null}
					onClose={() => {
						setShowRating(false);
					}}
				/>
			</>
		);
	}

	const openRating = () => {
		onClose();
		void navigate({
			to: "/avaliar/$id",
			params: { id: proposal.identificadorUnico },
		});
	};

	return givenRating ? (
		<Button
			size={size}
			variant="outline"
			onClick={openRating}
			aria-label={`Avaliado: nota ${givenRating.nota} de 5. Ver avaliação`}
		>
			<Star className="mr-2 h-4 w-4 text-yellow-500" fill="currentColor" />
			Avaliado · {givenRating.nota}/5
			<DemoTag className="ml-2" />
		</Button>
	) : (
		<Button
			size={size}
			className="bg-primary-600 hover:bg-primary-700"
			onClick={openRating}
		>
			<Star className="mr-2 h-4 w-4" />
			Avaliação do evento
			<DemoTag className="ml-2" />
		</Button>
	);
};
