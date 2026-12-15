import { Star } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import type { ProposalResponse } from "@/api/types";
import { Button } from "@/components/ui/Button/Button";
import { canRateEvent, getDemoRating } from "../utils/ratingDemo";

interface RateEventButtonProps {
	proposal: ProposalResponse;
	/** Only who hired rates; the band never sees it */
	isContractor: boolean;
	/** Closes the dialog before going to the rating page */
	onClose: () => void;
	size?: "sm";
}

/**
 * "Avaliação do evento" once the event is over, or "Avaliado · n/5" after it
 * was rated. Decided with Felipe on 10/12/2026: in the event's details, not in
 * a menu. It sits in all three dialogs (progress, proposal and contract): the
 * hiring list opens any of them. Demonstration: the rating lives in this
 * browser until the API has a route for it
 */
export const RateEventButton = ({
	proposal,
	isContractor,
	onClose,
	size,
}: RateEventButtonProps) => {
	const navigate = useNavigate();

	if (!isContractor || !canRateEvent(proposal)) return null;

	const givenRating = getDemoRating(proposal.identificadorUnico);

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
		</Button>
	) : (
		<Button
			size={size}
			className="bg-primary-600 hover:bg-primary-700"
			onClick={openRating}
		>
			<Star className="mr-2 h-4 w-4" />
			Avaliação do evento
		</Button>
	);
};
